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
import cohere
import sys
from pathlib import Path

# Add parent directory to path to import database module
sys.path.append(str(Path(__file__).parent.parent))
from db.database import db

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI(title="DocuChat RAG API")

logger.info("🚀 DocuChat RAG API starting up...")
logger.info("🔌 Using Cohere API for embeddings (zero memory footprint)...")

# Initialize Cohere client (will be instantiated when needed)
cohere_client = None

def get_cohere_client():
    """Get or create Cohere client"""
    global cohere_client
    if cohere_client is None:
        api_key = os.getenv("COHERE_API_KEY")
        if not api_key:
            raise ValueError("COHERE_API_KEY not found in environment variables")
        cohere_client = cohere.Client(api_key)
        logger.info("✅ Cohere client initialized")
    return cohere_client

def get_embeddings(texts: List[str], input_type: str = "search_document") -> np.ndarray:
    """Get embeddings from Cohere API

    Args:
        texts: List of texts to embed
        input_type: Either "search_document" (for chunks) or "search_query" (for queries)

    Returns:
        numpy array of embeddings (1024 dimensions)
    """
    client = get_cohere_client()

    # Cohere has a batch limit, process in batches if needed
    batch_size = 96
    all_embeddings = []

    for i in range(0, len(texts), batch_size):
        batch = texts[i:i + batch_size]
        response = client.embed(
            texts=batch,
            model="embed-english-v3.0",  # Best quality model
            input_type=input_type
        )
        all_embeddings.extend(response.embeddings)

    return np.array(all_embeddings)

logger.info("✅ Cohere embedding system ready!")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str
    session_id: str

