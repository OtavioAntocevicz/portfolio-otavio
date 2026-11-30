import { CornerDownLeft, Search, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { V2Copy } from './copy.ts'

export type Command = {
  id: string
  group: 'nav' | 'projects' | 'actions'
  label: string
  hint?: string
  icon: LucideIcon
  run: () => void
}

type Props = {
  open: boolean
  commands: Command[]
  copy: V2Copy
  onClose: () => void
}

function normalize(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function CommandPalette(props: Props) {
  return props.open ? <PalettePanel {...props} /> : null
}

function PalettePanel({ commands, copy, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return commands
    return commands.filter((c) => normalize(`${c.label} ${c.hint ?? ''}`).includes(q))
  }, [commands, query])

  useEffect(() => {
    const id = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const runAt = (i: number) => {
    const cmd = filtered[i]
    if (!cmd) return
    onClose()
    requestAnimationFrame(() => cmd.run())
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (filtered.length ? (a + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (filtered.length ? (a - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      runAt(active)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      onClose()
    }
  }

  return (
    <div className="nx-cmd" role="presentation" onMouseDown={onClose}>
      <div
        className="nx-cmd__panel"
        role="dialog"
        aria-modal="true"
        aria-label={copy.search}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="nx-cmd__search">
          <Search size={18} aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            placeholder={copy.cmd.placeholder}
            aria-label={copy.cmd.placeholder}
            role="combobox"
            aria-expanded="true"
            aria-controls="nx-cmd-list"
            aria-activedescendant={filtered[active] ? `nx-cmd-${filtered[active].id}` : undefined}
          />
          <kbd>Esc</kbd>
        </div>

        <ul id="nx-cmd-list" ref={listRef} className="nx-cmd__list" role="listbox">
          {filtered.length === 0 ? <li className="nx-cmd__empty">{copy.cmd.empty}</li> : null}
          {filtered.map((cmd, i) => {
            const header =
              i === 0 || filtered[i - 1].group !== cmd.group ? copy.cmd.groups[cmd.group] : null
            const Icon = cmd.icon
            return (
              <li key={cmd.id} role="none">
                {header ? <p className="nx-cmd__group">{header}</p> : null}
                <button
                  id={`nx-cmd-${cmd.id}`}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  className="nx-cmd__item"
                  onMouseMove={() => setActive(i)}
                  onClick={() => runAt(i)}
                  tabIndex={-1}
                >
                  <Icon size={16} aria-hidden />
                  <span>{cmd.label}</span>
                  {cmd.hint ? <small>{cmd.hint}</small> : null}
                  <CornerDownLeft className="nx-cmd__enter" size={14} aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>

        <div className="nx-cmd__foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {copy.cmd.hint}
          </span>
          <span>
            <kbd>↵</kbd> {copy.cmd.open}
          </span>
        </div>
      </div>
    </div>
  )
}
