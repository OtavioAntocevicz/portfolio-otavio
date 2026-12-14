import { ArrowLeft, ArrowRight, ArrowUpRight, Briefcase, Github, Lock, X } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { ProjectView } from '../../types/cms.ts'
import { onProjectImageError } from '../portfolio/projectImage.ts'
import type { V2Copy } from './copy.ts'
import { ProjectPlaceholder } from './ProjectPlaceholder.tsx'

type Props = {
  project: ProjectView
  index: number
  total: number
  fallbackGithub: string
  copy: V2Copy
  onClose: () => void
  onStep: (dir: 1 | -1) => void
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function ProjectDrawer({ project, index, total, fallbackGithub, copy, onClose, onStep }: Props) {
  const { t } = useTranslation()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onStep])

  useEffect(() => {
    panelRef.current?.querySelector('.nx-drawer__scroll')?.scrollTo({ top: 0 })
  }, [project.id])

  const trapFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  /* Projetos profissionais (JCE) não caem no GitHub do perfil: só mostram o que existir de fato. */
  const github = project.github.trim() || (project.org ? '' : fallbackGithub)
  const site = project.site.trim()
  const image = project.image.trim()

  return (
    <>
      <div className="nx-drawer__backdrop" aria-hidden onClick={onClose} />
      <div
        ref={panelRef}
        className="nx-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nx-drawer-title"
        onKeyDown={trapFocus}
      >
        <div className="nx-drawer__bar">
          <span className="nx-mono">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <div className="nx-drawer__nav">
            <button type="button" className="nx-icon-btn" onClick={() => onStep(-1)} aria-label={copy.prev}>
              <ArrowLeft size={18} />
            </button>
            <button type="button" className="nx-icon-btn" onClick={() => onStep(1)} aria-label={copy.next}>
              <ArrowRight size={18} />
            </button>
            <button
              ref={closeRef}
              type="button"
              className="nx-icon-btn"
              onClick={onClose}
              aria-label={t('projects.modal.close')}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="nx-drawer__scroll">
          <div className="nx-drawer__media">
            {image ? (
              <img
                key={project.id}
                src={image}
                alt={project.imageAlt}
                width={1200}
                height={750}
                decoding="async"
                onError={onProjectImageError}
              />
            ) : (
              <ProjectPlaceholder key={project.id} project={project} accessLabel={copy.internalAccess} />
            )}
          </div>

          <div className="nx-drawer__body">
            {project.org ? (
              <p className={`nx-badge${project.internal ? ' nx-badge--internal' : ''}`}>
                <Briefcase size={13} aria-hidden />
                {project.internal ? copy.internalBadge : copy.proBadge} · {project.org}
              </p>
            ) : null}
            <h2 id="nx-drawer-title" className="nx-drawer__title">
              {project.name}
            </h2>
            <p className="nx-drawer__desc">{project.desc}</p>

            {site || github ? (
              <div className="nx-drawer__links">
                {site ? (
                  <a className="nx-btn nx-btn--primary" href={site} target="_blank" rel="noreferrer noopener">
                    {t('projects.modal.linkSite')}
                    <ArrowUpRight size={16} aria-hidden />
                  </a>
                ) : null}
                {github ? (
                  <a className="nx-btn" href={github} target="_blank" rel="noreferrer noopener">
                    <Github size={16} aria-hidden />
                    {t('projects.modal.linkGithub')}
                  </a>
                ) : null}
              </div>
            ) : project.internal ? (
              <p className="nx-drawer__note">
                <Lock size={15} aria-hidden />
                {copy.internalNote}
              </p>
            ) : null}

            <h3 className="nx-label">{t('projects.modal.languages')}</h3>
            <ul className="nx-tags">
              {project.languages.map((lang) => (
                <li key={lang} className="nx-tag">
                  {lang}
                </li>
              ))}
            </ul>

            {project.inspiration.trim() ? (
              <>
                <h3 className="nx-label">{t('projects.modal.inspiration')}</h3>
                <p className="nx-drawer__inspiration">{project.inspiration}</p>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </>
  )
}
