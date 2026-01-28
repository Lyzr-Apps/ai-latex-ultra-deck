'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Save,
  Download,
  Settings,
  Plus,
  File,
  Folder,
  Search,
  Send,
  Copy,
  X,
  ZoomIn,
  ZoomOut,
  Loader2,
  FileText,
  MessageSquare,
  ArrowDown,
  Code
} from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'
import type { NormalizedAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'

// Agent ID from PRD
const AGENT_ID = "697a7203e9dfd004f50c990b"

// TypeScript interfaces from actual_test_response
interface LatexAgentResult {
  response: string
  latex_code: string
  explanation: string
  package_requirements: string
  error_fix: null | string
}

interface LatexAgentResponse {
  status: 'success' | 'error'
  result: LatexAgentResult
  metadata: {
    agent_name: string
    timestamp: string
  }
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  latex_code?: string
  explanation?: string
  package_requirements?: string
  timestamp: Date
}

interface FileNode {
  id: string
  name: string
  type: 'file' | 'folder'
  content?: string
  children?: FileNode[]
}

// Default LaTeX template
const DEFAULT_TEMPLATE = `\\documentclass{article}
\\usepackage{amsmath}
\\usepackage{graphicx}

\\title{My Document}
\\author{Author Name}
\\date{\\today}

\\begin{document}

\\maketitle

\\section{Introduction}
Welcome to your LaTeX document! Start typing your content here.

\\subsection{Example Equation}
Here's an example equation:
\\begin{equation}
E = mc^2
\\end{equation}

\\section{Conclusion}
Your conclusion goes here.

\\end{document}`

// Code Editor Component
function CodeEditor({ value, onChange, onCursorChange }: {
  value: string
  onChange: (val: string) => void
  onCursorChange: (pos: { line: number; column: number }) => void
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value)
  }

  const handleClick = () => {
    if (textareaRef.current) {
      const pos = textareaRef.current.selectionStart
      const textBeforeCursor = value.substring(0, pos)
      const lines = textBeforeCursor.split('\n')
      onCursorChange({ line: lines.length, column: lines[lines.length - 1].length + 1 })
    }
  }

  const handleKeyUp = () => {
    if (textareaRef.current) {
      const pos = textareaRef.current.selectionStart
      const textBeforeCursor = value.substring(0, pos)
      const lines = textBeforeCursor.split('\n')
      onCursorChange({ line: lines.length, column: lines[lines.length - 1].length + 1 })
    }
  }

  return (
    <Textarea
      ref={textareaRef}
      value={value}
      onChange={handleChange}
      onClick={handleClick}
      onKeyUp={handleKeyUp}
      className="h-full w-full font-mono text-sm bg-[#1e1e1e] text-gray-100 border-0 resize-none focus-visible:ring-0 focus-visible:ring-offset-0"
      placeholder="Type your LaTeX code here..."
      spellCheck={false}
    />
  )
}

