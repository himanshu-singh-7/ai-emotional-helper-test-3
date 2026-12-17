import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, LogIn, UserPlus } from 'lucide-react'
import { Modal } from '@/components/Modal.jsx'
import { useAppStore } from '@/store/useAppStore.ts'
import { loginUser, signupUser } from '@/services/api.ts'
import { EASE_OUT, SPRING_SNAPPY } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

export function AuthDialog() {
  const open = useAppStore((s) => s.authOpen)
  const authMode = useAppStore((s) => s.authMode)
  const setOpen = useAppStore((s) => s.setAuthOpen)
  const deviceId = useAppStore((s) => s.deviceId)
  const setUser = useAppStore((s) => s.setUser)
  const hydrateFromServer = useAppStore((s) => s.hydrateFromServer)

  const [mode, setMode] = React.useState(authMode || 'login')
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState(null)

  React.useEffect(() => {
    if (open) {
      setMode(authMode || 'login')
    } else {
      setError(null)
      setBusy(false)
    }
  }, [open, authMode])

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    setBusy(true)
    try {
      const user =
        mode === 'signup'
          ? await signupUser({ name, email, password, deviceId })
          : await loginUser({ email, password, deviceId })
      setUser(user)
      await hydrateFromServer(true)
      setOpen(false)
      setPassword('')
    } catch (err) {
      setError(err?.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={mode === 'signup' ? 'Create account' : 'Log in'}
      description="Sync your chats and shared context across sessions."
      className="max-w-md"
    >
      <div
        role="tablist"
        aria-label="Account mode"
        className="mb-4 flex gap-1 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-1"
      >
        {[
          { id: 'login', label: 'Log in' },
          { id: 'signup', label: 'Create account' },
        ].map((item) => {
          const active = mode === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(item.id)
                setError(null)
              }}
              className={cn(
                'relative h-8 flex-1 rounded-sm px-3 text-[0.8125rem] font-medium transition-colors duration-150',
                active ? 'text-ink' : 'text-soft hover:text-ink'
              )}
            >
              {active && (
                <motion.span
                  layoutId="auth-tab-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-sm bg-[hsl(var(--card))] shadow-soft"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          )
        })}
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        <AnimatePresence initial={false}>
          {mode === 'signup' && (
            <motion.div
              key="auth-name-field"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
            >
              <label htmlFor="auth-name" className="block text-[0.8125rem] font-medium text-ink">
                Preferred name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First name or nickname"
                className="mt-1.5 h-10 w-full rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-3 text-[0.875rem] text-ink placeholder:text-muted-ink outline-none transition-colors duration-150 focus:border-[hsl(var(--accent))]/60"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div>
          <label htmlFor="auth-email" className="block text-[0.8125rem] font-medium text-ink">
            {mode === 'login' ? 'Email or username' : 'Email'}
          </label>
          <input
            id="auth-email"
            type={mode === 'login' ? 'text' : 'email'}
            autoComplete={mode === 'login' ? 'username' : 'email'}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={mode === 'login' ? 'you@university.edu or admin' : 'you@university.edu'}
            className="mt-1.5 h-10 w-full rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-3 text-[0.875rem] text-ink placeholder:text-muted-ink outline-none transition-colors duration-150 focus:border-[hsl(var(--accent))]/60"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-[0.8125rem] font-medium text-ink">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="mt-1.5 h-10 w-full rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-3 text-[0.875rem] text-ink placeholder:text-muted-ink outline-none transition-colors duration-150 focus:border-[hsl(var(--accent))]/60"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-[hsl(var(--danger))]/30 bg-[hsl(var(--danger))]/10 px-3 py-2 text-[0.8125rem] text-[hsl(var(--danger))]"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="press-scale flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[hsl(var(--accent))] px-4 text-[0.875rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          ) : mode === 'signup' ? (
            <UserPlus className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <LogIn className="h-4 w-4" strokeWidth={1.5} />
          )}
          <span>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}</span>
        </button>

        <p className="text-center text-[0.75rem] leading-relaxed text-muted-ink">
          Existing chats on this browser transfer to your account
        </p>
      </form>
    </Modal>
  )
}

export default AuthDialog
