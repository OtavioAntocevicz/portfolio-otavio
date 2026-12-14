import type { ProjectView } from '../../types/cms.ts'

type Props = {
  project: ProjectView
  /** Texto do campo "access" (ex.: "interno" / "internal"). */
  accessLabel: string
}

/** "Print" para projetos sem imagem pública: um trecho de código com os dados do projeto. */
export function ProjectPlaceholder({ project, accessLabel }: Props) {
  const stack = project.languages.slice(0, 3)
  return (
    <span className="nx-ph" aria-hidden>
      <span className="nx-ph__line">
        <span className="syn-muted">{'// '}</span>
        <span className="syn-muted">{project.org ? `${project.org.toLowerCase()}/` : ''}{project.id}.ts</span>
      </span>
      <span className="nx-ph__line">
        <span className="syn-purple">export const</span> <span className="syn-blue">project</span>{' '}
        <span className="syn-muted">=</span> <span className="syn-muted">{'{'}</span>
      </span>
      <span className="nx-ph__line nx-ph__line--in">
        <span className="syn-cyan">name</span>
        <span className="syn-muted">: </span>
        <span className="syn-green">"{project.name}"</span>
        <span className="syn-muted">,</span>
      </span>
      {project.org ? (
        <span className="nx-ph__line nx-ph__line--in">
          <span className="syn-cyan">org</span>
          <span className="syn-muted">: </span>
          <span className="syn-green">"{project.org}"</span>
          <span className="syn-muted">,</span>
        </span>
      ) : null}
      {project.internal ? (
        <span className="nx-ph__line nx-ph__line--in">
          <span className="syn-cyan">access</span>
          <span className="syn-muted">: </span>
          <span className="syn-orange">"{accessLabel}"</span>
          <span className="syn-muted">,</span>
        </span>
      ) : null}
      <span className="nx-ph__line nx-ph__line--in">
        <span className="syn-cyan">stack</span>
        <span className="syn-muted">: [</span>
        {stack.map((s, i) => (
          <span key={s}>
            <span className="syn-green">"{s}"</span>
            {i < stack.length - 1 ? <span className="syn-muted">, </span> : null}
          </span>
        ))}
        <span className="syn-muted">],</span>
      </span>
      <span className="nx-ph__line">
        <span className="syn-muted">{'}'}</span>
        <span className="nx-caret nx-caret--blink" />
      </span>
    </span>
  )
}
