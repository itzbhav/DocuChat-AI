'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'

interface FileUploadProps {
  onUpload: (files: File[]) => void
  loading: boolean
}

export default function FileUpload({ onUpload, loading }: FileUploadProps) {
  const [rejectedFiles, setRejectedFiles] = useState<string[]>([])

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
    setRejectedFiles([])

    // Handle rejected files
    if (fileRejections.length > 0) {
      const rejected = fileRejections.map(({ file, errors }) => {
        const errorMsg = errors.map((e: any) => e.message).join(', ')
        return `${file.name}: ${errorMsg}`
      })
      setRejectedFiles(rejected)
      setTimeout(() => setRejectedFiles([]), 5000)
    }

    // Upload accepted files
    if (acceptedFiles.length > 0) {
      onUpload(acceptedFiles)
    }
  }, [onUpload])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt']
    },
    disabled: loading,
    maxSize: 10 * 1024 * 1024, // 10MB max file size
    multiple: true
  })

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200
          ${isDragActive && !isDragReject ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 scale-105' : ''}
          ${isDragReject ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : ''}
          ${!isDragActive && !loading ? 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-gray-50 dark:hover:bg-gray-700/30' : ''}
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        <div className="space-y-3">
          {loading ? (
            <>
              <div className="text-4xl animate-pulse">⏳</div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Processing files...</p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Please wait</p>
              </div>
            </>
          ) : isDragReject ? (
            <>
              <div className="text-4xl">❌</div>
              <div>
                <p className="text-sm text-red-600 dark:text-red-400 font-medium">Invalid file type</p>
                <p className="text-xs text-red-500 dark:text-red-500 mt-1">Only PDF and TXT files are supported</p>
              </div>
            </>
          ) : isDragActive ? (
            <>
              <div className="text-4xl animate-bounce">📥</div>
              <div>
                <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Drop files here!</p>
                <p className="text-xs text-blue-500 dark:text-blue-500 mt-1">Release to upload</p>
              </div>
            </>
          ) : (
            <>
              <div className="text-4xl">📁</div>
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">Drag & drop files here</p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">or click to browse</p>
              </div>
              <div className="flex items-center justify-center space-x-4 pt-2">
                <div className="flex items-center space-x-1">
                  <span className="text-xs text-gray-600 dark:text-gray-400">📄 PDF</span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-xs text-gray-600 dark:text-gray-400">📝 TXT</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500">Max 10MB per file</p>
            </>
          )}
        </div>
      </div>

      {/* Error messages for rejected files */}
      {rejectedFiles.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 animate-fade-in">
          <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1">Upload Failed:</p>
          <ul className="text-xs text-red-600 dark:text-red-400 space-y-1">
            {rejectedFiles.map((error, idx) => (
              <li key={idx} className="truncate">• {error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
