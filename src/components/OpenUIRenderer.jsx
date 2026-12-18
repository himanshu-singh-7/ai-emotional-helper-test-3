import React from 'react'
import { Check, CheckSquare, Square, Sparkles, ArrowUpRight, Wind, Layers } from 'lucide-react'
import { cn } from '@/lib/utils'

function runAction(action, handlers) {
  if (!action || typeof action !== 'object' || !action.__openuiAction) return
  const name = String(action.__openuiAction)
  const args = Array.isArray(action.args) ? action.args : []
  if (name === 'ToAssistant' && typeof args[0] === 'string' && args[0].trim()) {
    handlers.onPrompt?.(args[0].trim())
  } else if (name === 'OpenCanvas') {
    const kind = String(args[0] || 'video').toLowerCase()
    const topic = String(args[1] || '').trim()
    const prefix =
      kind === 'slides' || kind === 'presentation'
        ? `Make a slide presentation on ${topic || 'this topic'}`
        : kind === 'quiz'
          ? `Make an interactive quiz on ${topic || 'this topic'}`
          : `Make a programmatic video explaining ${topic || 'this concept'}`
    handlers.onPrompt?.(prefix)
  } else if (name === 'OpenBreathing') {
    handlers.onBreathing?.()
  }
}

function InteractiveCheckList({ items = [] }) {
  const [checked, setChecked] = React.useState({})
  const safeItems = Array.isArray(items) ? items : []
  if (!safeItems.length) return null

  return (
    <div className="space-y-1.5">
      {safeItems.map((raw, idx) => {
        const label =
          typeof raw === 'string'
            ? raw
            : raw && typeof raw === 'object'
              ? String(raw.label || raw.text || raw.title || '')
              : ''
        if (!label) return null
        const isDone = Boolean(checked[idx])
        return (
          <button
            key={`${idx}-${label}`}
            type="button"
            onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
            aria-pressed={isDone}
            className={cn(
              'flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-[0.8125rem] transition-colors duration-150',
              isDone
                ? 'border-emerald-500/35 bg-emerald-500/[0.08] text-muted-ink line-through'
                : 'border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] text-ink hover:border-[hsl(var(--ink))]/20'
            )}
          >
            {isDone ? (
              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" strokeWidth={1.7} />
            ) : (
              <Square className="mt-0.5 h-4 w-4 shrink-0 text-muted-ink" strokeWidth={1.7} />
            )}
            <span className="leading-snug">{label}</span>
          </button>
        )
      })}
    </div>
  )
}

