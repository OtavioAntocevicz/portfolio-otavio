import { useEffect, useState } from 'react'
import { prefersReducedMotion, techColor } from './motion.ts'

type State = { word: number; chars: number; deleting: boolean }

/** Digita e apaga uma lista de palavras em loop (ex.: tecnologias). */
export function TypeRotator({ words }: { words: string[] }) {
  const [reduce] = useState(prefersReducedMotion)
  const [state, setState] = useState<State>({ word: 0, chars: 0, deleting: false })

  useEffect(() => {
    if (reduce || words.length === 0) return
    const word = words[state.word % words.length]
    let delay = state.deleting ? 45 : 85
    let next: State
    if (!state.deleting && state.chars < word.length) {
      next = { ...state, chars: state.chars + 1 }
    } else if (!state.deleting) {
      delay = 1600
      next = { ...state, deleting: true }
    } else if (state.chars > 0) {
      next = { ...state, chars: state.chars - 1 }
    } else {
      delay = 300
      next = { word: (state.word + 1) % words.length, chars: 0, deleting: false }
    }
    const id = window.setTimeout(() => setState(next), delay)
    return () => window.clearTimeout(id)
  }, [state, words, reduce])

  if (words.length === 0) return null
  const word = words[state.word % words.length]
  const shown = reduce ? words.slice(0, 4).join(', ') : word.slice(0, state.chars)

  return (
    <span className="nx-rotator">
      <span className="sr-only">{words.slice(0, 6).join(', ')}</span>
      <span aria-hidden className={reduce ? undefined : `syn-${techColor(word)}`}>
        {shown}
      </span>
      {reduce ? null : <span className="nx-caret nx-caret--blink" aria-hidden />}
    </span>
  )
}
