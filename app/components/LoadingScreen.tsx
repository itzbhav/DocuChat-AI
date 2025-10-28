'use client'

import { useEffect, useState } from 'react'

export default function LoadingScreen() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          return 100
        }
        return prev + 10
      })
    }, 100)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 flex items-center justify-center z-50">
      <div className="text-center space-y-6">
        {/* Animated Logo */}
        <div className="relative">
          <div className="absolute inset-0 blur-3xl opacity-50">
            <div className="w-32 h-32 bg-white rounded-full mx-auto animate-pulse"></div>
          </div>

          <div className="relative bg-white rounded-2xl p-6 shadow-2xl mx-auto w-32 h-32 flex items-center justify-center animate-bounce">
            <svg
              className="w-16 h-16 text-purple-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
        </div>

        {/* App Name */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">
            DocuChat AI
          </h1>
          <p className="text-white/80 text-sm">
            Intelligent Document Analysis
          </p>
        </div>

        {/* Progress Bar */}
        <div className="w-64 mx-auto">
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-white/60 text-xs mt-2">
            Loading... {progress}%
          </p>
        </div>
      </div>
    </div>
  )
}
