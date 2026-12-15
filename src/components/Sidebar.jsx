import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Plus,
  Search,
  SlidersHorizontal,
  MoreHorizontal,
  Trash2,
  Pencil,
  X,
  LifeBuoy,
  Download,
  LogIn,
  LogOut,
  User,
} from 'lucide-react'
import { useAppStore, sessionToMarkdown } from '@/store/useAppStore.ts'
import { Brand, PresenceMark } from '@/components/Brand.jsx'
import { cn } from '@/lib/utils'
import { dayBucket, relativeTime } from '@/lib/time.ts'

function downloadSession(session) {
  const markdown = sessionToMarkdown(session)
  const blob = new Blob([markdown], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `ocita-${session.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'chat'}.md`
  link.click()
  URL.revokeObjectURL(url)
}

function SessionRow({ session, active, onSelect }) {
  const renameSession = useAppStore((s) => s.renameSession)
  const deleteSession = useAppStore((s) => s.deleteSession)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [editing, setEditing] = React.useState(false)
  const [value, setValue] = React.useState(session.title)
  const [confirming, setConfirming] = React.useState(false)
  const inputRef = React.useRef(null)

  React.useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commit = () => {
    renameSession(session.id, value)
    setEditing(false)
  }

  return (
    <div className="group relative">
      {editing ? (
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setValue(session.title)
              setEditing(false)
            }
          }}
          maxLength={80}
          aria-label="Chat name"
          className="w-full rounded-lg border border-[hsl(var(--accent))]/40 bg-[hsl(var(--card))] px-3 py-2 text-sm text-ink outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={onSelect}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'relative w-full rounded-lg py-2.5 pl-3 pr-9 text-left transition-colors duration-200',
            active
              ? 'bg-[hsl(var(--ink))]/[0.055] text-ink'
              : 'text-soft hover:bg-[hsl(var(--ink))]/[0.035] hover:text-ink'
          )}
        >
          {active && (
            <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-[hsl(var(--accent))]" />
          )}
          <span className="block truncate text-[0.82rem] font-medium leading-tight">
            {session.title}
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[0.68rem] text-soft">
            <span>{session.messages.length} {session.messages.length === 1 ? 'note' : 'notes'}</span>
            <span aria-hidden="true">·</span>
            <span>{relativeTime(session.updatedAt)}</span>
          </span>
        </button>
      )}

      {!editing && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
          aria-label={`Options for ${session.title}`}
          className={cn(
            'icon-btn absolute right-1.5 top-2 h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100',
            (menuOpen || active) && 'opacity-100'
          )}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      )}

      {menuOpen && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-30 cursor-default"
            aria-label="Close chat menu"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute right-1 top-9 z-40 w-40 overflow-hidden rounded-xl border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))] p-1 shadow-lift">
            <button
              type="button"
              onClick={() => {
                setValue(session.title)
                setEditing(true)
                setMenuOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-soft hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
            >
              <Pencil className="h-3.5 w-3.5" /> Rename
            </button>
            <button
              type="button"
              onClick={() => {
                downloadSession(session)
                setMenuOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-soft hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <div className="my-1 h-px bg-[hsl(var(--ink))]/[0.08]" />
            <button
              type="button"
              onClick={() => {
                setConfirming(true)
                setMenuOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-[hsl(var(--danger))] hover:bg-[hsl(var(--danger))]/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        </>
      )}

      {confirming && (
        <div className="mb-1 mt-1 rounded-lg border border-[hsl(var(--danger))]/25 bg-[hsl(var(--danger))]/[0.06] p-2.5">
          <p className="text-xs text-soft">Delete “{session.title}”? This cannot be undone.</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => deleteSession(session.id)}
              className="rounded-md bg-[hsl(var(--danger))] px-2.5 py-1 text-xs font-medium text-white"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-md px-2.5 py-1 text-xs text-soft hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
            >
              Keep
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function SidebarBody({ onClose }) {
  const sessions = useAppStore((s) => s.sessions)
  const activeId = useAppStore((s) => s.activeId)
  const user = useAppStore((s) => s.user)
  const createSession = useAppStore((s) => s.createSession)
  const selectSession = useAppStore((s) => s.selectSession)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setAuthOpen = useAppStore((s) => s.setAuthOpen)
  const logout = useAppStore((s) => s.logout)
  const [query, setQuery] = React.useState('')

  const visible = sessions.filter(
    (s) => s.messages.length > 0 || s.id === activeId
  )
  const filtered = query
    ? visible.filter(
        (s) =>
          s.title.toLowerCase().includes(query.toLowerCase()) ||
          s.messages.some((m) => m.content.toLowerCase().includes(query.toLowerCase()))
      )
    : visible

  const groups = filtered.reduce((acc, session) => {
    const bucket = dayBucket(session.updatedAt)
    if (!acc[bucket]) acc[bucket] = []
    acc[bucket].push(session)
    return acc
  }, {})

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <Brand />
        {onClose && (
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={() => createSession()}
          className="spring-hover group flex w-full items-center justify-between rounded-xl bg-[hsl(var(--accent))] px-3.5 py-2.5 text-left text-[hsl(var(--accent-foreground))] shadow-soft transition-all hover:brightness-105"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Plus className="h-4 w-4" strokeWidth={2} /> New chat
          </span>
          <span className="font-mono text-[0.65rem] opacity-60">start fresh</span>
        </button>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-soft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your chats"
            aria-label="Search chats"
            className="w-full rounded-lg border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/50 py-2 pr-3 text-[0.8rem] text-ink placeholder:text-soft/70 outline-none transition-colors focus:border-[hsl(var(--accent))]/45 focus:bg-[hsl(var(--card))]/80"
            style={{ paddingLeft: '2.15rem' }}
          />
        </div>
      </div>

      <div className="overlay-scroll mt-4 flex-1 overflow-y-auto px-3 pb-4">
        {Object.keys(groups).length === 0 ? (
          <div className="px-3 py-8 text-center">
            <PresenceMark size={34} className="mx-auto text-[hsl(var(--accent))]/60" />
            <p className="mt-3 text-sm text-soft">
              {query ? 'No chat matches that.' : 'Your first chat starts here.'}
            </p>
          </div>
        ) : (
          ['Today', 'Yesterday', 'This week', 'Earlier'].map((bucket) =>
            groups[bucket]?.length ? (
              <div key={bucket} className="mb-4">
                <p className="mb-1.5 px-2 text-[0.7rem] font-medium text-soft/80">{bucket}</p>
                <div className="space-y-0.5">
                  {groups[bucket].map((session) => (
                    <SessionRow
                      key={session.id}
                      session={session}
                      active={session.id === activeId}
                      onSelect={() => selectSession(session.id)}
                    />
                  ))}
                </div>
              </div>
            ) : null
          )
        )}
      </div>

      <div className="mt-auto border-t border-[hsl(var(--ink))]/[0.08] px-3 py-3">
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--lamp))]/25 bg-[hsl(var(--lamp))]/[0.07] px-3 py-2.5 transition-colors hover:bg-[hsl(var(--lamp))]/[0.12]"
        >
          <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--lamp))]" />
          <span className="min-w-0">
            <span className="block text-[0.78rem] font-medium text-ink">Need help right now?</span>
            <span className="block text-[0.7rem] leading-snug text-soft">
              Free helplines, any country
            </span>
          </span>
        </a>
        {user ? (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]/40 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--accent))]/15 text-xs font-semibold text-[hsl(var(--accent))]">
                {user.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.78rem] font-medium text-ink">
                  {user.name}
                </span>
                <span className="block truncate text-[0.66rem] text-soft">{user.email}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                logout()
                onClose?.()
              }}
              title="Log out"
              aria-label="Log out"
              className="icon-btn h-7 w-7"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAuthOpen(true)
              onClose?.()
            }}
            className="mt-2 flex w-full items-center gap-2.5 rounded-xl border border-[hsl(var(--accent))]/30 bg-[hsl(var(--accent))]/[0.08] px-3 py-2 text-left text-[0.78rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--accent))]/[0.15]"
          >
            <LogIn className="h-4 w-4 text-[hsl(var(--accent))]" />
            <span>Log in · remember across chats</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setSettingsOpen(true)
            onClose?.()
          }}
          className="mt-1.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[0.8rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
        >
          <SlidersHorizontal className="h-4 w-4" /> Settings
        </button>
        <p className="mt-2 px-3 text-[0.66rem] leading-relaxed text-soft/70">
          Ocita is an AI companion, not a therapist. {user ? 'Synced to your account.' : 'Guest mode on this device.'}
        </p>
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="relative z-20 hidden h-full w-[280px] shrink-0 border-r border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))]/55 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:block">
      <SidebarBody />
    </aside>
  )
}

export function MobileSidebar() {
  const open = useAppStore((s) => s.sidebarOpen)
  const setOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[hsl(var(--background))]/60 fade-in backdrop-blur-sm md:hidden" />
        <Dialog.Content className="overlay-scroll fixed inset-y-0 left-0 z-50 w-[86vw] max-w-[320px] border-r border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))] shadow-lift outline-none md:hidden">
          <Dialog.Title className="sr-only">Chat history</Dialog.Title>
          <Dialog.Description className="sr-only">
            Pick a past chat or start a new one.
          </Dialog.Description>
          <SidebarBody onClose={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { downloadSession }
