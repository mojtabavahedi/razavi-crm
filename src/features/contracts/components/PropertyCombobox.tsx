import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'
import { toLatinDigits } from '@/shared/utils/persian'
import type { Property } from '@/features/properties/types/property.types'

interface PropertyComboboxProps {
  properties: Property[]
  value: string | undefined
  onChange: (id: string) => void
  /** Marks the trigger invalid (e.g. when the field has a validation error). */
  invalid?: boolean
}

/** Searchable property picker — filter the property bank by title or code
 *  (Persian digits in the query are normalized so codes are findable either
 *  way). Built on a native button + popover to stay dependency-free. */
export function PropertyCombobox({
  properties,
  value,
  onChange,
  invalid,
}: PropertyComboboxProps) {
  const { t } = useTranslation('contracts')
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = properties.find((p) => p.id === value)

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = toLatinDigits(query).trim().toLowerCase()
    if (!q) return properties
    return properties.filter((p) => {
      const code = toLatinDigits(p.code).toLowerCase()
      return code.includes(q) || p.title.toLowerCase().includes(q)
    })
  }, [properties, query])

  const pick = (id: string) => {
    onChange(id)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-sm text-start ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          invalid && 'border-destructive',
        )}
      >
        <span className={cn('truncate', !selected && 'text-muted-foreground')}>
          {selected ? `${selected.code} — ${selected.title}` : '—'}
        </span>
        <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
          <div className="relative border-b p-2">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              className="ps-9"
              placeholder={t('form.propertySearch')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <ul className="max-h-56 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">
                {t('form.propertyEmpty')}
              </li>
            ) : (
              filtered.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => pick(p.id)}
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm hover:bg-accent"
                  >
                    <Check
                      className={cn(
                        'h-4 w-4 shrink-0',
                        p.id === value ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <span className="truncate">
                      {p.code} — {p.title}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
