'use client'

interface Document {
  session_id: string
  filename: string
  chunks_count: number
  upload_date: string
  file_size?: number
}

interface DocumentsPanelProps {
  documents: Document[]
  currentSessionId: string | null
  onSelectDocument: (sessionId: string, filename: string) => void
  onDeleteDocument: (sessionId: string) => void
  onClose: () => void
}

export default function DocumentsPanel({
  documents,
  currentSessionId,
  onSelectDocument,
  onDeleteDocument,
  onClose
}: DocumentsPanelProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg w-full max-w-3xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-800 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">My Documents</h2>
            <p className="text-gray-400 text-sm mt-1">{documents.length} document(s) uploaded</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Documents List */}
        <div className="flex-1 overflow-y-auto p-6">
          {documents.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-gray-400 text-lg">No documents uploaded yet</p>
              <p className="text-gray-500 text-sm mt-2">Upload a document to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => {
                const isActive = doc.session_id === currentSessionId
                return (
                  <div
                    key={doc.session_id}
                    className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-600/10 border-blue-600/50'
                        : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
                    }`}
                    onClick={() => onSelectDocument(doc.session_id, doc.filename)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1 min-w-0">
                        <svg className="w-6 h-6 text-blue-400 mt-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-white font-semibold text-base truncate">
                            {doc.filename}
                            {isActive && (
                              <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-1 rounded">Active</span>
                            )}
                          </h3>
                          <div className="flex items-center space-x-4 mt-2 text-sm text-gray-400">
                            <span>{doc.chunks_count} chunks</span>
                            <span>{formatFileSize(doc.file_size)}</span>
                            <span>{formatDate(doc.upload_date)}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          if (window.confirm(`Delete "${doc.filename}"?`)) {
                            onDeleteDocument(doc.session_id)
                          }
                        }}
                        className="p-2 hover:bg-red-600/20 rounded text-gray-400 hover:text-red-400 transition-colors ml-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