function renderNode(node, handlers, key = 'root') {
  if (!node || typeof node !== 'object' || !node.type) return null
  const { type, args = [] } = node

  switch (type) {
    case 'Card': {
      const children = Array.isArray(args[0]) ? args[0] : args
      return (
        <div
          key={key}
          className="space-y-3 rounded-xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))]/85 p-3.5 shadow-soft"
        >
          {children.map((child, idx) => renderNode(child, handlers, `${key}-c-${idx}`))}
        </div>
      )
    }

    case 'CardHeader': {
      const title = String(args[0] || '')
      const subtitle = args[1] ? String(args[1]) : ''
      return (
        <div key={key} className="border-b border-[hsl(var(--ink))]/[0.08] pb-2.5">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
            <h4 className="text-[0.875rem] font-semibold leading-snug text-ink">{title}</h4>
          </div>
          {subtitle && <p className="mt-0.5 text-[0.75rem] text-soft">{subtitle}</p>}
        </div>
      )
    }

    case 'Stack': {
      const children = Array.isArray(args[0]) ? args[0] : []
      const dir = String(args[1] || 'vertical')
      return (
        <div
          key={key}
          className={cn(
            dir === 'horizontal' ? 'flex flex-wrap items-center gap-2' : 'space-y-2.5'
          )}
        >
          {children.map((child, idx) => renderNode(child, handlers, `${key}-s-${idx}`))}
        </div>
      )
    }

    case 'Grid': {
      const children = Array.isArray(args[0]) ? args[0] : []
      const cols = Number(args[1]) === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
      return (
        <div key={key} className={cn('grid gap-2.5', cols)}>
          {children.map((child, idx) => renderNode(child, handlers, `${key}-g-${idx}`))}
        </div>
      )
    }

    case 'TextContent': {
      const text = String(args[0] || '')
      const tone = String(args[1] || 'body')
      return (
        <p
          key={key}
          className={cn(
            'leading-relaxed',
            tone === 'lead'
              ? 'text-[0.9rem] font-medium text-ink'
              : tone === 'muted'
                ? 'text-[0.75rem] text-soft'
                : 'text-[0.8125rem] text-ink/90'
          )}
        >
          {text}
        </p>
      )
    }

    case 'Badge': {
      const label = String(args[0] || '')
      const variant = String(args[1] || 'neutral')
      return (
        <span
          key={key}
          className={cn(
            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.72rem] font-medium',
            variant === 'accent'
              ? 'border-[hsl(var(--accent))]/35 bg-[hsl(var(--accent))]/12 text-[hsl(var(--accent))]'
              : variant === 'warm'
                ? 'border-[hsl(var(--lamp))]/35 bg-[hsl(var(--lamp))]/12 text-[hsl(var(--lamp))]'
                : 'border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] text-soft'
          )}
        >
          {label}
        </span>
      )
    }

    case 'Callout': {
      const title = String(args[0] || '')
      const body = String(args[1] || '')
      const variant = String(args[2] || 'info')
      return (
        <div
          key={key}
          className={cn(
            'rounded-lg border px-3 py-2.5',
            variant === 'warm'
              ? 'border-[hsl(var(--lamp))]/35 bg-[hsl(var(--lamp))]/[0.08]'
              : variant === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/[0.08]'
                : 'border-[hsl(var(--accent))]/30 bg-[hsl(var(--accent))]/[0.07]'
          )}
        >
          {title && <p className="text-[0.8125rem] font-medium text-ink">{title}</p>}
          {body && <p className="mt-0.5 text-[0.78rem] leading-relaxed text-soft">{body}</p>}
        </div>
      )
    }

    case 'MetricsRow': {
      const items = Array.isArray(args[0]) ? args[0] : []
      return (
        <div key={key} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => renderNode(item, handlers, `${key}-m-${idx}`))}
        </div>
      )
    }

    case 'Metric': {
      const value = String(args[0] ?? '')
      const label = String(args[1] || '')
      const note = args[2] ? String(args[2]) : ''
      return (
        <div
          key={key}
          className="rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-3 py-2.5"
        >
          <p className="font-mono text-[1rem] font-semibold tabular-nums text-[hsl(var(--accent))]">
            {value}
          </p>
          {label && <p className="mt-0.5 text-[0.75rem] font-medium text-ink">{label}</p>}
          {note && <p className="mt-0.5 text-[0.7rem] text-muted-ink">{note}</p>}
        </div>
      )
    }

    case 'Table': {
      const headers = Array.isArray(args[0]) ? args[0] : []
      const rows = Array.isArray(args[1]) ? args[1] : []
      return (
        <div
          key={key}
          className="overflow-x-auto rounded-lg border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))]"
        >
          <table className="w-full border-collapse text-left text-[0.78rem]">
            {headers.length > 0 && (
              <thead>
                <tr className="border-b border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/70">
                  {headers.map((h, i) => (
                    <th key={i} className="px-3 py-2 font-medium text-ink">
                      {String(h ?? '')}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-[hsl(var(--ink))]/[0.06]">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {(Array.isArray(r) ? r : [r]).map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-soft">
                      {String(cell ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }

    case 'Steps': {
      const items = Array.isArray(args[0]) ? args[0] : []
      return (
        <div key={key} className="space-y-2">
          {items.map((item, idx) => {
            const label =
              typeof item === 'string'
                ? item
                : item && typeof item === 'object'
                  ? String(item.label || item.title || '')
                  : ''
            const detail =
              item && typeof item === 'object' && item.detail ? String(item.detail) : ''
            if (!label) return null
            return (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-3 py-2"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--accent))]/14 font-mono text-[0.7rem] font-semibold text-[hsl(var(--accent))]">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.8125rem] font-medium text-ink">{label}</p>
                  {detail && <p className="mt-0.5 text-[0.75rem] text-soft">{detail}</p>}
                </div>
              </div>
            )
          })}
        </div>
      )
    }

    case 'CheckList': {
      return <InteractiveCheckList key={key} items={args[0]} />
    }

    case 'Buttons': {
      const btns = Array.isArray(args[0]) ? args[0] : []
      return (
        <div key={key} className="flex flex-wrap gap-2 pt-0.5">
          {btns.map((b, idx) => renderNode(b, handlers, `${key}-b-${idx}`))}
        </div>
      )
    }

    case 'Button': {
      const label = String(args[0] || 'Continue')
      const action = args[1]
      const variant = String(args[2] || 'secondary')
      const isBreath = action?.__openuiAction === 'OpenBreathing'
      return (
        <button
          key={key}
          type="button"
          onClick={() => runAction(action, handlers)}
          className={cn(
            'press-scale inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[0.78rem] font-medium transition-colors duration-150',
            variant === 'primary'
              ? 'border-transparent bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-inset hover:opacity-90'
              : 'border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] text-ink hover:border-[hsl(var(--ink))]/25 hover:bg-[hsl(var(--surface-2))]'
          )}
        >
          {isBreath ? (
            <Wind className="h-3.5 w-3.5 text-[hsl(var(--accent))]" strokeWidth={1.6} />
          ) : (
            <Sparkles className="h-3.5 w-3.5 opacity-80" strokeWidth={1.6} />
          )}
          <span>{label}</span>
          <ArrowUpRight className="h-3 w-3 opacity-65" strokeWidth={1.6} />
        </button>
      )
    }

    case 'Divider': {
      return <div key={key} className="h-px bg-[hsl(var(--ink))]/[0.08]" />
    }

    default:
      return null
  }
}

export function OpenUIRenderer({ ast, onPrompt, onBreathing }) {
  if (!ast || !ast.root) return null
  const rendered = renderNode(ast.root, { onPrompt, onBreathing }, 'openui-root')
  if (!rendered) return null
  return (
    <div className="mt-3" aria-label="Interactive study component">
      {rendered}
    </div>
  )
}

export default OpenUIRenderer
