from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Dict
import os
import tempfile
from dotenv import load_dotenv
from groq import Groq
import PyPDF2
import logging
import numpy as np
from sentence_transformers import SentenceTransformer

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI(title="DocuChat RAG API")

logger.info("🚀 DocuChat RAG API starting up...")
logger.info("📦 Loading embedding model (sentence-transformers)...")

# Load embedding model (this happens once at startup)
embedding_model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
logger.info("✅ Embedding model loaded successfully!")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for RAG
class RAGStore:
    def __init__(self):
        self.chunks: Dict[str, List[str]] = {}  # session_id -> [chunk1, chunk2, ...]
        self.embeddings: Dict[str, np.ndarray] = {}  # session_id -> embeddings matrix
        self.chat_history: Dict[str, List[Dict]] = {}  # session_id -> chat messages

rag_store = RAGStore()

class QuestionRequest(BaseModel):
    question: str
    session_id: str

def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
    """Split text into overlapping chunks"""
    chunks = []
    start = 0
    text_length = len(text)

    while start < text_length:
        end = start + chunk_size
        chunk = text[start:end]

        # Don't create tiny chunks at the end
        if len(chunk) > 100:
            chunks.append(chunk)

        start += (chunk_size - overlap)

    return chunks

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    """Calculate cosine similarity between two vectors"""
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def find_relevant_chunks(query: str, session_id: str, top_k: int = 3) -> List[Dict]:
    """Find most relevant chunks using semantic search"""
    logger.info(f"🔍 Finding top {top_k} relevant chunks...")

    # Create embedding for query
    logger.info("   📊 Creating query embedding...")
    query_embedding = embedding_model.encode(query)

    # Get stored chunks and embeddings
    chunks = rag_store.chunks.get(session_id, [])
    chunk_embeddings = rag_store.embeddings.get(session_id)

    if not chunks or chunk_embeddings is None:
        logger.error("   ❌ No chunks found for session!")
        return []

    # Calculate similarity scores
    logger.info(f"   🔢 Calculating similarity with {len(chunks)} chunks...")
    similarities = []
    for idx, chunk_emb in enumerate(chunk_embeddings):
        similarity = cosine_similarity(query_embedding, chunk_emb)
        similarities.append((idx, similarity, chunks[idx]))

    # Sort by similarity and get top_k
    similarities.sort(key=lambda x: x[1], reverse=True)
    top_chunks = similarities[:top_k]

    logger.info(f"   ✅ Top {len(top_chunks)} chunks found:")
    for idx, (chunk_idx, score, chunk_text) in enumerate(top_chunks, 1):
        logger.info(f"      #{idx}: Chunk {chunk_idx} (similarity: {score:.4f}) - {chunk_text[:80]}...")

    return [
        {
            "chunk_idx": chunk_idx,
            "similarity": float(score),
            "text": text
        }
        for chunk_idx, score, text in top_chunks
    ]

@app.get("/")
async def root():
    logger.info("✅ Health check endpoint called")
    return {"message": "DocuChat RAG API is running", "status": "healthy", "rag_enabled": True}

@app.post("/api/upload")
async def upload_documents(files: List[UploadFile] = File(...)):
    """Upload and process documents with RAG"""
    logger.info("=" * 80)
    logger.info(f"📤 RAG UPLOAD REQUEST - {len(files)} file(s)")
    try:
        logger.info("🔑 Checking for Groq API key...")
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            logger.error("❌ GROQ_API_KEY not found in environment!")
            raise HTTPException(status_code=500, detail="Groq API key not configured")
        logger.info("✅ Groq API key found")

        all_text = ""
        session_id = str(hash(tuple([f.filename for f in files])))
        logger.info(f"🆔 Session ID created: {session_id}")

        # Extract text from all files
        for idx, file in enumerate(files, 1):
            logger.info(f"📄 Processing file {idx}/{len(files)}: {file.filename}")
            content = await file.read()
            logger.info(f"   📦 File size: {len(content)} bytes")

            with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as tmp:
                tmp.write(content)
                tmp_path = tmp.name
            logger.info(f"   💾 Saved to temp file: {tmp_path}")

            try:
                if file.filename.endswith('.pdf'):
                    logger.info("   📖 Extracting text from PDF...")
                    with open(tmp_path, 'rb') as pdf_file:
                        pdf_reader = PyPDF2.PdfReader(pdf_file)
                        num_pages = len(pdf_reader.pages)
                        logger.info(f"   📃 PDF has {num_pages} pages")
                        for page_num, page in enumerate(pdf_reader.pages, 1):
                            page_text = page.extract_text()
                            all_text += page_text + "\n\n"
                            logger.info(f"   ✓ Extracted page {page_num}/{num_pages} ({len(page_text)} chars)")
                elif file.filename.endswith('.txt'):
                    logger.info("   📝 Reading text file...")
                    with open(tmp_path, 'r', encoding='utf-8') as txt_file:
                        txt_content = txt_file.read()
                        all_text += txt_content + "\n\n"
                        logger.info(f"   ✓ Read {len(txt_content)} characters")
                else:
                    logger.warning(f"   ⚠️ Unsupported file type: {file.filename}")
                    continue
            finally:
                os.unlink(tmp_path)
                logger.info(f"   🗑️ Deleted temp file")

        logger.info(f"📊 Total text extracted: {len(all_text)} characters")

        if not all_text.strip():
            logger.error("❌ No text could be extracted!")
            raise HTTPException(status_code=400, detail="No text could be extracted from documents")

        # RAG STEP 1: Chunk the text
        logger.info("✂️ CHUNKING text into overlapping segments...")
        chunks = chunk_text(all_text, chunk_size=1000, overlap=200)
        logger.info(f"✅ Created {len(chunks)} chunks")
        logger.info(f"   Example chunk: {chunks[0][:100]}...")

        # RAG STEP 2: Create embeddings for each chunk
        logger.info("🧠 CREATING EMBEDDINGS for all chunks...")
        logger.info("   ⏳ This may take a moment...")
        chunk_embeddings = embedding_model.encode(chunks, show_progress_bar=False)
        logger.info(f"✅ Created {len(chunk_embeddings)} embeddings (shape: {chunk_embeddings.shape})")

        # RAG STEP 3: Store chunks and embeddings
        rag_store.chunks[session_id] = chunks
        rag_store.embeddings[session_id] = chunk_embeddings
        rag_store.chat_history[session_id] = []
        logger.info(f"💾 Stored {len(chunks)} chunks and embeddings for session {session_id}")

        logger.info("✅ RAG UPLOAD SUCCESSFUL!")
        logger.info("=" * 80)

        return JSONResponse({
            "message": "Documents processed successfully with RAG",
            "session_id": session_id,
            "files_processed": len(files),
            "chunks_created": len(chunks),
            "rag_enabled": True
        })

    except HTTPException as he:
        logger.error(f"❌ HTTP Exception: {he.detail}")
        raise
    except Exception as e:
        logger.error(f"❌ UPLOAD ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/question")
