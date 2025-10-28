'use client'

import { useRef } from 'react'

interface SidebarProps {
  onNewChat: () => void
  onUpload: (files: File[]) => void
  uploading: boolean
  onViewDocuments: () => void
  onViewHistory: () => void
}

export default function Sidebar({ onNewChat, onUpload, uploading, onViewDocuments, onViewHistory }: SidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUploadClick = () => {
    console.log('🔵 Upload button clicked')
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('🔵 File input changed:', e.target.files)
    const files = Array.from(e.target.files || [])
    console.log('🔵 Files array:', files)
    if (files.length > 0) {
      console.log('🔵 Calling onUpload with', files.length, 'file(s)')
      onUpload(files)
    } else {
      console.log('🔴 No files selected')
    }
  }

  return (
    <div className="w-64 bg-[#1a1a1a] border-r border-gray-800 flex flex-col h-screen">
      {/* Logo */}
      <div className="p-6 border-b border-gray-800">
        <h1 className="text-2xl font-bold text-white">DocuChat</h1>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        <button
          onClick={handleUploadClick}
          disabled={uploading}
          className="w-full flex items-center space-x-3 px-4 py-3.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span className="text-base font-medium">{uploading ? 'Uploading...' : 'Upload'}</span>
        </button>

        <button
          onClick={onViewDocuments}
          className="w-full flex items-center space-x-3 px-4 py-3.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="text-base font-medium">Documents</span>
        </button>

        <button
          onClick={onViewHistory}
          className="w-full flex items-center space-x-3 px-4 py-3.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-base font-medium">History</span>
        </button>

        <button className="w-full flex items-center space-x-3 px-4 py-3.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-base font-medium">Settings</span>
        </button>
      </nav>

      {/* New Chat Button */}
      <div className="p-4 border-t border-gray-800">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center space-x-2 px-4 py-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors font-semibold"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="text-base">New chat</span>
        </button>
      </div>
    </div>
  )
}
