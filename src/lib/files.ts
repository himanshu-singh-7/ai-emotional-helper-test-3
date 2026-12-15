export interface ChatAttachment {
  id: string
  name: string
  kind: 'image' | 'text'
  mimeType: string
  size: number
  dataUrl?: string
  text?: string
  pageCount?: number
}

export const MAX_ATTACHMENTS = 4
const MAX_IMAGE_DIM = 1280
const MAX_TEXT_CHARS = 18000
const MAX_PDF_PAGES = 25

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'csv',
  'tsv',
  'json',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'java',
  'c',
  'cpp',
  'h',
  'css',
  'html',
  'htm',
  'xml',
  'yaml',
  'yml',
  'sql',
  'log',
  'env',
])

export const ACCEPTED_FILE_TYPES =
  'image/png,image/jpeg,image/webp,image/gif,.pdf,.txt,.md,.csv,.tsv,.json,.js,.jsx,.ts,.tsx,.py,.html,.css,.sql,.yaml,.yml,.log'

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function makeAttachmentId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

function extensionOf(name: string): string {
  const parts = name.toLowerCase().split('.')
  return parts.length > 1 ? parts[parts.length - 1] : ''
}

async function compressImage(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error(`Could not load image "${file.name}".`))
      el.src = objectUrl
    })

    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width || 1, img.height || 1))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Image canvas unavailable.')
    ctx.drawImage(img, 0, 0, width, height)

    const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
    const dataUrl = canvas.toDataURL(outType, 0.84)
    if (outType === 'image/png' && dataUrl.length > 1_600_000) {
      return canvas.toDataURL('image/jpeg', 0.82)
    }
    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function extractPdfText(file: File): Promise<{ text: string; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).href

  const buffer = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: buffer }).promise
  const totalPages = doc.numPages
  const limit = Math.min(totalPages, MAX_PDF_PAGES)
  const chunks: string[] = []
  let totalChars = 0

  for (let pageNum = 1; pageNum <= limit; pageNum++) {
    const page = await doc.getPage(pageNum)
    const content = await page.getTextContent()
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (line) {
      const tagged = `[Page ${pageNum}]\n${line}`
      chunks.push(tagged)
      totalChars += tagged.length
      if (totalChars >= MAX_TEXT_CHARS) break
    }
  }

  const text = chunks.join('\n\n').slice(0, MAX_TEXT_CHARS).trim()
  if (!text) {
    throw new Error(
      `"${file.name}" has no selectable text (it might be a scanned PDF—try uploading screenshots of the pages instead).`
    )
  }
  return { text, pageCount: totalPages }
}

export async function processUploadedFile(file: File): Promise<ChatAttachment> {
  const ext = extensionOf(file.name)
  const mime = file.type || ''

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
    if (file.size > 15 * 1024 * 1024) {
      throw new Error(`"${file.name}" is over 15 MB.`)
    }
    const dataUrl = await compressImage(file)
    return {
      id: makeAttachmentId(),
      name: file.name,
      kind: 'image',
      mimeType: mime || 'image/jpeg',
      size: file.size,
      dataUrl,
    }
  }

  if (mime === 'application/pdf' || ext === 'pdf') {
    if (file.size > 20 * 1024 * 1024) {
      throw new Error(`"${file.name}" is over 20 MB.`)
    }
    const { text, pageCount } = await extractPdfText(file)
    return {
      id: makeAttachmentId(),
      name: file.name,
      kind: 'text',
      mimeType: 'application/pdf',
      size: file.size,
      text,
      pageCount,
    }
  }

  if (mime.startsWith('text/') || mime === 'application/json' || TEXT_EXTENSIONS.has(ext)) {
    if (file.size > 5 * 1024 * 1024) {
      throw new Error(`"${file.name}" is over 5 MB.`)
    }
    const raw = await file.text()
    const text = raw.trim().slice(0, MAX_TEXT_CHARS)
    if (!text) {
      throw new Error(`"${file.name}" is empty.`)
    }
    return {
      id: makeAttachmentId(),
      name: file.name,
      kind: 'text',
      mimeType: mime || 'text/plain',
      size: file.size,
      text,
    }
  }

  throw new Error(
    `Unsupported file "${file.name}". Try images (PNG/JPG/WebP), PDF, TXT, Markdown, CSV, JSON, or code files.`
  )
}
