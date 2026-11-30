import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from './motion.ts'

const GAP = 26
const RADIUS = 190
const MAX_DPR = 1.5
/** Faixas de intensidade: cada uma vira um único path, em vez de um fill por ponto. */
const BANDS = 5

/**
 * Grade de pontos em canvas que acende perto do cursor.
 *
 * Performance:
 * - a grade base (com o esmaecimento das bordas) é desenhada uma vez num canvas
 *   fora da tela e só é refeita no resize ou na troca de tema;
 * - a cada quadro só desenhamos os pontos dentro do raio do cursor, agrupados
 *   por intensidade (poucos `fill()` por quadro);
 * - o loop só roda enquanto o brilho está se movendo; com o mouse parado, fora
 *   da tela ou com movimento reduzido, nada é redesenhado.
 */
export function DotGrid() {
  const baseRef = useRef<HTMLCanvasElement>(null)
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const base = baseRef.current
    const ctx = canvas?.getContext('2d')
    const bctx = base?.getContext('2d')
    if (!canvas || !ctx || !base || !bctx) return
    const reduce = prefersReducedMotion()
    /** Área suja do último quadro (em px do canvas) — só ela é apagada. */
    let dirty: [number, number, number, number] | null = null

    let w = 0
    let h = 0
    let dpr = 1
    let raf = 0
    let visible = true
    let colors = { dot: '#3d4a85', glow: '#82aaff', glow2: '#c099ff' }
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 }

    const readColors = () => {
      const cs = getComputedStyle(canvas)
      colors = {
        dot: cs.getPropertyValue('--nx-dot').trim() || colors.dot,
        glow: cs.getPropertyValue('--syn-blue').trim() || colors.glow,
        glow2: cs.getPropertyValue('--syn-purple').trim() || colors.glow2,
      }
    }

    /** Desenha a grade estática, já com o esmaecimento radial nas bordas. */
    const buildBase = () => {
      base.width = canvas.width
      base.height = canvas.height
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      bctx.clearRect(0, 0, w, h)
      bctx.fillStyle = colors.dot
      const cx = w / 2
      const cy = h * 0.4
      const maxD = Math.hypot(w * 0.6, h * 0.45)
      for (let band = 0; band < BANDS; band++) {
        bctx.globalAlpha = 0.45 * (1 - band / BANDS)
        bctx.beginPath()
        for (let y = GAP / 2; y < h; y += GAP) {
          for (let x = GAP / 2; x < w; x += GAP) {
            const fade = Math.min(1, Math.hypot((x - cx) / maxD, (y - cy) / maxD) * 1.15)
            if (Math.min(BANDS - 1, Math.floor(fade * BANDS)) !== band) continue
            bctx.moveTo(x + 1.1, y)
            bctx.arc(x, y, 1.1, 0, Math.PI * 2)
          }
        }
        bctx.fill()
      }
      bctx.globalAlpha = 1
    }

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      if (dirty) ctx.clearRect(...dirty)
      dirty = null
      if (mouse.x < -999) return
      const pad = RADIUS + 4
      dirty = [
        Math.floor((mouse.x - pad) * dpr),
        Math.floor((mouse.y - pad) * dpr),
        Math.ceil(pad * 2 * dpr),
        Math.ceil(pad * 2 * dpr),
      ]
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const x0 = Math.max(GAP / 2, Math.floor((mouse.x - RADIUS) / GAP) * GAP + GAP / 2)
      const y0 = Math.max(GAP / 2, Math.floor((mouse.y - RADIUS) / GAP) * GAP + GAP / 2)
      const grad = ctx.createLinearGradient(mouse.x - RADIUS, 0, mouse.x + RADIUS, 0)
      grad.addColorStop(0, colors.glow)
      grad.addColorStop(1, colors.glow2)
      ctx.fillStyle = grad
      for (let band = 1; band <= BANDS; band++) {
        const lo = (band - 1) / BANDS
        const hi = band / BANDS
        ctx.globalAlpha = 0.2 + hi * 0.75
        ctx.beginPath()
        for (let y = y0; y < Math.min(h, mouse.y + RADIUS); y += GAP) {
          for (let x = x0; x < Math.min(w, mouse.x + RADIUS); x += GAP) {
            const near = 1 - Math.hypot(x - mouse.x, y - mouse.y) / RADIUS
            if (near <= lo || near > hi) continue
            const r = 1.2 + near * 1.8
            ctx.moveTo(x + r, y)
            ctx.arc(x, y, r, 0, Math.PI * 2)
          }
        }
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const tick = () => {
      raf = 0
      mouse.x += (mouse.tx - mouse.x) * 0.18
      mouse.y += (mouse.ty - mouse.y) * 0.18
      draw()
      const settled = Math.abs(mouse.tx - mouse.x) < 0.5 && Math.abs(mouse.ty - mouse.y) < 0.5
      if (!settled && visible) raf = requestAnimationFrame(tick)
    }

    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(tick)
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      dirty = null
      buildBase()
      draw()
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (y < -RADIUS || y > rect.height + RADIUS) return
      mouse.tx = x
      mouse.ty = y
      if (mouse.x < -999) {
        mouse.x = x
        mouse.y = y
      }
      kick()
    }

    const onLeave = () => {
      mouse.tx = mouse.x = -9999
      mouse.ty = mouse.y = -9999
      draw()
    }

    readColors()
    resize()

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const mo = new MutationObserver(() => {
      readColors()
      buildBase()
      draw()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
    })
    io.observe(canvas)

    if (!reduce) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
    }

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      mo.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <>
      <canvas ref={baseRef} className="nx-dotgrid" aria-hidden="true" />
      <canvas ref={ref} className="nx-dotgrid" aria-hidden="true" />
    </>
  )
}
