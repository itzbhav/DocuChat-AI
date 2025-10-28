'use client'

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center space-x-4 ${className}`}>
      <div className="relative group">
        {/* Animated gradient glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl blur-xl opacity-60 group-hover:opacity-80 transition-opacity animate-glow"></div>

        {/* Logo icon */}
        <div className="relative bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl p-3 shadow-2xl transform group-hover:scale-110 transition-transform">
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
      </div>

      <div className="flex flex-col">
        <h1 className="text-2xl md:text-3xl font-black gradient-text tracking-tight">
          DocuChat AI
        </h1>
        <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 font-semibold tracking-wide">
          RAG-Powered Intelligence
        </p>
      </div>
    </div>
  )
}