def chunk_text_smart(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
    """Smart chunking with semantic boundary detection"""
    chunks = []

    # Split by paragraphs first (better semantic boundaries)
    paragraphs = text.split('\n\n')

    current_chunk = ""
    for para in paragraphs:
        para = para.strip()
        if not para:
            continue

        # If adding this paragraph exceeds chunk size
        if len(current_chunk) + len(para) > chunk_size:
            if current_chunk:
                chunks.append(current_chunk.strip())
                # Overlap: keep last part of current chunk
                overlap_text = current_chunk[-overlap:] if len(current_chunk) > overlap else current_chunk
                current_chunk = overlap_text + " " + para
            else:
                # Paragraph itself is too long, split it
                current_chunk = para
        else:
            current_chunk += ("\n\n" if current_chunk else "") + para

    # Add the last chunk
    if current_chunk.strip():
        chunks.append(current_chunk.strip())

    # If no paragraphs detected, fall back to character-based chunking
    if len(chunks) == 0:
        return chunk_text_basic(text, chunk_size, overlap)

    return chunks

def chunk_text_basic(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
    """Fallback: Basic character-based chunking"""
    chunks = []
    start = 0
    text_length = len(text)

    while start < text_length:
        end = start + chunk_size
        chunk = text[start:end].strip()

        if len(chunk) > 100:
            chunks.append(chunk)

        start += (chunk_size - overlap)

    return chunks

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    """Calculate cosine similarity between two vectors"""
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def expand_query(query: str) -> str:
    """Expand query with synonyms and related terms for better retrieval"""
    # Simple query expansion - add common variations
    expansions = {
        'limit damage': 'limit damage prevent minimize reduce mitigate',
        'spoofing': 'spoofing impersonation fake email phishing',
        'ransomware': 'ransomware malware encryption attack cyber threat',
        'phishing': 'phishing scam email fraud social engineering',
        'how do i': 'how to method steps process guide',
        'what is': 'what is definition meaning explanation',
    }

    query_lower = query.lower()
    expanded = query

    for key, expansion in expansions.items():
        if key in query_lower:
            expanded = f"{query} {expansion}"
            break

    return expanded

def find_relevant_chunks(query: str, session_id: str, top_k: int = 8, min_similarity: float = 0.45) -> List[Dict]:
    """Find most relevant chunks using semantic search with minimum similarity threshold"""
    logger.info(f"🔍 Finding top {top_k} relevant chunks (min similarity: {min_similarity*100}%)...")

    # Expand query for better retrieval
    expanded_query = expand_query(query)
    logger.info(f"   🔍 Expanded query: {expanded_query[:100]}...")

    # Create embedding for expanded query using Cohere
    logger.info("   📊 Creating query embedding via Cohere API...")
    query_embedding = get_embeddings([expanded_query], input_type="search_query")[0]

    # Get stored chunks and embeddings from database
    session_data = db.get_session(session_id)
    if not session_data:
        logger.error("   ❌ No session data found in database!")
        return []

    chunks, chunk_embeddings = session_data

    if not chunks or chunk_embeddings is None:
        logger.error("   ❌ No chunks found for session!")
        return []

    # Calculate similarity scores
    logger.info(f"   🔢 Calculating similarity with {len(chunks)} chunks...")
    similarities = []
    for idx, chunk_emb in enumerate(chunk_embeddings):
        similarity = cosine_similarity(query_embedding, chunk_emb)
        similarities.append((idx, similarity, chunks[idx]))

    # Sort by similarity
    similarities.sort(key=lambda x: x[1], reverse=True)

    # Filter by minimum similarity threshold AND limit to top_k
    filtered_chunks = [(idx, score, text) for idx, score, text in similarities if score >= min_similarity]
    top_chunks = filtered_chunks[:top_k]

    if len(filtered_chunks) < len(similarities):
        logger.warning(f"   ⚠️ Filtered out {len(similarities) - len(filtered_chunks)} chunks below {min_similarity*100}% similarity threshold")

    logger.info(f"   ✅ {len(top_chunks)} relevant chunks found (above {min_similarity*100}% threshold):")
    for idx, (chunk_idx, score, chunk_text) in enumerate(top_chunks, 1):
        logger.info(f"      #{idx}: Chunk {chunk_idx} (similarity: {score:.4f} = {score*100:.1f}%) - {chunk_text[:80]}...")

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
        total_file_size = 0
        session_id = str(hash(tuple([f.filename for f in files])))
        logger.info(f"🆔 Session ID created: {session_id}")

        # Extract text from all files
        for idx, file in enumerate(files, 1):
            logger.info(f"📄 Processing file {idx}/{len(files)}: {file.filename}")
            content = await file.read()
            total_file_size += len(content)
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

        # RAG STEP 1: Chunk the text with smart semantic boundaries
        logger.info("✂️ SMART CHUNKING text with semantic boundaries...")
        chunks = chunk_text_smart(all_text, chunk_size=1000, overlap=200)
        logger.info(f"✅ Created {len(chunks)} chunks")
        logger.info(f"   Example chunk: {chunks[0][:100]}...")

        # RAG STEP 2: Create embeddings for each chunk via Cohere API
        logger.info("🧠 CREATING EMBEDDINGS for all chunks via Cohere API...")
        logger.info("   ⏳ This may take a moment...")
        chunk_embeddings = get_embeddings(chunks, input_type="search_document")
        logger.info(f"✅ Created {len(chunk_embeddings)} embeddings (shape: {chunk_embeddings.shape})")

        # RAG STEP 3: Store chunks and embeddings in database
        db.save_session(session_id, chunks, chunk_embeddings)

        # Save document metadata to database
        db.save_document(session_id, files[0].filename, total_file_size, len(chunks))

        logger.info(f"💾 Stored {len(chunks)} chunks and embeddings in database for session {session_id}")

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

        # Check if session exists in database
        if not db.session_exists(session_id):
            logger.error(f"❌ Session {session_id} not found in database!")
            raise HTTPException(status_code=404, detail="Session not found. Please upload documents first.")

        logger.info("✅ Session found in database")

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            logger.error("❌ GROQ_API_KEY not found!")
            raise HTTPException(status_code=500, detail="Groq API key not configured")

        # RAG STEP 4: Retrieve relevant chunks (increased from 5 to 8, lowered threshold slightly)
        logger.info("🔍 RAG RETRIEVAL: Finding relevant chunks...")
        relevant_chunks = find_relevant_chunks(request.question, session_id, top_k=8, min_similarity=0.45)

        if not relevant_chunks:
            logger.warning("⚠️ No chunks met the relevance threshold")
            logger.info("🔄 FALLBACK MODE: Using Groq's general knowledge instead of document")

            # Fallback to general knowledge mode
            fallback_system_prompt = """You are a helpful AI assistant. The user asked a question that isn't directly answered in their uploaded document.

Please answer their question using your general knowledge. Be helpful, accurate, and concise.

IMPORTANT: At the start of your answer, briefly acknowledge that this information is from general knowledge, not their specific document."""

            # Get recent chat history
            history = db.get_recent_chat_messages(session_id, count=4)

            messages = [
                {"role": "system", "content": fallback_system_prompt}
            ]

            # Add recent chat history
            for msg in history:
                messages.append({"role": msg["role"], "content": msg["content"]})

            # Add current question
            messages.append({"role": "user", "content": request.question})

            # Call Groq API with general knowledge mode
            logger.info("🤖 GENERATING answer with Groq general knowledge...")
            client = Groq(api_key=api_key)
            response = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=messages,
                temperature=0.3,  # Slightly higher for general knowledge
                max_tokens=4096
            )

            answer = response.choices[0].message.content
            logger.info(f"✅ Received general knowledge answer ({len(answer)} chars)")

            # Save to database with fallback metadata
            rag_metadata_to_save = {
                "chunks_retrieved": 0,
                "retrieval_method": "general_knowledge_fallback",
                "mode": "fallback"
            }
            db.save_chat_message(session_id, "user", request.question)
            db.save_chat_message(session_id, "assistant", answer, None, rag_metadata_to_save)

            return JSONResponse({
                "answer": answer,
                "sources": [],
                "rag_metadata": {
                    "chunks_retrieved": 0,
                    "retrieval_method": "general_knowledge_fallback",
                    "embedding_model": "cohere-embed-english-v3.0",
                    "embedding_dimensions": 1024,
                    "min_threshold": "45%",
                    "mode": "fallback",
                    "note": "No relevant chunks found in document - answered using Groq's general knowledge"
                }
            })

        # Combine relevant chunks
        context = "\n\n---\n\n".join([chunk["text"] for chunk in relevant_chunks])
        logger.info(f"📝 Combined context from {len(relevant_chunks)} chunks ({len(context)} chars)")

        # Get recent conversation history from database (last 4 messages)
        history = db.get_recent_chat_messages(session_id, count=4)

        # RAG STEP 5: Generate answer using retrieved context
        system_prompt = f"""You are a helpful AI assistant. Answer questions based ONLY on the following context retrieved from the document:

CONTEXT:
{context}

Answer the user's question accurately based on the context above. If the answer is not in the context, say "I cannot find this information in the provided document."""

        messages = [
            {"role": "system", "content": system_prompt}
        ]

        # Add recent chat history (already limited to 4 messages from database)
        for msg in history:
            messages.append({"role": msg["role"], "content": msg["content"]})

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

        # Save to database
        sources_data = [
            {
                "content": chunk["text"][:300] + "..." if len(chunk["text"]) > 300 else chunk["text"],
                "metadata": {
                    "chunk_index": chunk["chunk_idx"],
                    "similarity_score": round(chunk["similarity"], 4)
                }
            }
            for chunk in relevant_chunks
        ]

        # Save with RAG metadata
        rag_metadata_to_save = {
            "chunks_retrieved": len(relevant_chunks),
            "retrieval_method": "semantic_similarity",
            "mode": "rag"
        }
        db.save_chat_message(session_id, "user", request.question)
        db.save_chat_message(session_id, "assistant", answer, sources_data, rag_metadata_to_save)
        logger.info(f"💾 Saved question and answer to database")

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
                "embedding_model": "cohere-embed-english-v3.0",
                "embedding_dimensions": 1024
            }
        })

    except HTTPException as he:
        logger.error(f"❌ HTTP Exception: {he.detail}")
        raise
    except Exception as e:
        logger.error(f"❌ QUESTION ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/documents")
