'use client'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="glass border-t border-gray-200 dark:border-gray-700 mt-8">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* About */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              About DocuChat AI
            </h3>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              An intelligent document analysis platform powered by RAG (Retrieval-Augmented Generation)
              technology. Ask questions and get accurate answers from your documents instantly.
            </p>
          </div>

          {/* Technology */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              Powered By
            </h3>
            <ul className="space-y-2 text-xs text-gray-600 dark:text-gray-400">
              <li className="flex items-center">
                <span className="mr-2">⚡</span>
                <span>Groq - Ultra-fast LLM inference</span>
              </li>
              <li className="flex items-center">
                <span className="mr-2">🧠</span>
                <span>Sentence Transformers - Embeddings</span>
              </li>
              <li className="flex items-center">
                <span className="mr-2">⚛️</span>
                <span>Next.js & React - Frontend</span>
              </li>
              <li className="flex items-center">
                <span className="mr-2">🐍</span>
                <span>FastAPI - Backend API</span>
              </li>
            </ul>
          </div>

          {/* Features */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              Key Features
            </h3>
            <ul className="space-y-2 text-xs text-gray-600 dark:text-gray-400">
              <li className="flex items-center">
                <span className="mr-2 text-green-500">✓</span>
                <span>100% Free & Open Source</span>
              </li>
              <li className="flex items-center">
                <span className="mr-2 text-green-500">✓</span>
                <span>Semantic Search with RAG</span>
              </li>
              <li className="flex items-center">
                <span className="mr-2 text-green-500">✓</span>
                <span>Source Citations</span>
              </li>
              <li className="flex items-center">
                <span className="mr-2 text-green-500">✓</span>
                <span>Multi-File Support</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-2 md:space-y-0">
            <p className="text-xs text-gray-500 dark:text-gray-500">
              © {currentYear} DocuChat AI. Built with ❤️ for the community.
            </p>
            <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-500">
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Privacy
              </a>
              <span>•</span>
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Terms
              </a>
              <span>•</span>
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
