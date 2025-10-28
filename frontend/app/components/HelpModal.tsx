'use client'

import { useEffect } from 'react'

interface HelpModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function HelpModal({ isOpen, onClose }: HelpModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative glass rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="text-3xl">💡</div>
            <h2 className="text-2xl font-bold gradient-text">Help & Shortcuts</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6">
          {/* Keyboard Shortcuts */}
          <section>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">⌨️</span>
              Keyboard Shortcuts
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-sm text-gray-700 dark:text-gray-300">Send message</span>
                <kbd className="px-3 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-sm text-sm font-mono">
                  Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-sm text-gray-700 dark:text-gray-300">New line in message</span>
                <kbd className="px-3 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-sm text-sm font-mono">
                  Shift + Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-sm text-gray-700 dark:text-gray-300">Close this dialog</span>
                <kbd className="px-3 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-sm text-sm font-mono">
                  Esc
                </kbd>
              </div>
            </div>
          </section>

          {/* Features */}
          <section>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">✨</span>
              Features
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="font-semibold text-blue-900 dark:text-blue-300 text-sm mb-1">📤 Multi-File Upload</p>
                <p className="text-xs text-blue-700 dark:text-blue-400">Upload multiple PDF or TXT files at once</p>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                <p className="font-semibold text-purple-900 dark:text-purple-300 text-sm mb-1">🤖 AI-Powered Answers</p>
                <p className="text-xs text-purple-700 dark:text-purple-400">Get accurate responses using RAG technology</p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <p className="font-semibold text-green-900 dark:text-green-300 text-sm mb-1">📖 Source Citations</p>
                <p className="text-xs text-green-700 dark:text-green-400">View exact sources with similarity scores</p>
              </div>
              <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                <p className="font-semibold text-orange-900 dark:text-orange-300 text-sm mb-1">💾 Auto-Save Sessions</p>
                <p className="text-xs text-orange-700 dark:text-orange-400">Your chats are saved automatically</p>
              </div>
            </div>
          </section>

          {/* Tips */}
          <section>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">🎯</span>
              Pro Tips
            </h3>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <li className="flex items-start">
                <span className="mr-2 mt-0.5 text-green-500">✓</span>
                <span>Ask specific, focused questions for better results</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2 mt-0.5 text-green-500">✓</span>
                <span>Upload documents up to 10MB each</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2 mt-0.5 text-green-500">✓</span>
                <span>Check source citations to verify answers</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2 mt-0.5 text-green-500">✓</span>
                <span>Use dark mode for comfortable reading</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2 mt-0.5 text-green-500">✓</span>
                <span>Export your conversations as Markdown or JSON</span>
              </li>
            </ul>
          </section>

          {/* About */}
          <section className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Powered by <span className="font-semibold text-blue-600 dark:text-blue-400">Groq</span> and <span className="font-semibold text-purple-600 dark:text-purple-400">Sentence Transformers</span>
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500">
                100% Free • Open Source • Privacy Focused
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
