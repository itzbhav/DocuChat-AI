'use client'

import { useState } from 'react'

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

interface ChatPanelProps {
  messages: Message[]
  onSendMessage: (message: string) => void
  loading: boolean
  sessionId: string | null
}

export default function ChatPanel({ messages, onSendMessage, loading, sessionId }: ChatPanelProps) {
  const [input, setInput] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !loading) {
      onSendMessage(input)
      setInput('')
    }
  }

  // Helper function to get relevance color
  const getRelevanceColor = (score: number) => {
    const percentage = score * 100
    if (percentage >= 60) return 'text-green-400' // High relevance
    if (percentage >= 40) return 'text-yellow-400' // Medium relevance
    return 'text-orange-400' // Low relevance
  }

  // Helper function to get relevance label
  const getRelevanceLabel = (score: number) => {
    const percentage = score * 100
    if (percentage >= 60) return 'High'
    if (percentage >= 40) return 'Medium'
    return 'Low'
  }

  return (
    <div className="flex-1 bg-[#1a1a1a] border-l border-gray-800 flex flex-col h-screen">
      {/* Header */}
      <div className="p-8 border-b border-gray-800">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-white">DocuChat AI</h2>
          <div className="flex items-center space-x-2">
            <button className="p-2 hover:bg-gray-800 rounded text-gray-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            <button className="p-2 hover:bg-gray-800 rounded text-gray-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
            <button className="p-2 hover:bg-gray-800 rounded text-gray-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center space-x-4 text-sm">
          <span className="text-gray-400 font-medium">{sessionId ? 'Document loaded' : 'No document'}</span>
          <span className={`px-3 py-1.5 rounded font-semibold ${sessionId ? 'bg-green-900/30 text-green-400' : 'bg-gray-800 text-gray-500'}`}>
            RAG {sessionId ? 'ON' : 'OFF'}
          </span>
          <span className="text-gray-400 font-medium">Groq Llama 3.3</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        {messages.length === 0 && (
          <div className="space-y-4">
            <button className="w-full text-left p-5 bg-blue-600/10 border border-blue-600/20 rounded-lg hover:bg-blue-600/20 transition-colors">
              <p className="text-base font-medium text-blue-400">What is RAG?</p>
            </button>
          </div>
        )}

        {messages.map((message, idx) => (
          <div key={idx} className="space-y-4">
            {message.role === 'user' ? (
              <div className="flex justify-end">
                <div className="bg-blue-600 text-white px-6 py-3 rounded-lg max-w-2xl">
                  <p className="text-base">{message.content}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Show mode indicator if using general knowledge */}
                {message.rag_metadata?.mode === 'fallback' && (
                  <div className="bg-purple-900/20 border border-purple-600/30 px-4 py-3 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm text-purple-300 font-medium">
                        General Knowledge Mode - No relevant info found in your document
                      </span>
                    </div>
                  </div>
                )}

                <div className="bg-gray-800/50 px-6 py-4 rounded-lg">
                  <p className="text-base text-gray-300 leading-relaxed">{message.content}</p>
                </div>
                {message.sources && message.sources.length > 0 && (() => {
                  // Filter sources with relevance >= 50%
                  const relevantSources = message.sources.filter(source =>
                    source.metadata?.similarity_score && source.metadata.similarity_score >= 0.50
                  )

                  return (
                    <div className="space-y-4 mt-6">
                      {relevantSources.length > 0 ? (
                        <>
                          <div className="flex items-center space-x-2 mb-3">
                            <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span className="text-base font-semibold text-blue-400">
                              Relevant Sources ({relevantSources.length} of {message.sources.length} chunks)
                            </span>
                          </div>
                          {relevantSources.map((source, sourceIdx) => {
                            const score = source.metadata?.similarity_score || 0
                            const percentage = (score * 100).toFixed(1)
                            return (
                              <div key={sourceIdx} className="bg-gray-900/50 px-5 py-4 rounded-lg border border-gray-800 hover:border-gray-700 transition-colors">
                                <div className="flex items-center justify-between mb-3">
                                  <span className="text-sm font-semibold text-blue-400">Chunk #{source.metadata?.chunk_index || sourceIdx}</span>
                                  <div className="flex items-center space-x-2">
                                    <span className={`text-xs px-2 py-1 rounded ${
                                      score >= 0.60 ? 'bg-green-900/30 text-green-400' :
                                      score >= 0.40 ? 'bg-yellow-900/30 text-yellow-400' :
                                      'bg-orange-900/30 text-orange-400'
                                    } font-semibold`}>
                                      {getRelevanceLabel(score)}
                                    </span>
                                    <span className={`text-sm font-bold ${getRelevanceColor(score)}`}>
                                      {percentage}%
                                    </span>
                                  </div>
                                </div>
                                <p className="text-sm text-gray-300 leading-relaxed">{source.content}</p>
                              </div>
                            )
                          })}
                        </>
                      ) : (
                        <div className="bg-yellow-900/20 border border-yellow-900/30 px-5 py-4 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <span className="text-sm text-yellow-400 font-medium">
                              No highly relevant sources found (all below 50% relevance threshold)
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-gray-400">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 border-t border-gray-800">
        <form onSubmit={handleSubmit} className="flex items-center space-x-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your document..."
            className="flex-1 bg-gray-800 text-white px-6 py-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-gray-500 text-base"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  )
}
