"""
Migration script to add rag_metadata column to existing databases
Run this if you have an existing docuchat.db file
"""
import sqlite3
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DB_PATH = Path(__file__).parent / "docuchat.db"

def migrate():
    """Add rag_metadata column to chat_history table"""
    if not DB_PATH.exists():
        logger.info("No existing database found - no migration needed")
        return

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Check if column already exists
    cursor.execute("PRAGMA table_info(chat_history)")
    columns = [col[1] for col in cursor.fetchall()]

    if 'rag_metadata' in columns:
        logger.info("✅ rag_metadata column already exists - no migration needed")
        conn.close()
        return

    # Add the column
    logger.info("📝 Adding rag_metadata column to chat_history table...")
    cursor.execute("ALTER TABLE chat_history ADD COLUMN rag_metadata TEXT")
    conn.commit()
    conn.close()

    logger.info("✅ Migration completed successfully!")
    logger.info("   The rag_metadata column has been added to chat_history table")

if __name__ == "__main__":
    migrate()
