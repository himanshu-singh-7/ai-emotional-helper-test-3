import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'framer-motion'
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
import { EASE_DRAWER, EASE_OUT, POPOVER_MOTION, SPRING_SNAPPY } from '@/lib/motion.ts'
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
          className="h-9 w-full rounded-md border border-[hsl(var(--accent))]/50 bg-[hsl(var(--surface-2))] px-2.5 text-[0.8125rem] text-ink outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={onSelect}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'relative flex w-full flex-col rounded-md py-2 pl-3 pr-8 text-left transition-colors duration-150',
            active
              ? 'bg-[hsl(var(--ink))]/[0.07] text-ink shadow-inset'
              : 'text-soft hover:bg-[hsl(var(--ink))]/[0.04] hover:text-ink'
          )}
        >
          {active && (
            <motion.span
              layoutId="sidebar-active-indicator"
              transition={SPRING_SNAPPY}
              className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-[hsl(var(--accent))]"
            />
          )}
          <span className="block w-full truncate text-[0.8125rem] font-medium leading-snug">
            {session.title}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[0.72rem] tabular-nums text-soft/85">
            <span>
              {session.messages.length === 0
                ? 'Empty'
                : session.messages.length === 1
                  ? '1 msg'
                  : `${session.messages.length} msgs`}
            </span>
            <span aria-hidden="true">•</span>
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
            'icon-btn absolute right-1 top-1.5 h-7 w-7 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100',
            (menuOpen || active) && 'opacity-100'
          )}
        >
          <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
        </button>
      )}

      <AnimatePresence>
        {menuOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-30 cursor-default"
              aria-label="Close chat menu"
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              {...POPOVER_MOTION}
              style={{ transformOrigin: 'top right' }}
              className="absolute right-1 top-9 z-40 w-40 overflow-hidden rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--popover))] p-1 shadow-lift"
            >
              <button
                type="button"
                onClick={() => {
                  setValue(session.title)
                  setEditing(true)
                  setMenuOpen(false)
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
              >
                <Pencil className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Rename</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadSession(session)
                  setMenuOpen(false)
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Export</span>
              </button>
              <div className="my-1 h-px bg-[hsl(var(--ink))]/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  setConfirming(true)
                  setMenuOpen(false)
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[0.8125rem] text-[hsl(var(--danger))] transition-colors duration-150 hover:bg-[hsl(var(--danger))]/10"
              >
                <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Delete</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="my-1.5 rounded-lg border border-[hsl(var(--danger))]/25 bg-[hsl(var(--danger))]/[0.06] p-3"
          >
            <p className="text-[0.75rem] leading-snug text-soft">
              Delete “{session.title}”? This cannot be undone.
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => deleteSession(session.id)}
                className="press-scale h-7 rounded-md bg-[hsl(var(--danger))] px-2.5 text-[0.75rem] font-medium text-white"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-7 rounded-md px-2.5 text-[0.75rem] text-soft hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
              >
                Keep
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SidebarBody({ onClose, onGoLanding }) {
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
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        {onGoLanding ? (
          <button
            type="button"
            onClick={() => {
              onClose?.()
              onGoLanding()
            }}
            aria-label="Back to Ocita overview"
            className="rounded-md text-left transition-opacity duration-150 hover:opacity-85"
          >
            <Brand />
          </button>
        ) : (
          <Brand />
        )}
        {onClose && (
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close menu">
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="space-y-2 px-3">
        <button
          type="button"
          onClick={() => {
            createSession()
            onClose?.()
          }}
          className="press-scale flex h-9 w-full items-center justify-between rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-3 text-[0.8125rem] font-medium text-ink shadow-sm transition-colors duration-150 hover:border-[hsl(var(--ink))]/22 hover:bg-[hsl(var(--surface-2))]"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.75} />
            <span>New chat</span>
          </span>
          <span className="font-mono text-[0.6875rem] text-muted-ink">N</span>
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-ink"
            strokeWidth={1.5}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search chats"
            className="h-9 w-full rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] pl-8 pr-3 text-[0.8125rem] text-ink placeholder:text-muted-ink outline-none transition-colors duration-150 focus:border-[hsl(var(--accent))]/50"
          />
        </div>
      </div>

      <div className="overlay-scroll mt-3 flex-1 overflow-y-auto px-3 pb-4">
        {Object.keys(groups).length === 0 ? (
          <div className="px-3 py-10 text-center">
            <PresenceMark size={28} className="mx-auto text-muted-ink" />
            <p className="mt-3 text-[0.8125rem] text-soft">
              {query ? 'No matching chats' : 'No saved chats yet'}
            </p>
          </div>
        ) : (
          ['Today', 'Yesterday', 'This week', 'Earlier'].map((bucket) =>
            groups[bucket]?.length ? (
              <div key={bucket} className="mt-5 first:mt-2">
                <p className="mb-1.5 px-2.5 text-[0.75rem] font-medium text-muted-ink">
                  {bucket}
                </p>
                <div className="space-y-0.5">
                  {groups[bucket].map((session) => (
                    <SessionRow
                      key={session.id}
                      session={session}
                      active={session.id === activeId}
                      onSelect={() => {
                        selectSession(session.id)
                        onClose?.()
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : null
          )
        )}
      </div>

      <div className="mt-auto space-y-1.5 border-t border-[hsl(var(--ink))]/[0.08] p-3 pb-4">
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="flex items-start gap-2.5 rounded-lg border border-[hsl(var(--lamp))]/40 bg-[hsl(var(--lamp))]/[0.08] px-3 py-2.5 transition-colors duration-150 hover:bg-[hsl(var(--lamp))]/[0.14]"
        >
          <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--lamp))]" strokeWidth={1.5} />
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-medium leading-snug text-ink">
              Need help right now
            </span>
            <span className="mt-0.5 block text-[0.75rem] leading-snug text-soft">
              Free helplines, any country
            </span>
          </span>
        </a>

        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[hsl(var(--accent))]/15 text-[0.75rem] font-medium text-[hsl(var(--accent))]">
                {user.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" strokeWidth={1.5} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.8125rem] font-medium leading-tight text-ink">
                  {user.name}
                </span>
                <span className="block truncate text-[0.75rem] text-muted-ink">{user.email}</span>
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
              className="icon-btn h-8 w-8"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAuthOpen(true)
              onClose?.()
            }}
            className="flex h-9 w-full items-center gap-2.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2.5 text-left text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:border-[hsl(var(--ink))]/20"
          >
            <LogIn className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.5} />
            <span className="truncate">Log in to sync memory</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setSettingsOpen(true)
            onClose?.()
          }}
          className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>Settings</span>
        </button>

        <p className="px-2.5 pb-0.5 pt-1.5 text-[0.72rem] leading-snug text-soft/85">
          AI companion, not therapy • {user ? 'Synced' : 'Local guest'}
        </p>
      </div>
    </div>
  )
}

export function Sidebar({ onGoLanding }) {
  return (
    <aside className="relative z-20 hidden h-full w-[272px] shrink-0 border-r border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))] pt-[env(safe-area-inset-top)] md:block">
      <SidebarBody onGoLanding={onGoLanding} />
    </aside>
  )
}

export function MobileSidebar({ onGoLanding }) {
  const open = useAppStore((s) => s.sidebarOpen)
  const setOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="fixed inset-0 z-50 bg-black/50 md:hidden"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.28, ease: EASE_DRAWER }}
                className="overlay-scroll fixed inset-y-0 left-0 z-50 w-[86vw] max-w-[304px] border-r border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--background))] shadow-lift outline-none md:hidden"
              >
                <Dialog.Title className="sr-only">Chat history</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Pick a past chat or start a new one.
                </Dialog.Description>
                <SidebarBody onClose={() => setOpen(false)} onGoLanding={onGoLanding} />
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

export { downloadSession }