async def ask_question(request: QuestionRequest):
    """Ask a question using RAG (Retrieval Augmented Generation)"""
    logger.info("=" * 80)
    logger.info(f"❓ RAG QUESTION REQUEST: '{request.question}'")
    logger.info(f"🆔 Session ID: {request.session_id}")
    try:
        session_id = request.session_id

        if session_id not in rag_store.chunks:
            logger.error(f"❌ Session {session_id} not found!")
            raise HTTPException(status_code=404, detail="Session not found. Please upload documents first.")

        logger.info("✅ Session found")

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            logger.error("❌ GROQ_API_KEY not found!")
            raise HTTPException(status_code=500, detail="Groq API key not configured")

        # RAG STEP 4: Retrieve relevant chunks
        logger.info("🔍 RAG RETRIEVAL: Finding relevant chunks...")
        relevant_chunks = find_relevant_chunks(request.question, session_id, top_k=3)

        if not relevant_chunks:
            raise HTTPException(status_code=500, detail="Could not retrieve relevant chunks")

        # Combine relevant chunks
        context = "\n\n---\n\n".join([chunk["text"] for chunk in relevant_chunks])
        logger.info(f"📝 Combined context from {len(relevant_chunks)} chunks ({len(context)} chars)")

        # Build conversation history
        history = rag_store.chat_history.get(session_id, [])

        # RAG STEP 5: Generate answer using retrieved context
        system_prompt = f"""You are a helpful AI assistant. Answer questions based ONLY on the following context retrieved from the document:

CONTEXT:
{context}

Answer the user's question accurately based on the context above. If the answer is not in the context, say "I cannot find this information in the provided document."""

        messages = [
            {"role": "system", "content": system_prompt}
        ]

        # Add recent chat history
        for msg in history[-4:]:
            messages.append(msg)

        # Add current question
        messages.append({"role": "user", "content": request.question})

        # Call Groq API
        logger.info("🤖 GENERATING answer with Groq (llama-3.3-70b-versatile)...")
        logger.info(f"📨 Sending {len(messages)} messages to Groq")

        client = Groq(api_key=api_key)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0,
            max_tokens=4096
        )

        answer = response.choices[0].message.content
        logger.info(f"✅ Received answer ({len(answer)} chars)")
        logger.info(f"💬 Answer preview: {answer[:100]}...")

        # Save to history
        rag_store.chat_history[session_id].append({"role": "user", "content": request.question})
        rag_store.chat_history[session_id].append({"role": "assistant", "content": answer})
        logger.info(f"💾 Saved to history (now {len(rag_store.chat_history[session_id])} messages)")

        # Prepare sources with similarity scores
        sources = [
            {
                "content": chunk["text"][:300] + "..." if len(chunk["text"]) > 300 else chunk["text"],
                "metadata": {
                    "chunk_index": chunk["chunk_idx"],
                    "similarity_score": round(chunk["similarity"], 4)
                }
            }
            for chunk in relevant_chunks
        ]

        logger.info("✅ RAG QUESTION ANSWERED SUCCESSFULLY!")
        logger.info("=" * 80)

        return JSONResponse({
            "answer": answer,
            "sources": sources,
            "rag_metadata": {
                "chunks_retrieved": len(relevant_chunks),
                "retrieval_method": "semantic_similarity",
                "embedding_model": "all-MiniLM-L6-v2"
            }
        })

    except HTTPException as he:
        logger.error(f"❌ HTTP Exception: {he.detail}")
        raise
    except Exception as e:
        logger.error(f"❌ QUESTION ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/session/{session_id}")
async def delete_session(session_id: str):
    """Delete a session and free up memory"""
    logger.info(f"🗑️ DELETE SESSION REQUEST: {session_id}")
    if session_id in rag_store.chunks:
        del rag_store.chunks[session_id]
        logger.info(f"✓ Deleted chunks for {session_id}")
    if session_id in rag_store.embeddings:
        del rag_store.embeddings[session_id]
        logger.info(f"✓ Deleted embeddings for {session_id}")
    if session_id in rag_store.chat_history:
        del rag_store.chat_history[session_id]
        logger.info(f"✓ Deleted chat history for {session_id}")
    logger.info("✅ Session deleted successfully")
    return {"message": "Session deleted successfully"}

# Vercel serverless function handler
handler = app
