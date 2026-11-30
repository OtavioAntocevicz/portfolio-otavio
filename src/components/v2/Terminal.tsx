import { useEffect, useRef, useState, type ReactNode } from 'react'
import { prefersReducedMotion } from './motion.ts'

export type TerminalStep = { cmd: string; output: ReactNode }

type Props = {
  steps: TerminalStep[]
  title: string
  label: string
  skipLabel: string
}

type State = { line: number; chars: number; output: boolean }

const TYPE_MS = 38
const AFTER_CMD_MS = 260
const AFTER_OUTPUT_MS = 650

/** Terminal que digita os comandos um a um e mostra a saída de cada um. */
export function Terminal({ steps, title, label, skipLabel }: Props) {
  const done: State = { line: steps.length, chars: 0, output: false }
  const [state, setState] = useState<State>(() =>
    prefersReducedMotion() ? done : { line: 0, chars: 0, output: false },
  )
  const finished = state.line >= steps.length
  const rootRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  /* Só começa a digitar quando o terminal aparece na tela. */
  useEffect(() => {
    const el = rootRef.current
    if (!el || !('IntersectionObserver' in window)) {
      const id = window.setTimeout(() => setInView(true), 0)
      return () => window.clearTimeout(id)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!inView || state.line >= steps.length) return
    const step = steps[state.line]
    let delay: number
    let next: State
    if (state.chars < step.cmd.length) {
      delay = state.line === 0 && state.chars === 0 ? 500 : TYPE_MS + Math.random() * 40
      next = { ...state, chars: state.chars + 1 }
    } else if (!state.output) {
      delay = AFTER_CMD_MS
      next = { ...state, output: true }
    } else {
      delay = AFTER_OUTPUT_MS
      next = { line: state.line + 1, chars: 0, output: false }
    }
    const id = window.setTimeout(() => setState(next), delay)
    return () => window.clearTimeout(id)
  }, [state, steps, inView])

  const prompt = (
    <span className="nx-term__prompt" aria-hidden>
      <span className="syn-green">otavio</span>
      <span className="syn-muted">@</span>
      <span className="syn-blue">dev</span>
      <span className="syn-muted">:</span>
      <span className="syn-purple">~</span>
      <span className="syn-muted">$</span>
    </span>
  )

  return (
    <div ref={rootRef} className="nx-term" role="region" aria-label={label}>
      <div className="nx-term__bar">
        <span className="nx-term__dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="nx-term__title">{title}</span>
        {!finished ? (
          <button type="button" className="nx-term__skip" onClick={() => setState(done)}>
            {skipLabel}
          </button>
        ) : null}
      </div>
      <div className="nx-term__body">
        {steps.map((step, i) => {
          if (i > state.line) return null
          const current = i === state.line
          const typed = current ? step.cmd.slice(0, state.chars) : step.cmd
          const showOutput = !current || state.output
          return (
            <div key={i} className="nx-term__step">
              <p className="nx-term__line">
                {prompt} <span className="nx-term__cmd">{typed}</span>
                {current && !state.output ? <span className="nx-caret" aria-hidden /> : null}
              </p>
              {showOutput ? <div className="nx-term__out">{step.output}</div> : null}
            </div>
          )
        })}
        {finished ? (
          <p className="nx-term__line">
            {prompt} <span className="nx-caret nx-caret--blink" aria-hidden />
          </p>
        ) : null}
      </div>
    </div>
  )
}
