from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
import os
import tempfile
import shutil
from dotenv import load_dotenv

from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain.chains import ConversationalRetrievalChain
from langchain.memory import ConversationBufferMemory
from groq import Groq
from langchain.llms.base import LLM
from typing import Any, List, Optional
from pydantic import Field

load_dotenv()

# Custom Groq LLM wrapper for LangChain
class GroqLLM(LLM):
    groq_api_key: str = Field(default="")
    model_name: str = Field(default="llama-3.1-70b-versatile")
    temperature: float = Field(default=0)
    max_tokens: int = Field(default=4096)

    @property
    def _llm_type(self) -> str:
        return "groq"

    def _call(
        self,
        prompt: str,
        stop: Optional[List[str]] = None,
        **kwargs: Any,
    ) -> str:
        client = Groq(api_key=self.groq_api_key)
        response = client.chat.completions.create(
            model=self.model_name,
            messages=[{"role": "user", "content": prompt}],
            temperature=self.temperature,
            max_tokens=self.max_tokens,
        )
        return response.choices[0].message.content

app = FastAPI(title="DocuChat API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (in production, use Redis or database)
vector_stores = {}
conversations = {}

class QuestionRequest(BaseModel):
    question: str
    session_id: str

class UploadResponse(BaseModel):
    message: str
    session_id: str
    files_processed: int

@app.get("/")
async def root():
    return {"message": "DocuChat API is running", "status": "healthy"}

@app.post("/api/upload")
async def upload_documents(files: List[UploadFile] = File(...)):
    """Upload and process documents"""
    try:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="Groq API key not configured")

        documents = []
        session_id = str(hash(tuple([f.filename for f in files])))

        for file in files:
            # Save temporarily
            with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as tmp:
                content = await file.read()
                tmp.write(content)
                tmp_path = tmp.name

            try:
                # Load document
                if file.filename.endswith('.pdf'):
                    loader = PyPDFLoader(tmp_path)
                elif file.filename.endswith('.txt'):
                    loader = TextLoader(tmp_path)
                else:
                    os.unlink(tmp_path)
                    continue

                docs = loader.load()
                documents.extend(docs)

            finally:
                os.unlink(tmp_path)

        if not documents:
            raise HTTPException(status_code=400, detail="No valid documents processed")

        # Split documents
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200
        )
        chunks = text_splitter.split_documents(documents)

        # Create vector store with free local embeddings
        embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'}
        )
        vectorstore = Chroma.from_documents(
            documents=chunks,
            embedding=embeddings
        )

        # Create conversation chain with Groq (FREE!)
        llm = GroqLLM(
            groq_api_key=api_key,
            model_name="llama-3.1-70b-versatile",
            temperature=0,
            max_tokens=4096
        )

        memory = ConversationBufferMemory(
            memory_key='chat_history',
            return_messages=True,
            output_key='answer'
        )

        conversation = ConversationalRetrievalChain.from_llm(
            llm=llm,
            retriever=vectorstore.as_retriever(search_kwargs={"k": 3}),
            memory=memory,
            return_source_documents=True
        )

        # Store in memory
        vector_stores[session_id] = vectorstore
        conversations[session_id] = conversation

        return JSONResponse({
            "message": "Documents processed successfully",
            "session_id": session_id,
            "files_processed": len(files),
            "chunks_created": len(chunks)
        })

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/question")
async def ask_question(request: QuestionRequest):
    """Ask a question about uploaded documents"""
    try:
        session_id = request.session_id

        if session_id not in conversations:
            raise HTTPException(status_code=404, detail="Session not found. Please upload documents first.")

        conversation = conversations[session_id]

        response = conversation({
            'question': request.question
        })

        answer = response['answer']
        sources = response.get('source_documents', [])

        return JSONResponse({
            "answer": answer,
            "sources": [
                {
                    "content": doc.page_content[:300],
                    "metadata": doc.metadata
                }
                for doc in sources
            ]
        })

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/session/{session_id}")
async def delete_session(session_id: str):
    """Delete a session and free up memory"""
    if session_id in conversations:
        del conversations[session_id]
    if session_id in vector_stores:
        del vector_stores[session_id]

    return {"message": "Session deleted successfully"}

# Vercel serverless function handler
handler = app