// PDF Preview Component
function PDFPreview({ latexCode }: { latexCode: string }) {
  const [zoom, setZoom] = useState(100)

  return (
    <div className="h-full flex flex-col bg-[#2d2d2d]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#252525] border-b border-gray-700">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-gray-400" />
          <span className="text-sm text-gray-300">Preview</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-gray-300 hover:text-white hover:bg-gray-700"
            onClick={() => setZoom(Math.max(50, zoom - 10))}
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-xs text-gray-400 min-w-[3rem] text-center">{zoom}%</span>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-gray-300 hover:text-white hover:bg-gray-700"
            onClick={() => setZoom(Math.min(200, zoom + 10))}
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Separator orientation="vertical" className="h-4 bg-gray-700" />
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-gray-300 hover:text-white hover:bg-gray-700"
          >
            <Download className="w-4 h-4 mr-1" />
            PDF
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-8 flex items-center justify-center">
        <div className="bg-white shadow-2xl" style={{ transform: `scale(${zoom / 100})` }}>
          <div className="w-[210mm] min-h-[297mm] p-16 text-gray-900">
            <div className="prose prose-sm max-w-none">
              <p className="text-xs text-gray-500 mb-8">
                PDF Preview - Click &quot;Compile&quot; to generate output
              </p>
              {latexCode.includes('\\title{') && (
                <h1 className="text-2xl font-bold mb-2">
                  {latexCode.match(/\\title\{([^}]+)\}/)?.[1] || 'Document Title'}
                </h1>
              )}
              {latexCode.includes('\\author{') && (
                <p className="text-sm text-gray-600 mb-1">
                  {latexCode.match(/\\author\{([^}]+)\}/)?.[1] || 'Author'}
                </p>
              )}
              {latexCode.includes('\\section{') && (
                <div className="mt-8 space-y-4">
                  {latexCode.match(/\\section\{([^}]+)\}/g)?.map((section, i) => (
                    <div key={i}>
                      <h2 className="text-lg font-semibold">
                        {section.replace(/\\section\{|\}/g, '')}
                      </h2>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Chat Message Component
function ChatMessageBubble({ message, onInsert, onCopy }: {
  message: ChatMessage
  onInsert?: (code: string) => void
  onCopy?: (code: string) => void
}) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex gap-3 mb-4', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[85%] space-y-2', isUser && 'order-2')}>
        <div
          className={cn(
            'rounded-lg px-4 py-2',
            isUser
              ? 'bg-teal-600 text-white'
              : 'bg-[#2d2d2d] text-gray-200'
          )}
        >
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>

        {message.latex_code && !isUser && (
          <div className="bg-[#1e1e1e] rounded-lg border border-gray-700 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 bg-[#252525] border-b border-gray-700">
              <div className="flex items-center gap-2">
                <Code className="w-3 h-3 text-teal-400" />
                <span className="text-xs text-gray-400">LaTeX Code</span>
              </div>
              <div className="flex gap-1">
                {onCopy && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 text-xs text-gray-400 hover:text-white hover:bg-gray-700"
                    onClick={() => onCopy(message.latex_code!)}
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    Copy
                  </Button>
                )}
                {onInsert && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 text-xs text-teal-400 hover:text-teal-300 hover:bg-gray-700"
                    onClick={() => onInsert(message.latex_code!)}
                  >
                    <ArrowDown className="w-3 h-3 mr-1" />
                    Insert
                  </Button>
                )}
              </div>
            </div>
            <pre className="p-3 text-xs text-gray-300 font-mono overflow-x-auto">
              {message.latex_code}
            </pre>
          </div>
        )}

        {message.explanation && !isUser && (
          <div className="bg-[#2d2d2d] rounded px-3 py-2 border-l-2 border-teal-500">
            <p className="text-xs text-gray-400">{message.explanation}</p>
          </div>
        )}

        {message.package_requirements && !isUser && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs bg-[#2d2d2d] text-teal-400 border-teal-600">
              Requires: {message.package_requirements}
            </Badge>
          </div>
        )}
      </div>
    </div>
  )
}

