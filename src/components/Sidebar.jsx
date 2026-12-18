import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Clapperboard,
  Download,
  LifeBuoy,
  ListChecks,
  LogIn,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Presentation,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  X,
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

function getLatestArtifactType(session) {
  for (let i = session.messages.length - 1; i >= 0; i--) {
    const art = session.messages[i]?.artifact
    if (art?.type) return art.type
  }
  return null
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

  const artType = getLatestArtifactType(session)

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
            'relative flex w-full flex-col rounded-lg py-2 pl-3 pr-8 text-left transition-colors duration-150',
            active
              ? 'bg-[hsl(var(--ink))]/[0.07] text-ink shadow-inset'
              : 'text-soft hover:bg-[hsl(var(--ink))]/[0.04] hover:text-ink'
          )}
        >
          {active && (
            <motion.span
              layoutId="sidebar-active-indicator"
              transition={SPRING_SNAPPY}
              className="absolute bottom-2 left-0 top-2 w-[2px] rounded-full bg-[hsl(var(--accent))]"
            />
          )}
          <span className="flex w-full items-center gap-1.5">
            {artType === 'video' ? (
              <Clapperboard className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
            ) : artType === 'presentation' ? (
              <Presentation className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
            ) : artType === 'quiz' ? (
              <ListChecks className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
            ) : null}
            <span className="block flex-1 truncate text-[0.8125rem] font-medium leading-snug">
              {session.title}
            </span>
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[0.7rem] tabular-nums text-muted-ink">
            <span>
              {session.messages.length === 0
                ? 'Empty'
                : session.messages.length === 1
                  ? '1 msg'
                  : `${session.messages.length} msgs`}
            </span>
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

