import Database from 'better-sqlite3';
import path from 'path';

// Database file path
const DB_PATH = path.join(process.cwd(), 'fee_sesmag.db');

// Initialize database connection
let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initializeSchema();
  }
  return db;
}

// Initialize database schema
function initializeSchema() {
  const database = db!;

  // Create conversations table
  database.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create messages table
  database.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    )
  `);

  // Create uploaded_files table
  database.exec(`
    CREATE TABLE IF NOT EXISTS uploaded_files (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      mime_type TEXT NOT NULL,
      extracted_text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    )
  `);

  // Create indexes for better query performance
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_files_conversation_id ON uploaded_files(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations(updated_at DESC);
  `);

  console.log('Database schema initialized successfully');
}

// Conversation operations
export function createConversation(id: string, title: string): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    INSERT INTO conversations (id, title) VALUES (?, ?)
  `);
  stmt.run(id, title);
}

export function getConversation(id: string) {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM conversations WHERE id = ?
  `);
  return stmt.get(id);
}

export function getAllConversations() {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM conversations ORDER BY updated_at DESC
  `);
  return stmt.all();
}

export function updateConversationTimestamp(id: string): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `);
  stmt.run(id);
}

export function deleteConversation(id: string): void {
  const database = getDatabase();
  const stmt = database.prepare(`DELETE FROM conversations WHERE id = ?`);
  stmt.run(id);
}

// Message operations
export function addMessage(
  id: string,
  conversationId: string,
  role: 'user' | 'assistant' | 'system',
  content: string
): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)
  `);
  stmt.run(id, conversationId, role, content);
  updateConversationTimestamp(conversationId);
}

export function getMessagesByConversation(conversationId: string) {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC
  `);
  return stmt.all(conversationId);
}

// File operations
export function addUploadedFile(
  id: string,
  conversationId: string,
  originalName: string,
  storedName: string,
  filePath: string,
  fileSize: number,
  mimeType: string,
  extractedText: string | null
): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    INSERT INTO uploaded_files (id, conversation_id, original_name, stored_name, file_path, file_size, mime_type, extracted_text)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(id, conversationId, originalName, storedName, filePath, fileSize, mimeType, extractedText);
}

export function getFilesByConversation(conversationId: string) {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM uploaded_files WHERE conversation_id = ? ORDER BY created_at ASC
  `);
  return stmt.all(conversationId);
}

export function getFileById(id: string) {
  const database = getDatabase();
  const stmt = database.prepare(`SELECT * FROM uploaded_files WHERE id = ?`);
  return stmt.get(id);
}

// Get conversation with messages and files
export function getFullConversation(conversationId: string) {
  const conversation = getConversation(conversationId);
  if (!conversation) return null;

  const messages = getMessagesByConversation(conversationId);
  const files = getFilesByConversation(conversationId);

  return {
    ...conversation,
    messages,
    files
  };
}

// Types for database records
export interface ConversationRecord {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface MessageRecord {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

export interface FileRecord {
  id: string;
  conversation_id: string;
  original_name: string;
  stored_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  extracted_text: string | null;
  created_at: string;
}
