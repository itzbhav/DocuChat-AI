// Clipboard utilities

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    // Modern clipboard API
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }

    // Fallback for older browsers
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.style.position = 'fixed'
    textArea.style.left = '-999999px'
    textArea.style.top = '-999999px'
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    const successful = document.execCommand('copy')
    document.body.removeChild(textArea)

    return successful
  } catch (error) {
    console.error('Failed to copy to clipboard:', error)
    return false
  }
}

export const formatMessageForClipboard = (
  content: string,
  sources?: Array<{ content: string; metadata: any }>
): string => {
  let text = content

  if (sources && sources.length > 0) {
    text += '\n\nSources:\n'
    sources.forEach((source, idx) => {
      text += `${idx + 1}. ${source.content}\n`
    })
  }

  return text
}
