from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List
import os
import tempfile
from dotenv import load_dotenv
from groq import Groq
import PyPDF2
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI(title="DocuChat API")

logger.info("🚀 DocuChat API starting up...")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage
documents_store = {}
chat_history = {}

class QuestionRequest(BaseModel):
    question: str
    session_id: str

@app.get("/")
async def root():
    logger.info("✅ Health check endpoint called")
    return {"message": "DocuChat API is running", "status": "healthy"}

@app.post("/api/upload")
async def upload_documents(files: List[UploadFile] = File(...)):
    """Upload and process documents"""
    logger.info("=" * 80)
    logger.info(f"📤 UPLOAD REQUEST RECEIVED - {len(files)} file(s)")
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

        for idx, file in enumerate(files, 1):
            logger.info(f"📄 Processing file {idx}/{len(files)}: {file.filename}")
            content = await file.read()
            logger.info(f"   📦 File size: {len(content)} bytes")

            # Save temporarily
            with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as tmp:
                tmp.write(content)
                tmp_path = tmp.name
            logger.info(f"   💾 Saved to temp file: {tmp_path}")

            try:
                # Extract text based on file type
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
                    logger.warning(f"   ⚠️ Unsupported file type, skipping: {file.filename}")
                    continue
            finally:
                os.unlink(tmp_path)
                logger.info(f"   🗑️ Deleted temp file")

        logger.info(f"📊 Total text extracted: {len(all_text)} characters")

        if not all_text.strip():
            logger.error("❌ No text could be extracted from any documents!")
            raise HTTPException(status_code=400, detail="No text could be extracted from documents")

        # Store document text
        documents_store[session_id] = all_text
        chat_history[session_id] = []
        logger.info(f"💾 Stored document text for session {session_id}")

        # Count approximate chunks
        chunks = len(all_text) // 1000 + 1
        logger.info(f"📦 Created {chunks} approximate chunks")

        logger.info("✅ UPLOAD SUCCESSFUL!")
        logger.info("=" * 80)

        return JSONResponse({
            "message": "Documents processed successfully",
            "session_id": session_id,
            "files_processed": len(files),
            "chunks_created": chunks
        })

    except HTTPException as he:
        logger.error(f"❌ HTTP Exception: {he.detail}")
        raise
    except Exception as e:
        logger.error(f"❌ UPLOAD ERROR: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/question")
async def ask_question(request: QuestionRequest):
    """Ask a question about uploaded documents"""
    logger.info("=" * 80)
    logger.info(f"❓ QUESTION REQUEST: '{request.question}'")
    logger.info(f"🆔 Session ID: {request.session_id}")
    try:
        session_id = request.session_id

        if session_id not in documents_store:
            logger.error(f"❌ Session {session_id} not found!")
            raise HTTPException(status_code=404, detail="Session not found. Please upload documents first.")

        logger.info("✅ Session found")

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            logger.error("❌ GROQ_API_KEY not found!")
            raise HTTPException(status_code=500, detail="Groq API key not configured")

        # Get document text
        document_text = documents_store[session_id]
        logger.info(f"📄 Document text length: {len(document_text)} chars")

        # Limit document text to avoid token limits (first 10000 chars)
        original_length = len(document_text)
        if len(document_text) > 10000:
            document_text = document_text[:10000] + "\n\n[Document truncated...]"
            logger.info(f"✂️ Truncated document from {original_length} to 10000 chars")

        # Build conversation history
        history = chat_history.get(session_id, [])

        # Create prompt
        system_prompt = f"""You are a helpful AI assistant. Answer questions based on the following document:

DOCUMENT:
{document_text}

Answer the user's question accurately based on the document content. If the answer is not in the document, say so."""

        messages = [
            {"role": "system", "content": system_prompt}
        ]

        # Add chat history
        for msg in history[-4:]:  # Last 4 messages for context
            messages.append(msg)

        # Add current question
        messages.append({"role": "user", "content": request.question})

        # Call Groq API
        logger.info("🤖 Calling Groq API with llama-3.3-70b-versatile...")
        logger.info(f"📨 Sending {len(messages)} messages to Groq")

        client = Groq(api_key=api_key)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0,
            max_tokens=4096
        )

        answer = response.choices[0].message.content
        logger.info(f"✅ Received answer from Groq ({len(answer)} chars)")
        logger.info(f"💬 Answer preview: {answer[:100]}...")

        # Save to history
        chat_history[session_id].append({"role": "user", "content": request.question})
        chat_history[session_id].append({"role": "assistant", "content": answer})
        logger.info(f"💾 Saved conversation to history (now {len(chat_history[session_id])} messages)")

        # Extract source snippet (first occurrence of relevant text)
        logger.info("🔍 Extracting source snippet...")
        question_lower = request.question.lower()
        words = question_lower.split()
        source_snippet = "Document content was used to generate this answer."

        for word in words:
            if len(word) > 3 and word in document_text.lower():
                idx = document_text.lower().find(word)
                if idx != -1:
                    start = max(0, idx - 150)
                    end = min(len(document_text), idx + 150)
                    source_snippet = "..." + document_text[start:end] + "..."
                    logger.info(f"✓ Found relevant snippet for word '{word}'")
                    break

        logger.info("✅ QUESTION ANSWERED SUCCESSFULLY!")
        logger.info("=" * 80)

        return JSONResponse({
            "answer": answer,
            "sources": [
                {
                    "content": source_snippet,
                    "metadata": {"source": "uploaded_document"}
                }
            ]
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
    if session_id in documents_store:
        del documents_store[session_id]
        logger.info(f"✓ Deleted document store for {session_id}")
    if session_id in chat_history:
        del chat_history[session_id]
        logger.info(f"✓ Deleted chat history for {session_id}")
    logger.info("✅ Session deleted successfully")
    return {"message": "Session deleted successfully"}

# Vercel serverless function handler
handler = app
