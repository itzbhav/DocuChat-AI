import sqlite3
import json
import pickle
import numpy as np
from datetime import datetime
from typing import List, Dict, Optional, Tuple
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

# Create db directory if it doesn't exist
DB_DIR = Path(__file__).parent
DB_DIR.mkdir(exist_ok=True)
DB_PATH = DB_DIR / "docuchat.db"

class Database:
    def __init__(self, db_path: str = str(DB_PATH)):
        self.db_path = db_path
        self.init_database()

    def get_connection(self):
        """Get a database connection"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row  # Enable column access by name
        return conn

    def init_database(self):
        """Initialize database with schema"""
        logger.info(f"📦 Initializing database at {self.db_path}")
        conn = self.get_connection()
        cursor = conn.cursor()

        # Documents table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT UNIQUE NOT NULL,
                filename TEXT NOT NULL,
                file_size INTEGER,
                chunks_count INTEGER NOT NULL,
                upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Sessions table (stores RAG data)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                chunks TEXT NOT NULL,
                embeddings BLOB NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Chat history table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                sources TEXT,
                rag_metadata TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
            )
        """)

        conn.commit()
        conn.close()
        logger.info("✅ Database initialized successfully")

    # ========== DOCUMENT OPERATIONS ==========

    def save_document(self, session_id: str, filename: str, file_size: int, chunks_count: int):
        """Save document metadata"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            INSERT OR REPLACE INTO documents (session_id, filename, file_size, chunks_count)
            VALUES (?, ?, ?, ?)
        """, (session_id, filename, file_size, chunks_count))

        conn.commit()
        conn.close()
        logger.info(f"💾 Saved document: {filename} (session: {session_id})")

    def get_all_documents(self) -> List[Dict]:
        """Get all documents"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT session_id, filename, file_size, chunks_count, upload_date
            FROM documents
            ORDER BY upload_date DESC
        """)

        documents = []
        for row in cursor.fetchall():
            documents.append({
                "session_id": row["session_id"],
                "filename": row["filename"],
                "file_size": row["file_size"],
                "chunks_count": row["chunks_count"],
                "upload_date": row["upload_date"]
            })

        conn.close()
        return documents

    def delete_document(self, session_id: str):
        """Delete document and associated data"""
        conn = self.get_connection()
        cursor = conn.cursor()

        # Delete from all tables (cascade will handle chat_history)
        cursor.execute("DELETE FROM documents WHERE session_id = ?", (session_id,))
        cursor.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
        cursor.execute("DELETE FROM chat_history WHERE session_id = ?", (session_id,))

        conn.commit()
        conn.close()
        logger.info(f"🗑️ Deleted document with session: {session_id}")

    # ========== SESSION OPERATIONS (RAG DATA) ==========

    def save_session(self, session_id: str, chunks: List[str], embeddings: np.ndarray):
        """Save RAG session data (chunks + embeddings)"""
        conn = self.get_connection()
        cursor = conn.cursor()

        # Convert to storable formats
        chunks_json = json.dumps(chunks)
        embeddings_blob = pickle.dumps(embeddings)

        cursor.execute("""
            INSERT OR REPLACE INTO sessions (session_id, chunks, embeddings)
            VALUES (?, ?, ?)
        """, (session_id, chunks_json, embeddings_blob))

        conn.commit()
        conn.close()
        logger.info(f"💾 Saved session data: {session_id}")

    def get_session(self, session_id: str) -> Optional[Tuple[List[str], np.ndarray]]:
        """Get RAG session data"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT chunks, embeddings FROM sessions WHERE session_id = ?
        """, (session_id,))

        row = cursor.fetchone()
        conn.close()

        if row:
            chunks = json.loads(row["chunks"])
            embeddings = pickle.loads(row["embeddings"])
            return chunks, embeddings
        return None

    def session_exists(self, session_id: str) -> bool:
        """Check if session exists"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT 1 FROM sessions WHERE session_id = ? LIMIT 1", (session_id,))
        exists = cursor.fetchone() is not None

        conn.close()
        return exists

    # ========== CHAT HISTORY OPERATIONS ==========

    def save_chat_message(self, session_id: str, role: str, content: str, sources: Optional[List[Dict]] = None, rag_metadata: Optional[Dict] = None):
        """Save a chat message"""
        conn = self.get_connection()
        cursor = conn.cursor()

        sources_json = json.dumps(sources) if sources else None
        rag_metadata_json = json.dumps(rag_metadata) if rag_metadata else None

        # Check if rag_metadata column exists (for backwards compatibility)
        cursor.execute("PRAGMA table_info(chat_history)")
        columns = [col[1] for col in cursor.fetchall()]

        if 'rag_metadata' in columns:
            cursor.execute("""
                INSERT INTO chat_history (session_id, role, content, sources, rag_metadata)
                VALUES (?, ?, ?, ?, ?)
            """, (session_id, role, content, sources_json, rag_metadata_json))
        else:
            # Fallback for old database schema
            cursor.execute("""
                INSERT INTO chat_history (session_id, role, content, sources)
                VALUES (?, ?, ?, ?)
            """, (session_id, role, content, sources_json))

        conn.commit()
        conn.close()

    def get_chat_history(self, session_id: str, limit: Optional[int] = None) -> List[Dict]:
        """Get chat history for a session"""
        conn = self.get_connection()
        cursor = conn.cursor()

        # Check if rag_metadata column exists (for backwards compatibility)
        cursor.execute("PRAGMA table_info(chat_history)")
        columns = [col[1] for col in cursor.fetchall()]
        has_rag_metadata = 'rag_metadata' in columns

        if has_rag_metadata:
            query = """
                SELECT role, content, sources, rag_metadata, timestamp
                FROM chat_history
                WHERE session_id = ?
                ORDER BY timestamp ASC
            """
        else:
            query = """
                SELECT role, content, sources, timestamp
                FROM chat_history
                WHERE session_id = ?
                ORDER BY timestamp ASC
            """

        if limit:
            query += f" LIMIT {limit}"

        cursor.execute(query, (session_id,))

        history = []
        for row in cursor.fetchall():
            message = {
                "role": row["role"],
                "content": row["content"],
                "timestamp": row["timestamp"]
            }
            if row["sources"]:
                message["sources"] = json.loads(row["sources"])
            if has_rag_metadata and row["rag_metadata"]:
                message["rag_metadata"] = json.loads(row["rag_metadata"])
            history.append(message)

        conn.close()
        return history

    def get_recent_chat_messages(self, session_id: str, count: int = 4) -> List[Dict]:
        """Get recent messages for context (for LLM)"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT role, content
            FROM chat_history
            WHERE session_id = ?
            ORDER BY timestamp DESC
            LIMIT ?
        """, (session_id, count))

        messages = []
        for row in cursor.fetchall():
            messages.append({
                "role": row["role"],
                "content": row["content"]
            })

        conn.close()
        return list(reversed(messages))  # Reverse to get chronological order

    def clear_chat_history(self, session_id: str):
        """Clear chat history for a session"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("DELETE FROM chat_history WHERE session_id = ?", (session_id,))

        conn.commit()
        conn.close()
        logger.info(f"🗑️ Cleared chat history for session: {session_id}")

    # ========== UTILITY OPERATIONS ==========

    def get_database_stats(self) -> Dict:
        """Get database statistics"""
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT COUNT(*) as count FROM documents")
        doc_count = cursor.fetchone()["count"]

        cursor.execute("SELECT COUNT(*) as count FROM sessions")
        session_count = cursor.fetchone()["count"]

        cursor.execute("SELECT COUNT(*) as count FROM chat_history")
        message_count = cursor.fetchone()["count"]

        conn.close()

        return {
            "documents": doc_count,
            "sessions": session_count,
            "messages": message_count
        }

    def get_all_sessions_with_metadata(self) -> List[Dict]:
        """Get all chat sessions with metadata (title, preview, message count, last accessed)"""
        conn = self.get_connection()
        cursor = conn.cursor()

        # Get all documents with their first message as title/preview and last message time
        cursor.execute("""
            SELECT
                d.session_id,
                d.filename as document_name,
                COUNT(ch.id) as message_count,
                MAX(ch.timestamp) as last_accessed,
                (SELECT content FROM chat_history
                 WHERE session_id = d.session_id AND role = 'user'
                 ORDER BY timestamp ASC LIMIT 1) as first_question
            FROM documents d
            LEFT JOIN chat_history ch ON d.session_id = ch.session_id
            GROUP BY d.session_id, d.filename
            ORDER BY last_accessed DESC
        """)

        sessions = []
        for row in cursor.fetchall():
            # Generate title from first question or use document name
            first_q = row["first_question"]
            if first_q:
                # Use first 50 chars of first question as title
                title = first_q[:50] + "..." if len(first_q) > 50 else first_q
                # Use first 100 chars as preview
                preview = first_q[:100] + "..." if len(first_q) > 100 else first_q
            else:
                title = f"Chat with {row['document_name']}"
                preview = "No messages yet"

            sessions.append({
                "session_id": row["session_id"],
                "document_name": row["document_name"],
                "title": title,
                "preview": preview,
                "message_count": row["message_count"],
                "last_accessed": row["last_accessed"] or datetime.now().isoformat()
            })

        conn.close()
        return sessions

# Global database instance
db = Database()
