'use client'

interface FileInfo {
  name: string
  size: number
  type: string
}

interface FileManagerProps {
  files: FileInfo[]
  onClear: () => void
}

export default function FileManager({ files, onClear }: FileManagerProps) {
  if (files.length === 0) return null

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
          📎 Uploaded Files ({files.length})
        </h3>
        <button
          onClick={onClear}
          className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
        >
          Clear All
        </button>
      </div>
      <div className="space-y-2">
        {files.map((file, idx) => (
          <div
            key={idx}
            className="bg-gray-50 dark:bg-gray-700 rounded-md p-2 flex items-center justify-between"
          >
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <span className="text-lg">
                {file.type.includes('pdf') ? '📄' : '📝'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