async def get_documents():
    """Get all uploaded documents"""
    logger.info("📋 GET DOCUMENTS REQUEST")
    try:
        documents = db.get_all_documents()
        logger.info(f"✅ Retrieved {len(documents)} documents from database")
        return JSONResponse({"documents": documents})
    except Exception as e:
        logger.error(f"❌ GET DOCUMENTS ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/history/{session_id}")
async def get_history(session_id: str):
    """Get chat history for a session"""
    logger.info(f"📜 GET HISTORY REQUEST: {session_id}")
    try:
        if not db.session_exists(session_id):
            raise HTTPException(status_code=404, detail="Session not found")

        history = db.get_chat_history(session_id)
        logger.info(f"✅ Retrieved {len(history)} messages from database")
        return JSONResponse({"history": history})
    except HTTPException as he:
        raise
    except Exception as e:
        logger.error(f"❌ GET HISTORY ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/sessions")
async def get_sessions():
    """Get all chat sessions with metadata (title, preview, last accessed)"""
    logger.info("📋 GET SESSIONS REQUEST")
    try:
        sessions = db.get_all_sessions_with_metadata()
        logger.info(f"✅ Retrieved {len(sessions)} sessions from database")
        return JSONResponse({"sessions": sessions})
    except Exception as e:
        logger.error(f"❌ GET SESSIONS ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/documents/{session_id}")
async def delete_document(session_id: str):
    """Delete a document and all its data"""
    logger.info(f"🗑️ DELETE DOCUMENT REQUEST: {session_id}")
    try:
        if not db.session_exists(session_id):
            raise HTTPException(status_code=404, detail="Document not found")

        db.delete_document(session_id)
        logger.info("✅ Document deleted successfully from database")
        return JSONResponse({"message": "Document deleted successfully"})
    except HTTPException as he:
        raise
    except Exception as e:
        logger.error(f"❌ DELETE DOCUMENT ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/session/{session_id}")
async def delete_session(session_id: str):
    """Delete a session from database (legacy endpoint)"""
    logger.info(f"🗑️ DELETE SESSION REQUEST (legacy): {session_id}")
    db.delete_document(session_id)
    logger.info("✅ Session deleted successfully from database")
    return {"message": "Session deleted successfully"}

# Vercel serverless function handler
handler = app
