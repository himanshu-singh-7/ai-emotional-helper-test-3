import React from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  MousePointerClick,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { navigateBrowserSession } from '@/services/api.ts'
import { useAppStore } from '@/store/useAppStore.ts'
import { cn } from '@/lib/utils'

const QUICK_SITES = ['ferasetu.com', 'hackclub.com', 'en.wikipedia.org']

export function browserToMarkdown(artifact) {
  const lines = [`# ${artifact?.title || 'Live Browser Session'}`, '']
  if (artifact?.currentUrl) lines.push(`URL: ${artifact.currentUrl}`, '')
  if (artifact?.summary) lines.push('## Summary', '', artifact.summary, '')
  if (Array.isArray(artifact?.steps) && artifact.steps.length > 0) {
    lines.push('## Agent Steps', '')
    artifact.steps.forEach((st, i) => {
      lines.push(`${i + 1}. **${st.action}** — ${st.target}${st.detail ? `: ${st.detail}` : ''}`)
    })
    lines.push('')
  }
  return lines.join('\n')
}

export function browserToHtml(artifact) {
  const esc = (s = '') =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>${esc(artifact?.title || 'Browser Capture')}</title>
<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 20px;line-height:1.6;color:#141c2b;background:#faf8f3;}
.url{font-family:monospace;font-size:13px;color:#2563eb;word-break:break-all;} .card{background:#fff;border:1px solid #e5e0d4;border-radius:12px;padding:20px;margin-top:16px;}</style>
</head>
<body>
<h1>${esc(artifact?.title || 'Browser Session')}</h1>
${artifact?.currentUrl ? `<p class="url">${esc(artifact.currentUrl)}</p>` : ''}
<div class="card">${esc(artifact?.summary || '')}</div>
</body></html>`
}

export function BrowserCanvasView({ artifact, onAskOcita }) {
  const activeSessionId = useAppStore((s) => s.activeId)
  const updateArtifact = useAppStore((s) => s.updateArtifact)

  const [addressInput, setAddressInput] = React.useState(artifact?.currentUrl || '')
  const [goalInput, setGoalInput] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [viewMode, setViewMode] = React.useState('viewport') // 'viewport' | 'steps'

  React.useEffect(() => {
    setAddressInput(artifact?.currentUrl || '')
  }, [artifact?.id, artifact?.currentUrl])

  const runNavigate = async (targetUrl, nextGoal = '') => {
    const cleanUrl = String(targetUrl || '').trim()
    if (!cleanUrl && !nextGoal.trim()) return
    setLoading(true)
    try {
      const updated = await navigateBrowserSession({ url: cleanUrl, goal: nextGoal })
      if (updated && activeSessionId && artifact?.id) {
        updateArtifact(activeSessionId, artifact.id, {
          ...updated,
          id: artifact.id,
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const steps = Array.isArray(artifact?.steps) ? artifact.steps : []
  const elements = Array.isArray(artifact?.elements) ? artifact.elements : []
  const pages = Array.isArray(artifact?.pages) ? artifact.pages : []
  const images = Array.isArray(artifact?.images) ? artifact.images : []
  const hasUrl = Boolean(artifact?.currentUrl)

  return (
    <div className="flex h-full flex-col bg-[hsl(var(--surface-2))]/35">
      {/* Browser Address & Navigation Toolbar */}
      <div className="space-y-2 border-b border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-3.5 py-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            runNavigate(addressInput, goalInput)
          }}
          className="flex items-center gap-2"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-2.5 py-1.5 focus-within:border-[hsl(var(--accent))]/50">
            {loading || artifact?.status === 'navigating' || artifact?.status === 'routing' ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[hsl(var(--accent))]" />
            ) : hasUrl ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            ) : (
              <Globe className="h-3.5 w-3.5 shrink-0 text-soft" />
            )}
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Enter domain or URL (e.g. ferasetu.com)..."
              aria-label="Browser URL"
              className="min-w-0 flex-1 bg-transparent font-mono text-[0.75rem] text-ink outline-none placeholder:text-muted-ink"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[hsl(var(--accent))] px-3 text-[0.75rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <span>Go</span>
            <ArrowRight className="h-3 w-3" />
          </button>

          {hasUrl && (
            <>
              <button
                type="button"
                onClick={() => runNavigate(artifact.currentUrl, goalInput)}
                title="Reload page"
                aria-label="Reload page"
                className="icon-btn h-8 w-8"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              </button>
              <a
                href={artifact.currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in external tab"
                aria-label="Open in external tab"
                className="icon-btn inline-flex h-8 w-8 items-center justify-center"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </>
          )}
        </form>

        {/* Goal command input + tab toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/70 px-2.5 py-1">
            <Sparkles className="h-3 w-3 shrink-0 text-[hsl(var(--accent))]" />
            <input
              type="text"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  runNavigate(addressInput, goalInput)
                }
              }}
              placeholder="Agent action goal (e.g. Check pricing or features — routed via Gemini Decision 1/2)"
              aria-label="Agent action goal"
              className="min-w-0 flex-1 bg-transparent text-[0.72rem] text-ink outline-none placeholder:text-muted-ink"
            />
          </div>

          <div className="flex shrink-0 items-center rounded-md border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-0.5 text-[0.72rem]">
            <button
              type="button"
              onClick={() => setViewMode('viewport')}
              className={cn(
                'rounded px-2 py-0.5 transition-colors',
                viewMode === 'viewport' ? 'bg-[hsl(var(--card))] font-medium text-ink shadow-soft' : 'text-soft'
              )}
            >
              Page View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('steps')}
              className={cn(
                'rounded px-2 py-0.5 transition-colors',
                viewMode === 'steps' ? 'bg-[hsl(var(--card))] font-medium text-ink shadow-soft' : 'text-soft'
              )}
            >
              Trace ({steps.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Browser Viewport / Action Trace */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
        {viewMode === 'steps' ? (
          <div className="space-y-2.5">
            {steps.map((st, idx) => (
              <div
                key={st.id || idx}
                className="flex items-start gap-3 rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] p-3"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--accent))]/14 font-mono text-[0.68rem] font-semibold text-[hsl(var(--accent))]">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.78rem] font-semibold text-ink">{st.action}</span>
                    <span className="truncate font-mono text-[0.72rem] text-soft">{st.target}</span>
                    {st.router && (
                      <span className="rounded border border-[hsl(var(--accent))]/25 bg-[hsl(var(--accent))]/10 px-1.5 py-0.5 font-mono text-[0.65rem] text-[hsl(var(--accent))]">
                        {st.router}
                      </span>
                    )}
                  </div>
                  {st.detail && <p className="mt-1 text-[0.75rem] text-soft">{st.detail}</p>}
                </div>
                {st.status === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                {st.status === 'running' && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[hsl(var(--accent))]" />}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Compact live step strip */}
            {steps.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {steps.map((st, i) => (
                  <span
                    key={st.id || i}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] px-2.5 py-1 text-[0.7rem] text-soft"
                  >
                    <span className="font-mono font-semibold text-[hsl(var(--accent))]">{i + 1}</span>
                    <span className="font-medium text-ink">{st.action}</span>
                    {st.router && <span className="font-mono text-[0.64rem] text-muted-ink">· {st.router}</span>}
                  </span>
                ))}
              </div>
            )}

            {/* Empty / Ready starter bar */}
            {!hasUrl && (
              <div className="rounded-2xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] p-5">
                <p className="text-[0.9375rem] font-medium text-ink">
                  Ocita Live Browser Ready
                </p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-soft">
                  {artifact?.summary}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {QUICK_SITES.map((site) => (
                    <button
                      key={site}
                      type="button"
                      onClick={() => runNavigate(`https://${site}`, `Open ${site} and inspect its key features`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-3 py-1.5 font-mono text-[0.75rem] text-ink transition-colors hover:border-[hsl(var(--accent))]/50"
                    >
                      <Globe className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                      <span>{site}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Rendered Screenshot when Cloudflare Browser Rendering is enabled */}
            {artifact?.screenshotDataUrl && (
              <div className="overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] shadow-soft">
                <img
                  src={artifact.screenshotDataUrl}
                  alt={`Screenshot of ${artifact.currentUrl}`}
                  className="w-full object-cover"
                />
              </div>
            )}

            {/* Page Content Frame */}
            {hasUrl && (
              <div className="rounded-2xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] p-5 shadow-soft">
                <div className="flex items-start gap-3">
                  {artifact.faviconUrl && (
                    <img
                      src={`/api/media?url=${encodeURIComponent(artifact.faviconUrl)}`}
                      alt=""
                      className="mt-0.5 h-7 w-7 shrink-0 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-white object-contain p-0.5"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-[1.2rem] font-medium leading-snug text-ink">
                      {artifact.title}
                    </h3>
                    <p className="mt-0.5 truncate font-mono text-[0.72rem] text-[hsl(var(--accent))]">
                      {artifact.currentUrl}
                    </p>
                  </div>
                </div>

                {images.length > 0 && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {images.slice(0, 2).map((im, i) => (
                      <div
                        key={im.url || i}
                        className="overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))]"
                      >
                        <img
                          src={`/api/media?url=${encodeURIComponent(im.url)}`}
                          alt={im.title || artifact.title}
                          className="h-36 w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.parentElement.style.display = 'none'
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 border-t border-[hsl(var(--ink))]/[0.08] pt-3.5">
                  <p className="text-[0.84rem] leading-relaxed text-ink/90 whitespace-pre-line">
                    {artifact.summary}
                  </p>
                </div>

                {pages.length > 1 && (
                  <div className="mt-3 space-y-2 border-t border-[hsl(var(--ink))]/[0.08] pt-3">
                    <p className="text-[0.72rem] font-medium text-soft">Visited tabs ({pages.length})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {pages.map((p, idx) => (
                        <button
                          key={`${p.url}-${idx}`}
                          type="button"
                          onClick={() => runNavigate(p.url)}
                          className="rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2.5 py-1 text-[0.72rem] text-ink hover:border-[hsl(var(--accent))]/40"
                        >
                          {p.title || p.url}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Clickable DOM Links & Buttons extracted from page */}
            {elements.length > 0 && (
              <div className="rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] p-4">
                <div className="mb-2.5 flex items-center gap-1.5 text-[0.75rem] font-medium text-soft">
                  <MousePointerClick className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                  <span>Clickable page links & controls ({elements.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {elements.slice(0, 10).map((el, i) => (
                    <button
                      key={`${el.label}-${i}`}
                      type="button"
                      disabled={loading}
                      onClick={() => runNavigate(el.url || artifact.currentUrl, `Click ${el.label}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2.5 py-1.5 text-[0.74rem] text-ink transition-colors hover:border-[hsl(var(--accent))]/50 hover:bg-[hsl(var(--accent))]/[0.06] disabled:opacity-50"
                    >
                      <span className="font-mono text-[0.65rem] text-muted-ink">[{i + 1}]</span>
                      <span className="max-w-[180px] truncate">{el.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Ask Ocita footer */}
      {hasUrl && (
        <div className="flex items-center justify-between gap-2 border-t border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-4 py-2">
          <span className="truncate text-[0.72rem] text-soft">
            Ask Ocita to explain, turn into slides, or code a video from this site
          </span>
          <button
            type="button"
            onClick={() =>
              onAskOcita?.(
                `Using the page ${artifact.currentUrl}, make a presentation or explainer about what it does.`
              )
            }
            className="shrink-0 rounded-md border border-[hsl(var(--ink))]/[0.12] px-2.5 py-1 text-[0.72rem] font-medium text-ink hover:border-[hsl(var(--accent))]/45"
          >
            Summarize in chat
          </button>
        </div>
      )}
    </div>
  )
}
