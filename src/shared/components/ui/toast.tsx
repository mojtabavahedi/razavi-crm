import * as React from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { cn } from '@/shared/utils/cn'

export type ToastVariant = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  title: string
  description?: string
  variant: ToastVariant
}

type Listener = (toasts: Toast[]) => void

let toasts: Toast[] = []
const listeners = new Set<Listener>()
let seq = 0

function emit() {
  for (const listener of listeners) listener(toasts)
}

/** Show a transient notification. Auto-dismisses after `duration` ms. */
export function toast(input: {
  title: string
  description?: string
  variant?: ToastVariant
  duration?: number
}): number {
  const id = ++seq
  const { duration = 4000, variant = 'info', ...rest } = input
  toasts = [...toasts, { id, variant, ...rest }]
  emit()
  if (duration > 0) window.setTimeout(() => dismiss(id), duration)
  return id
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return toasts
}

const icons: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const accent: Record<ToastVariant, string> = {
  success: 'text-emerald-600',
  error: 'text-destructive',
  info: 'text-primary',
}

/** Renders the active toasts. Mount once near the app root. */
export function Toaster() {
  const items = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
      {items.map((item) => {
        const Icon = icons[item.variant]
        return (
          <div
            key={item.id}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-background p-4 shadow-lg"
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', accent[item.variant])} />
            <div className="flex-1 space-y-0.5">
              <p className="text-sm font-medium">{item.title}</p>
              {item.description && (
                <p className="text-xs text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="text-muted-foreground transition-colors hover:text-foreground"
              aria-label="close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