// File Tree Component
function FileTree({ files }: { files: FileNode[] }) {
  return (
    <div className="space-y-1">
      {files.map((file) => (
        <div key={file.id} className="group">
          <div className="flex items-center gap-2 px-2 py-1.5 hover:bg-gray-700 rounded cursor-pointer">
            {file.type === 'folder' ? (
              <Folder className="w-4 h-4 text-gray-400" />
            ) : (
              <File className="w-4 h-4 text-gray-400" />
            )}
            <span className="text-sm text-gray-300">{file.name}</span>
          </div>
          {file.children && file.children.length > 0 && (
            <div className="ml-4">
              <FileTree files={file.children} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Main App Component
export default function Home() {
  const [latexCode, setLatexCode] = useState(DEFAULT_TEMPLATE)
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 })
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [compiling, setCompiling] = useState(false)
  const [wordCount, setWordCount] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [files] = useState<FileNode[]>([
    {
      id: '1',
      name: 'main.tex',
      type: 'file',
      content: DEFAULT_TEMPLATE
    },
    {
      id: '2',
      name: 'references.bib',
      type: 'file',
      content: ''
    }
  ])

  useEffect(() => {
    const words = latexCode.trim().split(/\s+/).length
    setWordCount(words)
  }, [latexCode])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const result = await callAIAgent(inputValue.trim(), AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const agentData = result.response.result as LatexAgentResult

        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: agentData.response,
          latex_code: agentData.latex_code || undefined,
          explanation: agentData.explanation || undefined,
          package_requirements: agentData.package_requirements || undefined,
          timestamp: new Date()
        }

        setMessages(prev => [...prev, assistantMessage])
      } else {
        const errorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: result.error || 'Sorry, I encountered an error processing your request.',
          timestamp: new Date()
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Network error. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleInsertCode = (code: string) => {
    if (textareaRef.current) {
      const start = textareaRef.current.selectionStart
      const end = textareaRef.current.selectionEnd
      const newCode = latexCode.substring(0, start) + '\n' + code + '\n' + latexCode.substring(end)
      setLatexCode(newCode)
    } else {
      setLatexCode(prev => prev + '\n' + code + '\n')
    }
  }

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code).catch(() => {
      const textArea = document.createElement('textarea')
      textArea.value = code
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
    })
  }

  const handleQuickAction = async (action: string) => {
    let prompt = ''
    switch (action) {
      case 'equation':
        prompt = 'Generate a sample mathematical equation'
        break
      case 'table':
        prompt = 'Create a simple table with 3 columns and 3 rows'
        break
      case 'fix':
        prompt = 'Help me fix any LaTeX errors in my code'
        break
      case 'matrix':
        prompt = 'Generate a 3x3 matrix'
        break
      default:
        return
    }

    setInputValue(prompt)
  }

  const handleCompile = () => {
    setCompiling(true)
    setTimeout(() => {
      setCompiling(false)
    }, 1500)
  }

  return (
    <div className="h-screen flex flex-col bg-[#1e1e1e] text-gray-100">
      {/* Top Toolbar */}
      <div className="h-12 bg-[#252525] border-b border-gray-800 flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <h1 className="text-sm font-semibold text-gray-200">LaTeX Editor</h1>
          <Separator orientation="vertical" className="h-4 bg-gray-700" />
          <span className="text-xs text-gray-400">main.tex</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="h-8 text-gray-300 hover:text-white hover:bg-gray-700"
          >
            <Save className="w-4 h-4 mr-1" />
            Save
          </Button>
          <Button
            size="sm"
            className="h-8 bg-teal-600 hover:bg-teal-700 text-white"
            onClick={handleCompile}
            disabled={compiling}
          >
            {compiling ? (
              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
            ) : (
              <Play className="w-4 h-4 mr-1" />
            )}
            Compile
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 text-gray-300 hover:text-white hover:bg-gray-700"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - File Management */}
        {leftSidebarOpen && (
          <div className="w-64 bg-[#252525] border-r border-gray-800 flex flex-col">
            <div className="p-3 border-b border-gray-800">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-400 uppercase">Files</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-gray-400 hover:text-white hover:bg-gray-700">
                    <Plus className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-gray-400 hover:text-white hover:bg-gray-700">
                    <Folder className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
                <Input
                  placeholder="Search files..."
                  className="h-7 pl-7 text-xs bg-[#1e1e1e] border-gray-700 text-gray-300"
                />
              </div>
            </div>
            <ScrollArea className="flex-1 p-2">
              <FileTree files={files} />
            </ScrollArea>
          </div>
        )}

        {/* Toggle Left Sidebar Button */}
        <Button
          size="sm"
          variant="ghost"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-16 w-4 p-0 rounded-l-none bg-[#252525] hover:bg-gray-700 border-r border-gray-800"
          onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
        >
          {leftSidebarOpen ? (
            <ChevronLeft className="w-3 h-3 text-gray-400" />
          ) : (
            <ChevronRight className="w-3 h-3 text-gray-400" />
          )}
        </Button>

        {/* Center - Editor and Preview */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Code Editor */}
          <div className="flex-1 border-b border-gray-800">
            <div className="h-full overflow-auto">
              <CodeEditor
                value={latexCode}
                onChange={setLatexCode}
                onCursorChange={setCursorPos}
              />
            </div>
          </div>

          {/* PDF Preview */}
          <div className="flex-1">
            <PDFPreview latexCode={latexCode} />
          </div>
        </div>

        {/* Toggle Right Panel Button */}
        <Button
          size="sm"
          variant="ghost"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-16 w-4 p-0 rounded-r-none bg-[#252525] hover:bg-gray-700 border-l border-gray-800"
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
        >
          {rightPanelOpen ? (
            <ChevronRight className="w-3 h-3 text-gray-400" />
          ) : (
            <ChevronLeft className="w-3 h-3 text-gray-400" />
          )}
        </Button>

        {/* Right Panel - AI Assistant */}
        {rightPanelOpen && (
          <div className="w-96 bg-[#252525] border-l border-gray-800 flex flex-col">
            <div className="p-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-teal-400" />
                <span className="text-sm font-semibold text-gray-200">AI Assistant</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="p-3 border-b border-gray-800">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs bg-[#1e1e1e] border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white"
                  onClick={() => handleQuickAction('equation')}
                >
                  Generate Equation
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs bg-[#1e1e1e] border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white"
                  onClick={() => handleQuickAction('table')}
                >
                  Create Table
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs bg-[#1e1e1e] border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white"
                  onClick={() => handleQuickAction('matrix')}
                >
                  Matrix
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs bg-[#1e1e1e] border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white"
                  onClick={() => handleQuickAction('fix')}
                >
                  Fix Selection
                </Button>
              </div>
            </div>

            {/* Chat Messages */}
            <ScrollArea className="flex-1 p-4">
              {messages.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">Ask the AI assistant for help with LaTeX</p>
                  <p className="text-xs text-gray-600 mt-2">Try: &quot;Generate a matrix&quot;</p>
                </div>
              ) : (
                messages.map((message) => (
                  <ChatMessageBubble
                    key={message.id}
                    message={message}
                    onInsert={handleInsertCode}
                    onCopy={handleCopyCode}
                  />
                ))
              )}
              <div ref={messagesEndRef} />
            </ScrollArea>

            {/* Input Area */}
            <div className="p-3 border-t border-gray-800">
              <div className="flex gap-2">
                <Textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSendMessage()
                    }
                  }}
                  placeholder="Ask for LaTeX help..."
                  className="flex-1 min-h-[60px] max-h-[120px] text-sm bg-[#1e1e1e] border-gray-700 text-gray-300 resize-none"
                />
                <Button
                  size="sm"
                  className="bg-teal-600 hover:bg-teal-700 text-white px-3"
                  onClick={handleSendMessage}
                  disabled={loading || !inputValue.trim()}
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Status Bar */}
      <div className="h-6 bg-[#252525] border-t border-gray-800 flex items-center justify-between px-4 text-xs text-gray-400">
        <div className="flex items-center gap-4">
          <span>Ln {cursorPos.line}, Col {cursorPos.column}</span>
          <Separator orientation="vertical" className="h-3 bg-gray-700" />
          <span>{wordCount} words</span>
        </div>
        <div className="flex items-center gap-4">
          {compiling ? (
            <span className="text-teal-400">Compiling...</span>
          ) : (
            <span className="text-green-400">Ready</span>
          )}
        </div>
      </div>
    </div>
  )
}
