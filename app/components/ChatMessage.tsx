'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { copyToClipboard, formatMessageForClipboard } from '../utils/clipboard'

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
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const handleCopy = async () => {
    const text = formatMessageForClipboard(message.content, message.sources)
    const success = await copyToClipboard(text)

    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className={`chat-message flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-3xl w-full ${isUser ? 'order-2' : 'order-1'}`}>
        <div
          className={`px-4 py-3 rounded-xl shadow-sm ${
            isUser
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
              : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
          }`}
        >
          <div className="flex items-start justify-between space-x-3">
            <div className="flex-1 min-w-0">
              <ReactMarkdown className="prose prose-sm max-w-none dark:prose-invert">
                {message.content}
              </ReactMarkdown>
            </div>

            {/* Copy button */}
            {!isUser && (
              <button
                onClick={handleCopy}
                className="flex-shrink-0 p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700
                         transition-colors text-gray-500 dark:text-gray-400"
                title="Copy message"
              >
                {copied ? (
                  <span className="text-green-600 dark:text-green-400">✓</span>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Sources */}
        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 ml-11">
            <button
              onClick={() => setShowSources(!showSources)}
              className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200
                       flex items-center space-x-1 transition-colors group"
            >
              <span className="text-base">📖</span>
              <span className="font-medium group-hover:underline">
                {showSources ? 'Hide' : 'View'} Sources ({message.sources.length})
              </span>
            </button>

            {showSources && (
              <div className="mt-3 space-y-2 animate-fade-in">
                {message.sources.map((source, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700
                             rounded-lg p-3 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        Source {idx + 1}
                      </p>
                      {source.metadata?.similarity && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {(source.metadata.similarity * 100).toFixed(1)}% match
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                      {source.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Avatar */}
      <div className={`flex-shrink-0 ${isUser ? 'order-1 mr-3' : 'order-2 ml-3'}`}>
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${
            isUser
              ? 'bg-gradient-to-br from-blue-600 to-purple-600'
              : 'bg-gradient-to-br from-green-400 to-blue-500'
          }`}
        >
          <span className="text-base">{isUser ? '👤' : '🤖'}</span>
        </div>
      </div>
    </div>
  )
}
