import React from 'react'
import { Loader2, LogIn, UserPlus } from 'lucide-react'
import { Modal } from '@/components/Modal.jsx'
import { useAppStore } from '@/store/useAppStore.ts'
import { loginUser, signupUser } from '@/services/api.ts'
import { cn } from '@/lib/utils'

export function AuthDialog() {
  const open = useAppStore((s) => s.authOpen)
  const setOpen = useAppStore((s) => s.setAuthOpen)
  const deviceId = useAppStore((s) => s.deviceId)
  const setUser = useAppStore((s) => s.setUser)
  const hydrateFromServer = useAppStore((s) => s.hydrateFromServer)

  const [mode, setMode] = React.useState('login')
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState(null)

  React.useEffect(() => {
    if (!open) {
      setError(null)
      setBusy(false)
    }
  }, [open])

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
      title={mode === 'signup' ? 'Create your space' : 'Welcome back'}
      description="Sign in so Ocita remembers your name, chats, and shared context across every conversation."
      className="max-w-md"
    >
      <div
        role="tablist"
        aria-label="Account mode"
        className="mb-4 flex gap-1 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--ink))]/[0.03] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => {
            setMode('login')
            setError(null)
          }}
          className={cn(
            'flex-1 rounded-lg px-3 py-1.5 text-[0.78rem] font-medium transition-colors',
            mode === 'login' ? 'bg-[hsl(var(--card))] text-ink shadow-soft' : 'text-soft hover:text-ink'
          )}
        >
          Log in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          onClick={() => {
            setMode('signup')
            setError(null)
          }}
          className={cn(
            'flex-1 rounded-lg px-3 py-1.5 text-[0.78rem] font-medium transition-colors',
            mode === 'signup' ? 'bg-[hsl(var(--card))] text-ink shadow-soft' : 'text-soft hover:text-ink'
          )}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        {mode === 'signup' && (
          <div>
            <label htmlFor="auth-name" className="block text-[0.76rem] font-medium text-ink">
              What should Ocita call you?
            </label>
            <input
              id="auth-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your first name or nickname"
              className="mt-1.5 w-full rounded-xl border border-[hsl(var(--ink))]/15 bg-[hsl(var(--background))]/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-soft/60 outline-none focus:border-[hsl(var(--accent))]/60"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-[0.76rem] font-medium text-ink">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
            className="mt-1.5 w-full rounded-xl border border-[hsl(var(--ink))]/15 bg-[hsl(var(--background))]/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-soft/60 outline-none focus:border-[hsl(var(--accent))]/60"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-[0.76rem] font-medium text-ink">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="mt-1.5 w-full rounded-xl border border-[hsl(var(--ink))]/15 bg-[hsl(var(--background))]/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-soft/60 outline-none focus:border-[hsl(var(--accent))]/60"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-[hsl(var(--danger))]/30 bg-[hsl(var(--danger))]/10 px-3 py-2 text-[0.76rem] text-[hsl(var(--danger))]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--accent))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--accent-foreground))] shadow-soft transition-all hover:brightness-105 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === 'signup' ? (
            <UserPlus className="h-4 w-4" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account & sync' : 'Log in'}
        </button>

        <p className="text-center text-[0.68rem] leading-relaxed text-soft">
          Any chats you already started on this browser stay attached to your account.
        </p>
      </form>
    </Modal>
  )
}

export default AuthDialog
