// Export utilities for chat history

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{ content: string; metadata: any }>
}

export const exportChatAsMarkdown = (messages: Message[]): string => {
  const timestamp = new Date().toLocaleString()
  let markdown = `# DocuChat AI - Chat Export\n\n**Exported:** ${timestamp}\n\n---\n\n`

  messages.forEach((message, idx) => {
    const role = message.role === 'user' ? '👤 **User**' : '🤖 **AI Assistant**'
    markdown += `### ${role}\n\n${message.content}\n\n`

    if (message.sources && message.sources.length > 0) {
      markdown += `**Sources:**\n\n`
      message.sources.forEach((source, sourceIdx) => {
        markdown += `${sourceIdx + 1}. ${source.content}\n\n`
      })
    }

    if (idx < messages.length - 1) {
      markdown += `---\n\n`
    }
  })

  return markdown
}

export const exportChatAsJSON = (messages: Message[]): string => {
  return JSON.stringify({
    exportDate: new Date().toISOString(),
    version: '1.0',
    messages: messages.map(msg => ({
      role: msg.role,
      content: msg.content,
      sources: msg.sources || []
    }))
  }, null, 2)
}

export const downloadFile = (content: string, filename: string, mimeType: string): void => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export const exportChatMarkdown = (messages: Message[]): void => {
  const markdown = exportChatAsMarkdown(messages)
  const timestamp = new Date().toISOString().split('T')[0]
  downloadFile(markdown, `docuchat-export-${timestamp}.md`, 'text/markdown')
}

export const exportChatJSON = (messages: Message[]): void => {
  const json = exportChatAsJSON(messages)
  const timestamp = new Date().toISOString().split('T')[0]
  downloadFile(json, `docuchat-export-${timestamp}.json`, 'application/json')
}

export const exportChatText = (messages: Message[]): void => {
  const timestamp = new Date().toLocaleString()
  let text = `DocuChat AI - Chat Export\nExported: ${timestamp}\n\n${'='.repeat(60)}\n\n`

  messages.forEach((message, idx) => {
    const role = message.role === 'user' ? 'USER' : 'AI ASSISTANT'
    text += `[${role}]\n${message.content}\n\n`

    if (message.sources && message.sources.length > 0) {
      text += `Sources:\n`
      message.sources.forEach((source, sourceIdx) => {
        text += `  ${sourceIdx + 1}. ${source.content}\n`
      })
      text += '\n'
    }

    if (idx < messages.length - 1) {
      text += `${'-'.repeat(60)}\n\n`
    }
  })

  const date = new Date().toISOString().split('T')[0]
  downloadFile(text, `docuchat-export-${date}.txt`, 'text/plain')
}
