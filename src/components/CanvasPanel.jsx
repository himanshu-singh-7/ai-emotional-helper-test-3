import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Clapperboard,
  Copy,
  Download,
  Globe,
  ListChecks,
  Maximize2,
  Minimize2,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import {
  PresentationView,
  presentationToHtml,
  presentationToMarkdown,
} from '@/components/canvas/PresentationView.jsx'
import { QuizRunnerView, quizToMarkdown } from '@/components/canvas/QuizRunnerView.jsx'
import { VideoCanvasView } from '@/components/canvas/VideoCanvasView.jsx'
import { BrowserCanvasView, browserToHtml, browserToMarkdown } from '@/components/canvas/BrowserCanvasView.jsx'
import { videoToHtml, videoToMarkdown } from '@/lib/videoRuntime.js'
import { EASE_DRAWER } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function CanvasPanel() {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const canvasOpen = useAppStore((s) => s.canvasOpen)
  const activeCanvasId = useAppStore((s) => s.activeCanvasId)
  const canvasExpanded = useAppStore((s) => s.canvasExpanded)
  const openCanvas = useAppStore((s) => s.openCanvas)
  const closeCanvas = useAppStore((s) => s.closeCanvas)
  const toggleCanvasExpanded = useAppStore((s) => s.toggleCanvasExpanded)
  const setDraft = useAppStore((s) => s.setDraft)
  const { send, retry } = useChat()
  const [copied, setCopied] = React.useState(false)

  const artifacts = React.useMemo(
    () =>
      (session?.messages ?? [])
        .map((m) => m.artifact)
        .filter(Boolean),
    [session?.messages]
  )

  const activeArtifact =
    artifacts.find((a) => a.id === activeCanvasId) ?? artifacts[artifacts.length - 1] ?? null
  const activeArtifactMessageId = activeArtifact
    ? session?.messages?.find((m) => m.artifact?.id === activeArtifact.id)?.id
    : undefined

  const copyMarkdown = async () => {
    if (!activeArtifact) return
    const md =
      activeArtifact.type === 'presentation'
        ? presentationToMarkdown(activeArtifact)
        : activeArtifact.type === 'video'
          ? videoToMarkdown(activeArtifact)
          : activeArtifact.type === 'browser'
            ? browserToMarkdown(activeArtifact)
            : quizToMarkdown(activeArtifact)
    try {
      await navigator.clipboard.writeText(md)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore clipboard block */
    }
  }

  const downloadArtifact = () => {
    if (!activeArtifact) return
    const slug = (activeArtifact.title || activeArtifact.type)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)

    if (activeArtifact.type === 'presentation') {
      triggerDownload(
        `${slug || 'presentation'}.html`,
        presentationToHtml(activeArtifact),
        'text/html;charset=utf-8'
      )
    } else if (activeArtifact.type === 'video') {
      triggerDownload(
        `${slug || 'explainer-video'}.html`,
        videoToHtml(activeArtifact),
        'text/html;charset=utf-8'
      )
    } else if (activeArtifact.type === 'browser') {
      triggerDownload(
        `${slug || 'browser-capture'}.html`,
        browserToHtml(activeArtifact),
        'text/html;charset=utf-8'
      )
    } else {
      triggerDownload(
        `${slug || 'quiz'}.md`,
        quizToMarkdown(activeArtifact),
        'text/markdown;charset=utf-8'
      )
    }
  }

  return (
    <AnimatePresence>
      {canvasOpen && activeArtifact && (
        <motion.aside
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 32 }}
          transition={{ duration: 0.28, ease: EASE_DRAWER }}
          aria-label="Study and Presentation Canvas"
          className={cn(
            'fixed inset-0 z-40 flex h-full flex-col border-l border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] md:static md:z-20 md:shrink-0',
            canvasExpanded ? 'md:w-[68%] lg:w-[66%]' : 'md:w-[54%] lg:w-[54%] lg:max-w-[780px]'
          )}
        >
          {/* Canvas Top Bar (Claude / ChatGPT Canvas style) */}
          <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-4 pt-[env(safe-area-inset-top)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[hsl(var(--accent))]/25 bg-[hsl(var(--accent))]/10 px-2 text-[0.75rem] font-medium text-[hsl(var(--accent))]">
                {activeArtifact.type === 'presentation' ? (
                  <>
                    <Presentation className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>Slides</span>
                  </>
                ) : activeArtifact.type === 'video' ? (
                  <>
                    <Clapperboard className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>Video</span>
                  </>
                ) : activeArtifact.type === 'browser' ? (
                  <>
                    <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>Browser</span>
                  </>
                ) : (
                  <>
                    <ListChecks className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>Quiz</span>
                  </>
                )}
              </span>
              <h2 className="truncate text-[0.9375rem] font-medium text-ink">
                {activeArtifact.title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={copyMarkdown}
                title="Copy as Markdown"
                aria-label="Copy as Markdown"
                className="icon-btn h-8 w-8"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.7} />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
              </button>
              <button
                type="button"
                onClick={downloadArtifact}
                title={
                  activeArtifact.type === 'presentation'
                    ? 'Download HTML slides'
                    : activeArtifact.type === 'video'
                      ? 'Download standalone HTML player'
                      : 'Download quiz Markdown'
                }
                aria-label="Download HTML or Markdown artifact"
                className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[0.72rem] font-medium text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span className="hidden sm:inline">
                  {activeArtifact.type === 'quiz' ? '.md' : '.html'}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleCanvasExpanded}
                title={canvasExpanded ? 'Restore canvas width' : 'Expand canvas'}
                aria-label={canvasExpanded ? 'Restore canvas width' : 'Expand canvas'}
                className="icon-btn hidden h-8 w-8 md:inline-flex"
              >
                {canvasExpanded ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
              </button>
              <button
                type="button"
                onClick={closeCanvas}
                title="Close canvas"
                aria-label="Close canvas"
                className="icon-btn h-8 w-8"
              >
                <X className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>
          </div>

          {/* Multi-artifact switcher when conversation has >1 */}
          {artifacts.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[hsl(var(--ink))]/[0.07] px-4 py-2">
              {artifacts.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => openCanvas(art.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.75rem] transition-colors',
                    art.id === activeArtifact.id
                      ? 'bg-[hsl(var(--ink))]/[0.09] font-medium text-ink'
                      : 'text-soft hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink'
                  )}
                >
                  {art.type === 'presentation' ? (
                    <Presentation className="h-3 w-3" />
                  ) : art.type === 'video' ? (
                    <Clapperboard className="h-3 w-3" />
                  ) : art.type === 'browser' ? (
                    <Globe className="h-3 w-3" />
                  ) : (
                    <ListChecks className="h-3 w-3" />
                  )}
                  <span className="max-w-[140px] truncate">{art.title}</span>
                </button>
              ))}
            </div>
          )}

          {/* Partial checkpoint notice when API interrupted mid-generation */}
          {activeArtifact?.incomplete && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--lamp))]/25 bg-[hsl(var(--lamp))]/[0.08] px-4 py-2 text-[0.75rem]">
              <span className="text-ink">
                Saved partial progress before the connection dropped — resume without restarting.
              </span>
              {activeArtifactMessageId && (
                <button
                  type="button"
                  onClick={() => retry(activeArtifactMessageId)}
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-[hsl(var(--accent))]/40 bg-[hsl(var(--card))] px-2.5 text-[0.72rem] font-medium text-ink transition-colors hover:border-[hsl(var(--accent))]"
                >
                  <RotateCcw className="h-3 w-3 text-[hsl(var(--accent))]" strokeWidth={1.7} />
                  <span>Continue from checkpoint</span>
                </button>
              )}
            </div>
          )}

          {/* Body */}
          <div className="min-h-0 flex-1">
            {activeArtifact.type === 'presentation' ? (
              <PresentationView
                artifact={activeArtifact}
                onAskOcita={(prefix) => {
                  setDraft(prefix)
                  document.getElementById('ocita-composer')?.focus()
                }}
              />
            ) : activeArtifact.type === 'video' ? (
              <VideoCanvasView
                artifact={activeArtifact}
                onAskOcita={(prefix) => {
                  setDraft(prefix)
                  document.getElementById('ocita-composer')?.focus()
                }}
              />
            ) : activeArtifact.type === 'browser' ? (
              <BrowserCanvasView
                artifact={activeArtifact}
                onAskOcita={(prefix) => {
                  setDraft(prefix)
                  document.getElementById('ocita-composer')?.focus()
                }}
              />
            ) : (
              <QuizRunnerView
                artifact={activeArtifact}
                onSendResultsToOcita={(msg) => send(msg)}
              />
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

export default CanvasPanel
