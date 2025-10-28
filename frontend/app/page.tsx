'use client'

import { useState } from 'react'
import axios from 'axios'
import Sidebar from './components/Sidebar'
import ChatPanel from './components/ChatPanel'
import DocumentsPanel from './components/DocumentsPanel'
import HistoryPanel from './components/HistoryPanel'

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{ content: string; metadata: any }>
  rag_metadata?: {
    mode?: string
    retrieval_method?: string
    note?: string
  }
}

interface Document {
  session_id: string
  filename: string
  chunks_count: number
  upload_date: string
  file_size?: number
}

interface ChatSession {
  session_id: string
  document_name: string
  title: string
  preview: string
  message_count: number
  last_accessed: string
}

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [currentFileName, setCurrentFileName] = useState<string | undefined>(undefined)

  // New states for Documents and History features
  const [documents, setDocuments] = useState<Document[]>([])
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([])
  const [showDocumentsPanel, setShowDocumentsPanel] = useState(false)
  const [showHistoryPanel, setShowHistoryPanel] = useState(false)

  const handleNewChat = () => {
    setMessages([])
    setSessionId(null)
    setCurrentFileName(undefined)
  }

  // Fetch all documents from database
  const handleViewDocuments = async () => {
    try {
      const response = await axios.get('/api/documents')
      setDocuments(response.data.documents)
      setShowDocumentsPanel(true)
    } catch (error: any) {
      console.error('Error fetching documents:', error)
      alert('Failed to load documents: ' + (error.response?.data?.detail || error.message))
    }
  }

  // Fetch all chat sessions
  const handleViewHistory = async () => {
    try {
      const response = await axios.get('/api/sessions')
      setChatSessions(response.data.sessions)
      setShowHistoryPanel(true)
    } catch (error: any) {
      console.error('Error fetching sessions:', error)
      alert('Failed to load chat history: ' + (error.response?.data?.detail || error.message))
    }
  }

  // Switch to a different document
  const handleSelectDocument = async (newSessionId: string, filename: string) => {
    try {
      // Load the chat history for this document
      const response = await axios.get(`/api/history/${newSessionId}`)
      const history = response.data.history

      // Convert history to messages format
      const loadedMessages: Message[] = history.map((msg: any) => ({
        role: msg.role,
        content: msg.content,
        sources: msg.sources,
        rag_metadata: msg.rag_metadata
      }))

      setSessionId(newSessionId)
      setCurrentFileName(filename)
      setMessages(loadedMessages)
      setShowDocumentsPanel(false)

      console.log(`Switched to document: ${filename} (session: ${newSessionId})`)
    } catch (error: any) {
      console.error('Error switching document:', error)
      alert('Failed to switch document: ' + (error.response?.data?.detail || error.message))
    }
  }

  // Delete a document
  const handleDeleteDocument = async (sessionIdToDelete: string) => {
    try {
      await axios.delete(`/api/documents/${sessionIdToDelete}`)

      // Remove from local state
      setDocuments(prev => prev.filter(doc => doc.session_id !== sessionIdToDelete))

      // If deleting current document, reset
      if (sessionIdToDelete === sessionId) {
        setSessionId(null)
        setMessages([])
        setCurrentFileName(undefined)
      }

      console.log(`Deleted document with session: ${sessionIdToDelete}`)
    } catch (error: any) {
      console.error('Error deleting document:', error)
      alert('Failed to delete document: ' + (error.response?.data?.detail || error.message))
    }
  }

  const handleSendMessage = async (question: string) => {
    if (!sessionId) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Please upload a document first using the Upload button in the sidebar.'
      }])
      return
    }

    const userMessage: Message = { role: 'user', content: question }
    setMessages(prev => [...prev, userMessage])
    setLoading(true)

    try {
      const response = await axios.post('/api/question', {
        question,
        session_id: sessionId
      })

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.answer,
        sources: response.data.sources,
        rag_metadata: response.data.rag_metadata
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `❌ Error: ${error.response?.data?.detail || error.message}`
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (files: File[]) => {
    console.log('🟢 handleUpload called with files:', files)
    setUploading(true)
    const formData = new FormData()
    files.forEach(file => {
      console.log('🟢 Appending file to FormData:', file.name, file.size, 'bytes')
      formData.append('files', file)
    })

    try {
      console.log('🟢 Sending POST to /api/upload')
      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      console.log('🟢 Upload response:', response.data)
      setSessionId(response.data.session_id)
      setCurrentFileName(files[0].name)

      setMessages([{
        role: 'assistant',
        content: `✅ Successfully processed ${response.data.files_processed} document(s) into ${response.data.chunks_created} chunks. You can now ask questions!`
      }])
    } catch (error: any) {
      console.error('🔴 Upload error:', error)
      console.error('🔴 Error response:', error.response?.data)
      setMessages([{
        role: 'assistant',
        content: `❌ Upload failed: ${error.response?.data?.detail || error.message}`
      }])
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white overflow-hidden">
      {/* Left Sidebar */}
      <Sidebar
        onNewChat={handleNewChat}
        onUpload={handleUpload}
        uploading={uploading}
        onViewDocuments={handleViewDocuments}
        onViewHistory={handleViewHistory}
      />

      {/* Main Content Area */}
      {!sessionId ? (
        // Upload State - Show centered upload icon
        <div className="flex-1 flex items-center justify-center">
          <button
            onClick={() => {
              const input = document.createElement('input')
              input.type = 'file'
              input.accept = '.pdf,.txt'
              input.multiple = true
              input.onchange = (e: any) => {
                const files = Array.from(e.target.files || []) as File[]
                if (files.length > 0) {
                  handleUpload(files)
                }
              }
              input.click()
            }}
            disabled={uploading}
            className="flex flex-col items-center space-y-6 p-16 rounded-xl hover:bg-gray-900/50 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group max-w-2xl"
          >
            <div className="p-8 bg-blue-600/10 rounded-full group-hover:bg-blue-600/20 transition-colors">
              <svg className="w-24 h-24 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="text-center space-y-3">
              <h2 className="text-2xl font-bold text-white">
                {uploading ? 'Uploading Document...' : 'Upload Your Document'}
              </h2>
              <p className="text-gray-400 text-lg">
                {uploading ? 'Please wait while we process your file' : 'Drag and drop a file here or click to browse'}
              </p>
              <div className="pt-2 space-y-2">
                <p className="text-blue-400 text-base font-medium">Supported Formats: PDF, TXT</p>
                <p className="text-gray-500 text-sm">Upload one or multiple documents to get started</p>
              </div>
            </div>
          </button>
        </div>
      ) : (
        // Chat Panel - Show after upload
        <ChatPanel
          messages={messages}
          onSendMessage={handleSendMessage}
          loading={loading}
          sessionId={sessionId}
        />
      )}

      {/* Documents Panel Modal */}
      {showDocumentsPanel && (
        <DocumentsPanel
          documents={documents}
          currentSessionId={sessionId}
          onSelectDocument={handleSelectDocument}
          onDeleteDocument={handleDeleteDocument}
          onClose={() => setShowDocumentsPanel(false)}
        />
      )}

      {/* History Panel Modal */}
      {showHistoryPanel && (
        <HistoryPanel
          sessions={chatSessions}
          currentSessionId={sessionId}
          onSelectSession={handleSelectDocument}
          onClose={() => setShowHistoryPanel(false)}
        />
      )}
    </div>
  )
}
