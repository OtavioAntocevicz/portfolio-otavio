import {
  ArrowUpRight,
  Briefcase,
  Check,
  Copy,
  Download,
  FileCode2,
  FolderGit2,
  Github,
  GitCommitHorizontal,
  Hash,
  Languages,
  Layers,
  Linkedin,
  Mail,
  MessageCircle,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Terminal as TerminalIcon,
  type LucideIcon,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { CommandPalette, type Command } from '../components/v2/CommandPalette.tsx'
import { DotGrid } from '../components/v2/DotGrid.tsx'
import { ProjectDrawer } from '../components/v2/ProjectDrawer.tsx'
import { Terminal, type TerminalStep } from '../components/v2/Terminal.tsx'
import { TypeRotator } from '../components/v2/TypeRotator.tsx'
import { V2_COPY } from '../components/v2/copy.ts'
import { fakeCommit, prefersReducedMotion, techColor } from '../components/v2/motion.ts'
import { ProjectPlaceholder } from '../components/v2/ProjectPlaceholder.tsx'
import { onProjectImageError } from '../components/portfolio/projectImage.ts'
import { useTheme } from '../contexts/ThemeContext.tsx'
import { mergeMarqueeSkills } from '../data/showcaseTech.ts'
import { usePortfolioContent } from '../hooks/usePortfolioContent.ts'
import { useReveal } from '../hooks/useReveal.ts'
import { useScrollLock } from '../hooks/useScrollLock.ts'
import { useScrollSpy } from '../hooks/useScrollSpy.ts'
import { setStoredLanguage } from '../i18n.ts'
import { setPageMeta } from '../setPageMeta.ts'
import '../styles/portfolio-v2.css'

const FULL_NAME = 'Otávio Morais Antocevicz'

const SECTIONS = ['inicio', 'projetos', 'experiencia', 'skills', 'seguranca', 'contato'] as const
type SectionId = (typeof SECTIONS)[number]
type FileSection = Exclude<SectionId, 'inicio'>
const NAV_IDS = SECTIONS.filter((s): s is FileSection => s !== 'inicio')

const SECTION_ICONS: Record<SectionId, LucideIcon> = {
  inicio: Hash,
  projetos: FolderGit2,
  experiencia: Briefcase,
  skills: Layers,
  seguranca: ShieldCheck,
  contato: Mail,
}

const XP_VISIBLE = 4

/** Valor do filtro de projetos que mostra só os profissionais. */
const PRO_FILTER = '__professional__'

type SecurityItem = { title: string; text: string }

function splitList(list: string) {
  return list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function isCurrent(period: string) {
  return /atual|present|current|hoje|now/i.test(period)
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function shortUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

const REDUCE_MOTION = prefersReducedMotion()
const tiltFrames = new WeakMap<HTMLElement, { raf: number; x: number; y: number }>()

/** Inclinação 3D + brilho que segue o cursor nos cards (no máximo 1 atualização por quadro). */
function onTilt(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget
  const pending = tiltFrames.get(el)
  if (pending) {
    pending.x = e.clientX
    pending.y = e.clientY
    return
  }
  const state = { raf: 0, x: e.clientX, y: e.clientY }
  state.raf = requestAnimationFrame(() => {
    tiltFrames.delete(el)
    const r = el.getBoundingClientRect()
    const px = (state.x - r.left) / r.width
    const py = (state.y - r.top) / r.height
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    if (!REDUCE_MOTION) {
      el.style.setProperty('--rx', `${((0.5 - py) * 6).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${((px - 0.5) * 8).toFixed(2)}deg`)
    }
  })
  tiltFrames.set(el, state)
}

function onTiltEnd(e: ReactPointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const pending = tiltFrames.get(el)
  if (pending) cancelAnimationFrame(pending.raf)
  tiltFrames.delete(el)
  el.style.setProperty('--rx', '0deg')
  el.style.setProperty('--ry', '0deg')
}

function SectionHead({ file, title, lede, id, children }: { file: string; title: string; lede?: string; id: string; children?: ReactNode }) {
  return (
    <div className="nx-sechead" data-reveal>
      <p className="nx-sechead__file" aria-hidden>
        <FileCode2 size={15} />
        {file}
      </p>
      <div className="nx-sechead__row">
        <div>
          <h2 id={id}>{title}</h2>
          {lede ? <p className="nx-lede">{lede}</p> : null}
        </div>
        {children}
      </div>
    </div>
  )
}

export function PortfolioPageV2() {
  const { t, i18n } = useTranslation()
  const resolved = (i18n.resolvedLanguage ?? i18n.language ?? 'pt').toLowerCase()
  const lng = resolved.startsWith('en') ? 'en' : 'pt'
  const copy = V2_COPY[lng]

  const { theme, toggleTheme } = useTheme()
  const { content } = usePortfolioContent(lng)
  const [filter, setFilter] = useState<string | null>(null)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [expandedXp, setExpandedXp] = useState<Record<string, boolean>>({})
  const progressRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)

  const spied = useScrollSpy(NAV_IDS, 'inicio')
  const activeSection = (spied as SectionId | null) ?? 'inicio'
  useScrollLock(activeProjectId !== null || paletteOpen)
  useReveal(`${lng}-${content.source}-${content.projects.length}-${filter ?? ''}`)

  useEffect(() => {
    document.documentElement.lang = lng === 'en' ? 'en' : 'pt-BR'
    setPageMeta(content.metaTitle, content.metaDescription)
  }, [lng, content.metaTitle, content.metaDescription])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* Pausa as animações contínuas da abertura quando ela sai da tela. */
  useEffect(() => {
    const hero = heroRef.current
    if (!hero || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([entry]) => {
      hero.classList.toggle('is-offscreen', !entry?.isIntersecting)
    })
    io.observe(hero)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        update()
      })
    }
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      progressRef.current?.style.setProperty('--p', String(max > 0 ? window.scrollY / max : 0))
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(id)
  }, [copied])

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content.links.email)
      setCopied(true)
    } catch {
      window.location.href = `mailto:${content.links.email}`
    }
  }, [content.links.email])

  const switchLang = useCallback((next: 'pt' | 'en') => setStoredLanguage(next), [])

  const skillGroups = useMemo(
    () =>
      (['frontend', 'backend', 'automation', 'other'] as const).map((key) => ({
        key,
        label: t(`skills.${key}`),
        items: splitList(
          {
            frontend: content.skills.frontendList,
            backend: content.skills.backendList,
            automation: content.skills.automationList,
            other: content.skills.otherList,
          }[key],
        ),
      })),
    [content.skills, t],
  )

  /* stack.json: Front-end, Back-end & dados, E-commerce & integrações, IA & automação, Cloud & deploy, UI/Design. */
  const stackGroups = useMemo(() => {
    const groups = skillGroups.map((g) => ({ id: g.key, label: g.label, items: g.items }))
    const design = content.showcaseCategories.filter((c) => c.id === 'design')
    const others = content.showcaseCategories.filter((c) => c.id !== 'design')
    return [...groups.slice(0, 3), ...others, ...groups.slice(3), ...design].filter((g) => g.items.length > 0)
  }, [skillGroups, content.showcaseCategories])

  const allTech = useMemo(
    () =>
      mergeMarqueeSkills(
        Array.from(new Set(skillGroups.flatMap((g) => g.items))),
        [
          ...content.showcaseCategories.filter((c) => c.id !== 'design').flatMap((c) => c.items),
          ...(content.showcaseCategories.some((c) => c.id === 'design') ? ['UI/Design'] : []),
        ],
      ),
    [skillGroups, content.showcaseCategories],
  )

  const rotatorWords = useMemo(() => {
    const preferred = skillGroups[0]?.items ?? []
    return Array.from(new Set([...preferred.filter((s) => !/^(html|css)$/i.test(s)), ...allTech])).slice(0, 8)
  }, [skillGroups, allTech])

  const projects = content.projects

  const techFilters = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) for (const l of p.languages) counts.set(l, (counts.get(l) ?? 0) + 1)
    return Array.from(counts.entries())
      .filter(([, n]) => n > 1)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
  }, [projects])

  const hasProfessional = useMemo(() => projects.some((p) => p.org), [projects])

  const visibleProjects = useMemo(() => {
    if (!filter) return projects
    if (filter === PRO_FILTER) return projects.filter((p) => p.org)
    return projects.filter((p) => p.languages.includes(filter))
  }, [projects, filter])

  const securityItems = useMemo(
    () => t('security.items', { returnObjects: true }) as SecurityItem[],
    [t],
  )

  const activeIndex = projects.findIndex((p) => p.id === activeProjectId)
  const activeProject = activeIndex >= 0 ? projects[activeIndex] : undefined

  const closeDrawer = useCallback(() => {
    setActiveProjectId((current) => {
      if (current) {
        requestAnimationFrame(() =>
          document.getElementById(`nx-project-${current}`)?.focus({ preventScroll: true }),
        )
      }
      return null
    })
  }, [])

  const stepProject = useCallback(
    (dir: 1 | -1) => {
      setActiveProjectId((current) => {
        const i = projects.findIndex((p) => p.id === current)
        if (i < 0 || projects.length === 0) return current
        return projects[(i + dir + projects.length) % projects.length].id
      })
    },
    [projects],
  )

  const cvDownloadName = useMemo(() => {
    const segment = content.links.cvPdf.split('/').pop()?.split('?')[0]
    return segment && segment.toLowerCase().endsWith('.pdf')
      ? decodeURIComponent(segment)
      : 'Otávio_Currículo.pdf'
  }, [content.links.cvPdf])

  const downloadCv = useCallback(() => {
    const a = document.createElement('a')
    a.href = content.links.cvPdf
    a.download = cvDownloadName
    a.click()
  }, [content.links.cvPdf, cvDownloadName])

  const commands = useMemo<Command[]>(() => {
    const open = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')
    return [
      ...SECTIONS.map((id) => ({
        id: `nav-${id}`,
        group: 'nav' as const,
        label: copy.nav[id],
        icon: SECTION_ICONS[id],
        run: () => scrollToId(id),
      })),
      ...projects.map((p) => ({
        id: `p-${p.id}`,
        group: 'projects' as const,
        label: p.name,
        hint: p.languages.slice(0, 3).join(', '),
        icon: FolderGit2,
        run: () => setActiveProjectId(p.id),
      })),
      { id: 'a-email', group: 'actions', label: copy.cmd.copyEmail, hint: content.links.email, icon: Copy, run: () => void copyEmail() },
      { id: 'a-cv', group: 'actions', label: copy.cmd.downloadCv, icon: Download, run: downloadCv },
      { id: 'a-theme', group: 'actions', label: copy.cmd.theme, icon: theme === 'dark' ? Sun : Moon, run: toggleTheme },
      { id: 'a-lang', group: 'actions', label: copy.cmd.lang, icon: Languages, run: () => switchLang(lng === 'pt' ? 'en' : 'pt') },
      { id: 'a-gh', group: 'actions', label: copy.cmd.github, icon: Github, run: () => open(content.links.github) },
      { id: 'a-in', group: 'actions', label: copy.cmd.linkedin, icon: Linkedin, run: () => open(content.links.linkedin) },
      ...(content.links.whatsapp
        ? [{ id: 'a-wa', group: 'actions' as const, label: copy.cmd.whatsapp, icon: MessageCircle, run: () => open(content.links.whatsapp) }]
        : []),
    ]
  }, [copy, projects, content.links, copyEmail, downloadCv, theme, toggleTheme, switchLang, lng])

  const terminalSteps = useMemo<TerminalStep[]>(
    () => [
      {
        cmd: 'whoami',
        output: (
          <>
            <p className="nx-term__strong">{FULL_NAME}</p>
            <p className="syn-muted">
              {content.heroRole}, {copy.place}
            </p>
          </>
        ),
      },
      {
        cmd: lng === 'en' ? 'cat about.md' : 'cat sobre.md',
        output: <p>{content.aboutText}</p>,
      },
      {
        cmd: lng === 'en' ? 'ls projects/' : 'ls projetos/',
        output: (
          <ul className="nx-term__ls">
            {projects.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`syn-${techColor(p.name)}`}
                  onClick={() => setActiveProjectId(p.id)}
                  aria-label={`${copy.openProject}: ${p.name}`}
                >
                  {p.org ? p.id : p.name.replace(/\s+/g, '')}/
                </button>
              </li>
            ))}
          </ul>
        ),
      },
      {
        cmd: 'echo $STATUS',
        output: (
          <p className="nx-term__status">
            <span className="nx-pulse" aria-hidden /> {content.heroBadge}
          </p>
        ),
      },
    ],
    [content.heroRole, content.aboutText, content.heroBadge, projects, copy, lng],
  )

  const year = new Date().getFullYear()

  return (
    <div className="nx">
      <a className="nx-skip" href="#conteudo">
        {t('a11y.skipToContent')}
      </a>

      <header className="nx-header">
        <div className="nx-header__bar">
          <a className="nx-logo" href="#inicio" aria-label={FULL_NAME}>
            <span className="syn-muted">&lt;</span>
            <span className="syn-blue">otavio</span>
            <span className="syn-muted">.</span>
            <span className="syn-purple">dev</span>
            <span className="syn-muted"> /&gt;</span>
          </a>

          <nav className="nx-tabs" aria-label={t('nav.ariaMain')}>
            {NAV_IDS.map((id) => (
              <a key={id} href={`#${id}`} aria-current={activeSection === id ? 'true' : undefined}>
                <span className={`nx-tabs__dot syn-bg-${techColor(id)}`} aria-hidden />
                <span className="nx-tabs__file">{copy.files[id]}</span>
                <span className="sr-only">{copy.nav[id]}</span>
              </a>
            ))}
          </nav>

          <div className="nx-tools">
            <button type="button" className="nx-search" onClick={() => setPaletteOpen(true)}>
              <Search size={15} aria-hidden />
              <span className="nx-search__label">{copy.search}</span>
              <kbd aria-hidden>Ctrl K</kbd>
            </button>
            <div className="nx-seg" role="group" aria-label={t('header.langGroup')}>
              {(['pt', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={lng === l}
                  aria-label={l === 'pt' ? t('header.langPt') : t('header.langEn')}
                  onClick={() => switchLang(l)}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="nx-icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('header.themeLight') : t('header.themeDark')}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
        <div ref={progressRef} className="nx-progress" aria-hidden />
      </header>

      <main id="conteudo" tabIndex={-1}>
        {/* Abertura */}
        <section ref={heroRef} id="inicio" className="nx-hero" aria-labelledby="nx-hero-title">
          <DotGrid />
          <div className="nx-aurora" aria-hidden />
          <div className="nx-hero__inner">
            <div className="nx-hero__text">
              <p className="nx-hero__hello nx-enter" style={{ '--i': 0 } as CSSProperties}>
                <span className="syn-muted">{'//'}</span> {content.heroRole}, {copy.place}
              </p>
              <h1 id="nx-hero-title" className="nx-hero__name nx-enter" style={{ '--i': 1 } as CSSProperties}>
                <span className="nx-hero__name-text">{FULL_NAME}</span>
              </h1>
              <p className="nx-hero__build nx-enter" style={{ '--i': 2 } as CSSProperties}>
                <span className="syn-purple">const</span> <span className="syn-blue">stack</span>{' '}
                <span className="syn-muted">=</span> <span className="syn-muted">{copy.buildWith}</span>{' '}
                <TypeRotator words={rotatorWords} />
              </p>
              <div className="nx-hero__actions nx-enter" style={{ '--i': 3 } as CSSProperties}>
                <a className="nx-btn nx-btn--glow" href="#projetos">
                  {copy.seeProjects}
                </a>
                <a className="nx-btn" href={content.links.cvPdf} download={cvDownloadName}>
                  <Download size={17} aria-hidden />
                  {copy.downloadCv}
                </a>
              </div>
              <div className="nx-hero__social nx-enter" style={{ '--i': 4 } as CSSProperties}>
                <a className="nx-icon-btn" href={content.links.github} target="_blank" rel="noreferrer noopener" aria-label="GitHub">
                  <Github size={19} />
                </a>
                <a className="nx-icon-btn" href={content.links.linkedin} target="_blank" rel="noreferrer noopener" aria-label="LinkedIn">
                  <Linkedin size={19} />
                </a>
                <a className="nx-icon-btn" href={`mailto:${content.links.email}`} aria-label={t('contact.email')}>
                  <Mail size={19} />
                </a>
              </div>
            </div>

            <div className="nx-hero__term nx-enter" style={{ '--i': 2 } as CSSProperties}>
              <Terminal
                key={lng}
                steps={terminalSteps}
                title="otavio@dev: ~"
                label={copy.terminalLabel}
                skipLabel={copy.skipAnimation}
              />
            </div>
          </div>

          {allTech.length > 0 ? (
            <div className="nx-marquee" aria-hidden>
              <div className="nx-marquee__track">
                {[0, 1].map((n) => (
                  <ul key={n}>
                    {allTech.map((tech) => (
                      <li key={`${n}-${tech}`} className={`syn-${techColor(tech)}`}>
                        {tech}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Projetos */}
        <section id="projetos" className="nx-section" aria-labelledby="nx-projects-title">
          <SectionHead id="nx-projects-title" file={copy.files.projetos} title={copy.projectsTitle} lede={copy.projectsLede}>
            {techFilters.length > 0 ? (
              <div className="nx-filters" role="group" aria-label={copy.filterLabel}>
                <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)}>
                  {copy.all}
                </button>
                {hasProfessional ? (
                  <button
                    type="button"
                    aria-pressed={filter === PRO_FILTER}
                    onClick={() => setFilter((f) => (f === PRO_FILTER ? null : PRO_FILTER))}
                  >
                    {copy.professional}
                  </button>
                ) : null}
                {techFilters.map(([tech]) => (
                  <button
                    key={tech}
                    type="button"
                    aria-pressed={filter === tech}
                    onClick={() => setFilter((f) => (f === tech ? null : tech))}
                  >
                    {tech}
                  </button>
                ))}
              </div>
            ) : null}
          </SectionHead>

          <div className="nx-projects" aria-live="polite">
            {visibleProjects.length === 0 ? <p className="nx-empty">{copy.noProjects}</p> : null}
            {visibleProjects.map((p, i) => (
              <article
                key={p.id}
                className={`nx-card${!filter && i === 0 ? ' nx-card--wide' : ''}`}
                onPointerMove={onTilt}
                onPointerLeave={onTiltEnd}
                data-reveal
                style={{ '--delay': `${(i % 2) * 90}ms` } as CSSProperties}
              >
                <button
                  id={`nx-project-${p.id}`}
                  type="button"
                  className="nx-card__open"
                  aria-haspopup="dialog"
                  onClick={() => setActiveProjectId(p.id)}
                >
                  <span className="nx-card__chrome" aria-hidden>
                    <i />
                    <i />
                    <i />
                    <span>{p.site || p.github ? shortUrl(p.site || p.github) : `${p.org ? `${p.org.toLowerCase()}/` : ''}${p.id}`}</span>
                  </span>
                  <span className="nx-card__media">
                    {p.image.trim() ? (
                      <img
                        src={p.image}
                        alt={p.imageAlt}
                        width={1200}
                        height={750}
                        loading="lazy"
                        decoding="async"
                        onError={onProjectImageError}
                      />
                    ) : (
                      <ProjectPlaceholder project={p} accessLabel={copy.internalAccess} />
                    )}
                  </span>
                  <span className="nx-card__body">
                    {p.org ? (
                      <span className={`nx-badge${p.internal ? ' nx-badge--internal' : ''}`}>
                        <Briefcase size={13} aria-hidden />
                        {p.internal ? copy.internalBadge : copy.proBadge} · {p.org}
                      </span>
                    ) : null}
                    <span className="nx-card__name">{p.name}</span>
                    <span className="nx-card__desc">{p.desc}</span>
                  </span>
                </button>
                <div className="nx-card__foot">
                  <ul className="nx-card__tags">
                    {p.languages.map((lang) => (
                      <li key={lang} className={`nx-tag syn-${techColor(lang)}`}>
                        {lang}
                      </li>
                    ))}
                  </ul>
                  {p.site.trim() ? (
                    <a className="nx-card__visit" href={p.site} target="_blank" rel="noreferrer noopener">
                      {copy.visit}
                      <span className="sr-only">: {p.name}</span>
                      <ArrowUpRight size={16} aria-hidden />
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>

          <a className="nx-textlink nx-more" href={content.links.github} target="_blank" rel="noreferrer noopener">
            <Github size={17} aria-hidden />
            {t('projects.moreGithub')}
            <ArrowUpRight size={16} aria-hidden />
          </a>
        </section>

        {/* Carreira */}
        <section id="experiencia" className="nx-section" aria-labelledby="nx-xp-title">
          <SectionHead id="nx-xp-title" file={copy.files.experiencia} title={copy.xpTitle} lede={copy.xpLede} />

          <ol className="nx-gitlog" data-reveal>
            {content.experiences.map((exp) => {
              const open = expandedXp[exp.id] ?? false
              const items = open ? exp.items : exp.items.slice(0, XP_VISIBLE)
              const hidden = exp.items.length - XP_VISIBLE
              const current = isCurrent(exp.period)
              return (
                <li key={exp.id} className={`nx-commit${current ? ' is-head' : ''}`}>
                  <span className="nx-commit__node" aria-hidden>
                    <GitCommitHorizontal size={18} />
                  </span>
                  <p className="nx-commit__meta">
                    <span className="syn-yellow">commit {fakeCommit(exp.id)}</span>
                    {current ? (
                      <span className="nx-commit__ref">
                        HEAD <span className="syn-muted">-&gt;</span> {copy.current}
                      </span>
                    ) : null}
                    <span className="nx-commit__date">{exp.period}</span>
                  </p>
                  <h3 className="nx-commit__title">
                    {exp.role} <span className="syn-muted">@</span>{' '}
                    <span className="syn-cyan">{exp.company}</span>
                  </h3>
                  <ul className="nx-commit__diff" id={`nx-xp-${exp.id}`}>
                    {items.map((line) => (
                      <li key={line}>
                        <span className="syn-green" aria-hidden>
                          +
                        </span>{' '}
                        {line}
                      </li>
                    ))}
                  </ul>
                  {hidden > 0 ? (
                    <button
                      type="button"
                      className="nx-textlink nx-textlink--btn"
                      aria-expanded={open}
                      aria-controls={`nx-xp-${exp.id}`}
                      onClick={() => setExpandedXp((s) => ({ ...s, [exp.id]: !open }))}
                    >
                      {open ? copy.showLess : copy.showMore(hidden)}
                    </button>
                  ) : null}
                </li>
              )
            })}
            <li className="nx-commit nx-commit--edu">
              <span className="nx-commit__node" aria-hidden>
                <GitCommitHorizontal size={18} />
              </span>
              <p className="nx-commit__meta">
                <span className="syn-yellow">tag</span>
                <span className="nx-commit__ref nx-commit__ref--tag">{copy.eduTitle}</span>
              </p>
              <h3 className="nx-commit__title">
                {content.education.degree} <span className="syn-muted">@</span>{' '}
                <span className="syn-cyan">{content.education.school}</span>
              </h3>
              <p className="nx-commit__status">
                <Check size={15} strokeWidth={3} aria-hidden /> {content.education.status}
              </p>
              <p className="nx-commit__lang">
                <Languages size={15} aria-hidden /> {t('education.languages')}
              </p>
            </li>
          </ol>
        </section>

        {/* Stack */}
        <section id="skills" className="nx-section" aria-labelledby="nx-skills-title">
          <SectionHead id="nx-skills-title" file={copy.files.skills} title={copy.stackTitle} lede={copy.stackLede} />

          <div className="nx-editors">
            <div className="nx-editor" data-reveal onPointerMove={onTilt} onPointerLeave={onTiltEnd}>
              <div className="nx-editor__tab" aria-hidden>
                <FileCode2 size={14} /> {copy.files.skills}
              </div>
              <dl className="nx-code">
                <div className="nx-code__line" aria-hidden>
                  <span className="syn-muted">{'{'}</span>
                </div>
                {stackGroups.map(
                  (g, gi, arr) => (
                    <div key={g.id} className="nx-code__line nx-code__line--indent" style={{ '--i': gi + 1 } as CSSProperties}>
                      <dt>
                        <span className="syn-blue">"{g.label}"</span>
                        <span className="syn-muted">: </span>
                      </dt>
                      <dd>
                        <span className="syn-muted" aria-hidden>
                          [
                        </span>
                        {g.items.map((item, ii) => (
                          <span key={item}>
                            <span className="syn-green">"{item}"</span>
                            {ii < g.items.length - 1 ? <span className="syn-muted">, </span> : null}
                          </span>
                        ))}
                        <span className="syn-muted" aria-hidden>
                          ]{gi < arr.length - 1 ? ',' : ''}
                        </span>
                      </dd>
                    </div>
                  ),
                )}
                <div className="nx-code__line" aria-hidden>
                  <span className="syn-muted">{'}'}</span>
                </div>
              </dl>
            </div>

            <div className="nx-editor" data-reveal style={{ '--delay': '120ms' } as CSSProperties} onPointerMove={onTilt} onPointerLeave={onTiltEnd}>
              <div className="nx-editor__tab" aria-hidden>
                <FileCode2 size={14} /> README.md
              </div>
              <div className="nx-md">
                <h3>
                  <span className="syn-purple" aria-hidden>
                    #{' '}
                  </span>
                  {t('competencies.title')}
                </h3>
                <ul>
                  {content.competencies.map((item) => (
                    <li key={item}>
                      <span className="nx-md__check" aria-hidden>
                        <Check size={12} strokeWidth={3} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <h3>
                  <span className="syn-purple" aria-hidden>
                    #{' '}
                  </span>
                  {t('highlights.title')}
                </h3>
                <ul>
                  {content.highlights.map((item) => (
                    <li key={item}>
                      <span className="syn-orange" aria-hidden>
                        ★
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Segurança */}
        <section id="seguranca" className="nx-section" aria-labelledby="nx-security-title">
          <SectionHead
            id="nx-security-title"
            file={copy.files.seguranca}
            title={t('security.title')}
            lede={t('security.lede')}
          />

          <div className="nx-editor nx-editor--wide" data-reveal onPointerMove={onTilt} onPointerLeave={onTiltEnd}>
            <div className="nx-editor__tab" aria-hidden>
              <FileCode2 size={14} /> {copy.files.seguranca}
            </div>
            <div className="nx-md nx-md--security">
              <ul>
                {securityItems.map((item) => (
                  <li key={item.title}>
                    <span className="nx-md__check" aria-hidden>
                      <ShieldCheck size={12} strokeWidth={3} />
                    </span>
                    <span>
                      <strong className="nx-md__title">{item.title}</strong>
                      <span className="syn-muted"> — </span>
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Contato */}
        <section id="contato" className="nx-section nx-contact" aria-labelledby="nx-contact-title">
          <SectionHead id="nx-contact-title" file={copy.files.contato} title={copy.contactTitle} lede={copy.contactLede} />

          <div className="nx-shell" data-reveal>
            <div className="nx-term__bar">
              <span className="nx-term__dots" aria-hidden>
                <i />
                <i />
                <i />
              </span>
              <span className="nx-term__title">
                <TerminalIcon size={14} aria-hidden /> {copy.files.contato}
              </span>
            </div>
            <ul className="nx-shell__list">
              <li>
                <a href={`mailto:${content.links.email}`}>
                  <span className="nx-shell__cmd">
                    <span className="syn-green">$</span> <span className="syn-blue">mail</span> {content.links.email}
                  </span>
                  <Mail size={18} aria-hidden />
                </a>
                <button type="button" className="nx-shell__copy" onClick={copyEmail}>
                  {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                  {copied ? copy.copied : copy.copy}
                </button>
              </li>
              {content.links.whatsapp ? (
                <li>
                  <a href={content.links.whatsapp} target="_blank" rel="noreferrer noopener">
                    <span className="nx-shell__cmd">
                      <span className="syn-green">$</span> <span className="syn-blue">whatsapp</span>{' '}
                      {content.links.phoneDisplay}
                    </span>
                    <MessageCircle size={18} aria-hidden />
                  </a>
                </li>
              ) : null}
              <li>
                <a href={content.links.linkedin} target="_blank" rel="noreferrer noopener">
                  <span className="nx-shell__cmd">
                    <span className="syn-green">$</span> <span className="syn-blue">open</span>{' '}
                    {shortUrl(content.links.linkedin)}
                  </span>
                  <Linkedin size={18} aria-hidden />
                </a>
              </li>
              <li>
                <a href={content.links.github} target="_blank" rel="noreferrer noopener">
                  <span className="nx-shell__cmd">
                    <span className="syn-green">$</span> <span className="syn-blue">open</span>{' '}
                    {shortUrl(content.links.github)}
                  </span>
                  <Github size={18} aria-hidden />
                </a>
              </li>
              <li>
                <a href={content.links.cvPdf} download={cvDownloadName}>
                  <span className="nx-shell__cmd">
                    <span className="syn-green">$</span> <span className="syn-blue">curl</span>{' '}
                    <span className="syn-orange">-O</span> {cvDownloadName}
                  </span>
                  <Download size={18} aria-hidden />
                </a>
              </li>
            </ul>
            <span className="sr-only" aria-live="polite">
              {copied ? copy.copied : ''}
            </span>
          </div>
        </section>
      </main>

      <footer className="nx-footer">
        <span>
          © {year} {FULL_NAME}
        </span>
        <span>{t('footer.built')}</span>
      </footer>

      <CommandPalette open={paletteOpen} commands={commands} copy={copy} onClose={() => setPaletteOpen(false)} />

      {activeProject ? (
        <ProjectDrawer
          project={activeProject}
          index={activeIndex}
          total={projects.length}
          fallbackGithub={content.links.github}
          copy={copy}
          onClose={closeDrawer}
          onStep={stepProject}
        />
      ) : null}
    </div>
  )
}
