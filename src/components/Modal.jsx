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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[hsl(var(--background))]/70 fade-in backdrop-blur-md" />
        <Dialog.Content
          className={cn(
            'overlay-scroll fixed left-1/2 top-1/2 z-50 max-h-[88dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/95 p-6 shadow-lift backdrop-blur-2xl md:p-7',
            className
          )}
        >
          <div className="rise-in">
            <Dialog.Title className="font-serif text-2xl tracking-tight text-ink">
              {title}
            </Dialog.Title>
            {description ? (
              <Dialog.Description className="mt-1 text-sm text-soft">
                {description}
              </Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">{title}</Dialog.Description>
            )}
            <div className="mt-5">{children}</div>
          </div>
          {!hideClose && (
            <Dialog.Close
              className="icon-btn absolute right-4 top-4"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default Modal
