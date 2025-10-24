'use client'

import { useState, useRef } from 'react'
import axios from 'axios'
import FileUpload from './components/FileUpload'
import ChatMessage from './components/ChatMessage'

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{ content: string; metadata: any }>
}

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleUpload = async (files: File[]) => {
    setUploading(true)
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))

    try {
      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setSessionId(response.data.session_id)
      setMessages([{
        role: 'assistant',
        content: `✅ Successfully processed ${response.data.files_processed} document(s) into ${response.data.chunks_created} chunks. You can now ask questions!`
      }])
    } catch (error: any) {
      alert('Error uploading files: ' + (error.response?.data?.detail || error.message))
    } finally {
      setUploading(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || !sessionId || loading) return

    const userMessage: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await axios.post('/api/question', {
        question: input,
        session_id: sessionId
      })

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.answer,
        sources: response.data.sources
      }

      setMessages(prev => [...prev, assistantMessage])
      scrollToBottom()
    } catch (error: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Error: ' + (error.response?.data?.detail || error.message)
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="text-3xl">📚</div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">DocuChat</h1>
                <p className="text-sm text-gray-500">AI-Powered Document Q&A</p>
              </div>
            </div>
            <div className="text-sm text-gray-500">
              {sessionId && <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full">Connected</span>}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-8">
              <h2 className="text-lg font-semibold mb-4">Upload Documents</h2>
              <FileUpload onUpload={handleUpload} loading={uploading} />

              <div className="mt-6 pt-6 border-t">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">💡 Tips</h3>
                <ul className="text-xs text-gray-600 space-y-2">
                  <li>• Upload PDF or TXT files</li>
                  <li>• Ask specific questions</li>
                  <li>• View source citations</li>
                  <li>• Multiple docs supported</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Main Chat Area */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-md h-[calc(100vh-12rem)] flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 && !sessionId && (
                  <div className="text-center text-gray-500 mt-20">
                    <div className="text-6xl mb-4">📄</div>
                    <h3 className="text-xl font-semibold mb-2">Welcome to DocuChat!</h3>
                    <p className="text-sm">Upload your documents to get started</p>

                    <div className="mt-8 grid grid-cols-2 gap-4 max-w-md mx-auto">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="text-2xl mb-2">🎯</div>
                        <p className="text-xs font-medium">Accurate Answers</p>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <div className="text-2xl mb-2">⚡</div>
                        <p className="text-xs font-medium">Fast Processing</p>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="text-2xl mb-2">📖</div>
                        <p className="text-xs font-medium">Source Citations</p>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg">
                        <div className="text-2xl mb-2">🔒</div>
                        <p className="text-xs font-medium">Secure & Private</p>
                      </div>
                    </div>
                  </div>
                )}

                {messages.map((message, index) => (
                  <ChatMessage key={index} message={message} />
                ))}

                {loading && (
                  <div className="flex items-center space-x-2 text-gray-500">
                    <div className="animate-bounce">●</div>
                    <div className="animate-bounce delay-100">●</div>
                    <div className="animate-bounce delay-200">●</div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              {sessionId && (
                <div className="border-t p-4">
                  <form onSubmit={handleSendMessage} className="flex space-x-4">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Ask a question about your documents..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={loading}
                    />
                    <button
                      type="submit"
                      disabled={loading || !input.trim()}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                      {loading ? 'Thinking...' : 'Send'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
