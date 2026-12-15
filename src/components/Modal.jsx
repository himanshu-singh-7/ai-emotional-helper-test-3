import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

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
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 fade-in" />
        <Dialog.Content
          className={cn(
            'overlay-scroll fixed left-1/2 top-1/2 z-50 max-h-[88dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] p-6 shadow-lift outline-none',
            className
          )}
        >
          <div className="rise-in">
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
          </div>
          {!hideClose && (
            <Dialog.Close className="icon-btn absolute right-4 top-4" aria-label="Close">
              <X className="h-4 w-4" strokeWidth={1.5} />
            </Dialog.Close>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default Modal