function SidebarBody({ onClose, onGoLanding, onCollapse }) {
  const sessions = useAppStore((s) => s.sessions)
  const activeId = useAppStore((s) => s.activeId)
  const user = useAppStore((s) => s.user)
  const createSession = useAppStore((s) => s.createSession)
  const selectSession = useAppStore((s) => s.selectSession)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setAuthOpen = useAppStore((s) => s.setAuthOpen)
  const logout = useAppStore((s) => s.logout)
  const [query, setQuery] = React.useState('')
  const [filterMode, setFilterMode] = React.useState('all') // 'all' | 'studio'

  const visible = sessions.filter((s) => s.messages.length > 0 || s.id === activeId)
  const filtered = visible.filter((s) => {
    if (filterMode === 'studio' && !getLatestArtifactType(s)) return false
    if (!query) return true
    const q = query.toLowerCase()
    return (
      s.title.toLowerCase().includes(q) ||
      s.messages.some((m) => m.content.toLowerCase().includes(q))
    )
  })

  const groups = filtered.reduce((acc, session) => {
    const bucket = dayBucket(session.updatedAt)
    if (!acc[bucket]) acc[bucket] = []
    acc[bucket].push(session)
    return acc
  }, {})

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-3.5 pb-3 pt-4">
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
        <div className="flex items-center gap-1">
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="icon-btn h-8 w-8"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
          {onClose && (
            <button type="button" onClick={onClose} className="icon-btn" aria-label="Close menu">
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2 px-3">
        <button
          type="button"
          onClick={() => {
            createSession()
            onClose?.()
          }}
          className="press-scale flex h-9 w-full items-center justify-between rounded-lg border border-[hsl(var(--ink))]/[0.11] bg-[hsl(var(--card))] px-3 text-[0.8125rem] font-medium text-ink shadow-sm transition-colors duration-150 hover:border-[hsl(var(--ink))]/22 hover:bg-[hsl(var(--surface-2))]"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.75} />
            <span>New session</span>
          </span>
          <span className="font-mono text-[0.6875rem] text-muted-ink">N</span>
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-ink"
            strokeWidth={1.6}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search chats"
            className="h-8 w-full rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] pl-8 pr-3 text-[0.8rem] text-ink placeholder:text-muted-ink outline-none transition-colors duration-150 focus:border-[hsl(var(--accent))]/50"
          />
        </div>

        {/* Manus / Kimi Workspace Filter Tabs */}
        <div className="flex gap-1 rounded-md border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/75 p-0.5">
          {[
            { id: 'all', label: 'All threads' },
            { id: 'studio', label: 'Canvas artifacts' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={cn(
                'flex-1 rounded py-1 text-[0.72rem] font-medium transition-colors',
                filterMode === tab.id
                  ? 'bg-[hsl(var(--card))] text-ink shadow-sm'
                  : 'text-soft hover:text-ink'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overlay-scroll mt-2.5 flex-1 overflow-y-auto px-3 pb-4">
        {Object.keys(groups).length === 0 ? (
          <div className="px-3 py-10 text-center">
            <PresenceMark size={26} className="mx-auto text-muted-ink" />
            <p className="mt-2.5 text-[0.8rem] text-soft">
              {query
                ? 'No matching threads'
                : filterMode === 'studio'
                  ? 'No Canvas videos, slides, or quizzes yet'
                  : 'No saved threads yet'}
            </p>
          </div>
        ) : (
          ['Today', 'Yesterday', 'This week', 'Earlier'].map((bucket) =>
            groups[bucket]?.length ? (
              <div key={bucket} className="mt-4 first:mt-1.5">
                <p className="mb-1 px-2.5 text-[0.72rem] font-medium text-muted-ink">{bucket}</p>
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

      {/* Clean Compact Manus/Kimi Footer */}
      <div className="mt-auto space-y-2 border-t border-[hsl(var(--ink))]/[0.08] p-3">
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-2 rounded-lg border border-[hsl(var(--lamp))]/35 bg-[hsl(var(--lamp))]/[0.07] px-3 py-2 text-[0.75rem] transition-colors duration-150 hover:bg-[hsl(var(--lamp))]/[0.13]"
        >
          <span className="flex items-center gap-2 font-medium text-ink">
            <LifeBuoy className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--lamp))]" strokeWidth={1.65} />
            <span>24/7 helplines</span>
          </span>
          <span className="text-[0.7rem] text-soft">Free</span>
        </a>

        {user ? (
          <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[hsl(var(--accent))]/15 text-[0.75rem] font-semibold text-[hsl(var(--accent))]">
                {user.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" strokeWidth={1.5} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.8rem] font-medium leading-tight text-ink">
                  {user.name}
                </span>
                <span className="block truncate text-[0.7rem] text-muted-ink">
                  {user.email}
                </span>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true)
                  onClose?.()
                }}
                title="Preferences"
                aria-label="Preferences"
                className="icon-btn h-7 w-7"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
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
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAuthOpen(true)
                onClose?.()
              }}
              className="flex h-9 flex-1 items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2.5 text-left text-[0.8rem] font-medium text-ink transition-colors duration-150 hover:border-[hsl(var(--ink))]/20"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.6} />
              <span className="truncate">Log in to sync</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(true)
                onClose?.()
              }}
              title="Preferences"
              aria-label="Preferences"
              className="icon-btn h-9 w-9 border border-[hsl(var(--ink))]/[0.1]"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function SidebarRail({ onExpand, onGoLanding }) {
  const user = useAppStore((s) => s.user)
  const createSession = useAppStore((s) => s.createSession)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setAuthOpen = useAppStore((s) => s.setAuthOpen)

  return (
    <div className="flex h-full flex-col items-center justify-between py-3">
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onGoLanding}
          title="Ocita overview"
          aria-label="Back to Ocita overview"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[hsl(var(--accent))] transition-colors hover:bg-[hsl(var(--ink))]/[0.06]"
        >
          <PresenceMark size={24} />
        </button>

        <button
          type="button"
          onClick={onExpand}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          className="icon-btn h-9 w-9"
        >
          <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={() => createSession()}
          title="New session"
          aria-label="New session"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] text-[hsl(var(--accent))] transition-colors hover:bg-[hsl(var(--surface-2))]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.8} />
        </button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          title="24/7 Helplines"
          aria-label="24/7 Helplines"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[hsl(var(--lamp))]/35 bg-[hsl(var(--lamp))]/[0.08] text-[hsl(var(--lamp))] transition-colors hover:bg-[hsl(var(--lamp))]/[0.16]"
        >
          <LifeBuoy className="h-4 w-4" strokeWidth={1.65} />
        </a>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Preferences"
          aria-label="Preferences"
          className="icon-btn h-9 w-9"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
        </button>

        {user ? (
          <button
            type="button"
            onClick={onExpand}
            title={user.name}
            aria-label={`Signed in as ${user.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[hsl(var(--accent))]/15 text-[0.75rem] font-semibold text-[hsl(var(--accent))]"
          >
            {user.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            title="Log in"
            aria-label="Log in"
            className="icon-btn h-9 w-9"
          >
            <LogIn className="h-4 w-4" strokeWidth={1.6} />
          </button>
        )}
      </div>
    </div>
  )
}

export function Sidebar({ onGoLanding }) {
  const canvasOpen = useAppStore((s) => s.canvasOpen)
  const [manualCollapsed, setManualCollapsed] = React.useState(null)

  // Auto-collapse into sleek 56px Manus/Kimi rail when Canvas studio opens unless user explicitly expanded
  React.useEffect(() => {
    setManualCollapsed(null)
  }, [canvasOpen])

  const collapsed = manualCollapsed !== null ? manualCollapsed : canvasOpen

  return (
    <aside
      className={cn(
        'relative z-20 hidden h-full shrink-0 border-r border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))] pt-[env(safe-area-inset-top)] transition-[width] duration-200 md:block',
        collapsed ? 'w-[56px]' : 'w-[264px]'
      )}
    >
      {collapsed ? (
        <SidebarRail
          onExpand={() => setManualCollapsed(false)}
          onGoLanding={onGoLanding}
        />
      ) : (
        <SidebarBody
          onGoLanding={onGoLanding}
          onCollapse={() => setManualCollapsed(true)}
        />
      )}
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
