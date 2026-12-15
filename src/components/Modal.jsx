import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EASE_OUT } from '@/lib/motion.ts'

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  hideClose = false,
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="fixed inset-0 z-50 bg-black/55"
              />
            </Dialog.Overlay>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <Dialog.Content asChild forceMount>
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 6 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className={cn(
                    'overlay-scroll relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] p-6 shadow-lift outline-none',
                    className
                  )}
                >
                  <Dialog.Title className="pr-8 font-sans text-[1.125rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                    {title}
                  </Dialog.Title>
                  {description ? (
                    <Dialog.Description className="mt-1 text-[0.8125rem] leading-relaxed text-soft">
                      {description}
                    </Dialog.Description>
                  ) : (
                    <Dialog.Description className="sr-only">{title}</Dialog.Description>
                  )}
                  <div className="mt-5">{children}</div>
                  {!hideClose && (
                    <Dialog.Close className="icon-btn absolute right-4 top-4" aria-label="Close">
                      <X className="h-4 w-4" strokeWidth={1.5} />
                    </Dialog.Close>
                  )}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

export default Modal
