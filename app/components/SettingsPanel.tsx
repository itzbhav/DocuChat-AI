'use client'

interface SettingsPanelProps {
  darkMode: boolean
  onToggleDarkMode: () => void
  onClearChat: () => void
  onExportChat: () => void
  hasMessages: boolean
}

export default function SettingsPanel({
  darkMode,
  onToggleDarkMode,
  onClearChat,
  onExportChat,
  hasMessages
}: SettingsPanelProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md space-y-3">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
        ⚙️ Settings
      </h3>

      {/* Dark Mode Toggle */}
      <button
        onClick={onToggleDarkMode}
        className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
      >
        <span className="text-xs font-medium text-gray-700 dark:text-gray-200">
          {darkMode ? '🌙' : '☀️'} {darkMode ? 'Dark' : 'Light'} Mode
        </span>
        <div className={`w-10 h-5 rounded-full transition-colors ${darkMode ? 'bg-blue-600' : 'bg-gray-300'} relative`}>
          <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-transform ${darkMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
        </div>
      </button>

      {/* Clear Chat */}
      <button
        onClick={onClearChat}
        disabled={!hasMessages}
        className="w-full px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 rounded-md bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        🗑️ Clear Chat History
      </button>

      {/* Export Chat */}
      <button
        onClick={onExportChat}
        disabled={!hasMessages}
        className="w-full px-3 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 rounded-md bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        📥 Export Chat
      </button>

      {/* Keyboard Shortcuts */}
      <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">⌨️ Shortcuts</p>
        <div className="space-y-1 text-xs text-gray-500 dark:text-gray-500">
          <div className="flex justify-between">
            <span>Send message</span>
            <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">Enter</kbd>
          </div>
          <div className="flex justify-between">
            <span>New line</span>
            <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">Shift+Enter</kbd>
          </div>
        </div>
      </div>
    </div>
  )
}
