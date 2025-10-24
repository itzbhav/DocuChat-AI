'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{ content: string; metadata: any }>
}

interface ChatMessageProps {
  message: Message
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const [showSources, setShowSources] = useState(false)
  const isUser = message.role === 'user'

  return (
    <div className={`chat-message flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-3xl ${isUser ? 'order-2' : 'order-1'}`}>
        <div
          className={`px-4 py-3 rounded-lg ${
            isUser
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-900'
          }`}
        >
          <ReactMarkdown className="prose prose-sm max-w-none">
            {message.content}
          </ReactMarkdown>
        </div>

        {message.sources && message.sources.length > 0 && (
          <div className="mt-2">
            <button
              onClick={() => setShowSources(!showSources)}
              className="text-xs text-gray-500 hover:text-gray-700 flex items-center space-x-1"
            >
              <span>📖</span>
              <span>{showSources ? 'Hide' : 'View'} Sources ({message.sources.length})</span>
            </button>

            {showSources && (
              <div className="mt-2 space-y-2">
                {message.sources.map((source, idx) => (
                  <div key={idx} className="bg-white border border-gray-200 rounded p-3 text-xs">
                    <p className="font-semibold text-gray-700 mb-1">Source {idx + 1}</p>
                    <p className="text-gray-600">{source.content}...</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className={`flex-shrink-0 ${isUser ? 'order-1 mr-3' : 'order-2 ml-3'}`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? 'bg-blue-600' : 'bg-gray-300'
        }`}>
          <span className="text-sm">{isUser ? '👤' : '🤖'}</span>
        </div>
      </div>
    </div>
  )
}
