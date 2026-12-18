import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Clapperboard,
  Download,
  Globe,
  LifeBuoy,
  ListChecks,
  LogIn,
  LogOut,
  MessageSquare,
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
import { EASE_DRAWER, EASE_OUT, SPRING_SNAPPY } from '@/lib/motion.ts'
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

function ArtifactBadgeIcon({ type }) {
  if (type === 'video') {
    return <Clapperboard className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
  }
  if (type === 'presentation') {
    return <Presentation className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
  }
  if (type === 'quiz') {
    return <ListChecks className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
  }
  if (type === 'browser') {
    return <Globe className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.7} />
  }
  return null
}

function SessionRow({ session, active, onSelect }) {
  const renameSession = useAppStore((s) => s.renameSession)
  const deleteSession = useAppStore((s) => s.deleteSession)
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
          aria-label="Rename conversation"
          className="h-11 w-full appearance-none rounded-md border border-[hsl(var(--accent))] bg-[hsl(var(--card))] px-3 text-[0.875rem] text-ink outline-none ring-2 ring-[hsl(var(--ring))]/25 transition-all duration-150"
        />
      ) : (
        <div
          className={cn(
            'relative flex min-h-[44px] w-full items-center gap-2 rounded-md pl-3 pr-2 transition-colors duration-150',
            active
              ? 'bg-[hsl(var(--accent))]/[0.12] text-ink'
              : 'text-soft hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink'
          )}
        >
          {active && (
            <motion.span
              layoutId="sidebar-active-indicator"
              transition={SPRING_SNAPPY}
              className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[hsl(var(--accent))]"
              aria-hidden="true"
            />
          )}

          <button
            type="button"
            onClick={onSelect}
            aria-current={active ? 'page' : undefined}
            className="flex min-w-0 flex-1 items-center gap-2 py-2 text-left outline-none focus-visible:underline"
          >
            <ArtifactBadgeIcon type={artType} />
            <span
              className={cn(
                'block min-w-0 flex-1 truncate text-[0.875rem] leading-[1.35]',
                active ? 'font-medium text-ink' : 'font-normal'
              )}
            >
              {session.title}
            </span>
          </button>

          {/* Relative timestamp at rest; fades smoothly into quick Rename / Export / Delete actions on hover */}
          <div className="relative flex shrink-0 items-center">
            <span
              className={cn(
                'font-mono text-[0.8125rem] tabular-nums text-muted-ink transition-opacity duration-150',
                'md:group-hover:opacity-0 md:group-focus-within:opacity-0',
                'hidden sm:inline'
              )}
            >
              {relativeTime(session.updatedAt)}
            </span>

            <div
              className={cn(
                'flex items-center gap-0.5 transition-opacity duration-150',
                'md:pointer-events-none md:absolute md:right-0 md:opacity-0 md:group-hover:pointer-events-auto md:group-hover:opacity-100 md:group-focus-within:pointer-events-auto md:group-focus-within:opacity-100'
              )}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setValue(session.title)
                  setEditing(true)
                }}
                title="Rename chat"
                aria-label={`Rename ${session.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-sm text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.08] hover:text-ink"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  downloadSession(session)
                }}
                title="Export chat"
                aria-label={`Export ${session.title}`}
                className="hidden h-7 w-7 items-center justify-center rounded-sm text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.08] hover:text-ink sm:flex"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setConfirming((v) => !v)
                }}
                title="Delete chat"
                aria-label={`Delete ${session.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-sm text-soft transition-colors duration-150 hover:bg-[hsl(var(--danger))]/12 hover:text-[hsl(var(--danger))]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="mt-1 rounded-md border border-[hsl(var(--danger))]/30 bg-[hsl(var(--danger))]/[0.07] p-3"
          >
            <p className="text-[0.8125rem] leading-snug text-ink">
              Delete “{session.title}”?
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => deleteSession(session.id)}
                className="press-scale h-7 rounded-sm bg-[hsl(var(--danger))] px-3 text-[0.8125rem] font-medium text-white transition-opacity duration-150 hover:opacity-90"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-7 rounded-sm px-3 text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
              >
                Cancel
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
    <nav aria-label="Conversation history" className="flex h-full flex-col bg-[hsl(var(--surface))]">
      {/* Header Row: App Title + New Chat + Collapse */}
      <div className="flex items-center justify-between gap-2 border-b border-[hsl(var(--border))] px-4 py-3">
        {onGoLanding ? (
          <button
            type="button"
            onClick={() => {
              onClose?.()
              onGoLanding()
            }}
            aria-label="Back to Ocita overview"
            className="rounded-sm text-left transition-opacity duration-150 hover:opacity-80"
          >
            <Brand />
          </button>
        ) : (
          <Brand />
        )}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              createSession()
              onClose?.()
            }}
            className="press-scale inline-flex h-8 items-center gap-1.5 rounded-sm border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-2.5 text-[0.8125rem] font-medium text-ink shadow-soft transition-colors duration-150 hover:border-[hsl(var(--accent))]/45 hover:bg-[hsl(var(--surface-2))]"
            aria-label="Start new chat"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={2} />
            <span>New chat</span>
          </button>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="icon-btn h-8 w-8 rounded-sm"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="icon-btn h-8 w-8 rounded-sm"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Row */}
      <div className="space-y-2 px-4 pt-3">
        <div className="group/search relative flex h-10 items-center rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] transition-all duration-150 focus-within:border-[hsl(var(--accent))] focus-within:ring-2 focus-within:ring-[hsl(var(--ring))]/25">
          <Search
            className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-muted-ink transition-colors duration-150 group-focus-within/search:text-[hsl(var(--accent))]"
            strokeWidth={1.6}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search conversations"
            className="composer-textarea h-full w-full min-w-0 px-2.5 text-[1rem] text-ink placeholder:text-[0.875rem] placeholder:text-muted-ink"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-ink transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.07] hover:text-ink"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          )}
        </div>

        <div className="flex gap-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] p-0.5">
          {[
            { id: 'all', label: 'All chats' },
            { id: 'studio', label: 'Canvas & Web' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={cn(
                'flex-1 rounded-sm py-1.5 text-[0.8125rem] font-medium transition-all duration-150',
                filterMode === tab.id
                  ? 'bg-[hsl(var(--card))] text-ink shadow-soft'
                  : 'text-soft hover:text-ink'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Session List */}
      <div className="overlay-scroll mt-3 flex-1 overflow-y-auto px-3 pb-4">
        {Object.keys(groups).length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] text-muted-ink">
              <MessageSquare className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <p className="mt-3 text-[0.875rem] font-medium text-ink">
              {query ? 'No matching chats' : 'No conversations yet'}
            </p>
            <p className="mt-1 text-[0.8125rem] text-muted-ink">
              {query
                ? 'Try a different keyword.'
                : filterMode === 'studio'
                  ? 'Open the Browser, Video, Slides, or Quiz studio to see items here.'
                  : 'Start a new chat above.'}
            </p>
          </div>
        ) : (
          ['Today', 'Yesterday', 'Previous 7 Days', 'Earlier'].map((bucket) =>
            groups[bucket]?.length ? (
              <section key={bucket} className="mt-4 first:mt-1" aria-label={bucket}>
                <p className="mb-1 px-3 text-[0.8125rem] font-medium text-muted-ink">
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
              </section>
            ) : null
          )
        )}
      </div>

      {/* Compact Grounded Footer */}
      <div className="mt-auto space-y-2 border-t border-[hsl(var(--border))] px-4 py-3">
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[38px] items-center justify-between gap-2 rounded-md border border-[hsl(var(--lamp))]/35 bg-[hsl(var(--lamp))]/[0.08] px-3 py-1.5 text-[0.8125rem] transition-colors duration-150 hover:bg-[hsl(var(--lamp))]/[0.14]"
        >
          <span className="flex items-center gap-2 font-medium text-ink">
            <LifeBuoy className="h-4 w-4 shrink-0 text-[hsl(var(--lamp))]" strokeWidth={1.65} />
            <span>24/7 helplines</span>
          </span>
          <span className="text-[0.8125rem] text-soft">Free</span>
        </a>

        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[hsl(var(--accent))]/15 text-[0.8125rem] font-semibold text-[hsl(var(--accent))]">
                {user.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" strokeWidth={1.5} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.875rem] font-medium leading-tight text-ink">
                  {user.name}
                </span>
                <span className="block truncate text-[0.8125rem] text-muted-ink">
                  {user.email}
                </span>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true)
                  onClose?.()
                }}
                title="Preferences"
                aria-label="Preferences"
                className="icon-btn h-7 w-7 rounded-sm"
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
                className="icon-btn h-7 w-7 rounded-sm"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAuthOpen(true)
                onClose?.()
              }}
              className="flex h-9 flex-1 items-center gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-left text-[0.875rem] font-medium text-ink transition-colors duration-150 hover:border-[hsl(var(--accent))]/45 hover:bg-[hsl(var(--surface-2))]"
            >
              <LogIn className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.6} />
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
              className="icon-btn h-9 w-9 rounded-md border border-[hsl(var(--border))]"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>
    </nav>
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
          className="flex h-9 w-9 items-center justify-center rounded-md text-[hsl(var(--accent))] transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06]"
        >
          <PresenceMark size={24} />
        </button>

        <button
          type="button"
          onClick={onExpand}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          className="icon-btn h-9 w-9 rounded-md"
        >
          <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={() => createSession()}
          title="New chat"
          aria-label="New chat"
          className="flex h-9 w-9 items-center justify-center rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--accent))] transition-colors duration-150 hover:bg-[hsl(var(--surface-2))]"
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
          className="flex h-9 w-9 items-center justify-center rounded-md border border-[hsl(var(--lamp))]/35 bg-[hsl(var(--lamp))]/[0.08] text-[hsl(var(--lamp))] transition-colors duration-150 hover:bg-[hsl(var(--lamp))]/[0.16]"
        >
          <LifeBuoy className="h-4 w-4" strokeWidth={1.65} />
        </a>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Preferences"
          aria-label="Preferences"
          className="icon-btn h-9 w-9 rounded-md"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
        </button>

        {user ? (
          <button
            type="button"
            onClick={onExpand}
            title={user.name}
            aria-label={`Signed in as ${user.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-sm bg-[hsl(var(--accent))]/15 text-[0.8125rem] font-semibold text-[hsl(var(--accent))]"
          >
            {user.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            title="Log in"
            aria-label="Log in"
            className="icon-btn h-9 w-9 rounded-md"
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

  React.useEffect(() => {
    setManualCollapsed(null)
  }, [canvasOpen])

  const collapsed = manualCollapsed !== null ? manualCollapsed : canvasOpen

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        'relative z-20 hidden h-full shrink-0 border-r border-[hsl(var(--border))] bg-[hsl(var(--surface))] pt-[env(safe-area-inset-top)] transition-[width] duration-200 ease-out md:block',
        collapsed ? 'w-[56px]' : 'w-[272px]'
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
                transition={{ duration: 0.26, ease: EASE_DRAWER }}
                className="overlay-scroll fixed inset-y-0 left-0 z-50 w-[86vw] max-w-[280px] border-r border-[hsl(var(--border))] bg-[hsl(var(--surface))] shadow-lift outline-none md:hidden"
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
