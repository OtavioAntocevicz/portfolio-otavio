export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Hash estável de string → inteiro positivo. */
export function hashString(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const SYNTAX = ['blue', 'purple', 'cyan', 'green', 'orange', 'pink', 'yellow'] as const
export type SyntaxColor = (typeof SYNTAX)[number]

/** Cada tecnologia ganha sempre a mesma cor do realce de sintaxe. */
export function techColor(name: string): SyntaxColor {
  return SYNTAX[hashString(name.toLowerCase()) % SYNTAX.length]
}

export function fakeCommit(id: string) {
  return hashString(id).toString(16).padStart(8, '0').slice(0, 7)
}
