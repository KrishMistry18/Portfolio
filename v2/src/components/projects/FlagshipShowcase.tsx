import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { FormattedText } from '../ui/FormattedText';
import { SmartImage } from '../ui/SmartImage';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import type { ProjectEntry } from '../../types/profile';

interface FlagshipShowcaseProps {
  projects: ProjectEntry[];
}

function DemoAvailabilityNotice({ project }: { project: ProjectEntry }) {
  if (project.demoStatus === 'live' && project.liveUrl) {
    return (
      <a
        href={project.liveUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="v2-btn v2-btn-secondary"
      >
        <span>Live Demo</span>
        <span aria-hidden="true">↗</span>
      </a>
    );
  }
  if (project.demoStatusNote) {
    return <span className="v2-demo-status-pill">{project.demoStatusNote}</span>;
  }
  return null;
}

export function FlagshipShowcase({ projects }: FlagshipShowcaseProps) {
  const nightwatch = projects.find((p) => p.slug === 'nightwatch');
  const pair = projects.filter(
    (p) => p.slug === 'impactglobe' || p.slug === 'hemisphere'
  );
  const symphonix = projects.find((p) => p.slug === 'symphonix');

  return (
    <div className="v2-flagship-stack">
      {nightwatch ? (
        <article
          className="v2-flagship-primary"
          aria-labelledby="flagship-nightwatch-title"
        >
          <div className="v2-flagship-primary-grid">
            <div className="v2-flagship-copy">
              <div className="v2-flagship-eyebrow-row">
                <span className="v2-eyebrow" style={{ margin: 0 }}>
                  PRIMARY FLAGSHIP · DATA ENGINEERING
                </span>
                <div className="v2-tag-row">
                  <Badge tone="success">Completed</Badge>
                  {nightwatch.periodLabel ? (
                    <Badge tone="neutral">{nightwatch.periodLabel}</Badge>
                  ) : null}
                </div>
              </div>

              <h3 id="flagship-nightwatch-title" className="v2-flagship-title">
                {nightwatch.name} — {nightwatch.fullTitle}
              </h3>

              <p className="v2-flagship-lead">{nightwatch.description}</p>

              <ul className="v2-plain-list v2-flagship-summary-list">
                <li>
                  Streaming SQLite WAL deduplication pipeline with deterministic
                  conditional UPSERT across noisy RAN telemetry feeds.
                </li>
                <li>
                  Read-only 14-endpoint FastAPI REST service paired with a typed
                  React NOC console and independent verification suite.
                </li>
              </ul>

              {nightwatch.caseStudy?.metrics?.length ? (
                <dl
                  className="v2-flagship-metrics"
                  aria-label="NIGHTWATCH verified engineering metrics"
                >
                  {nightwatch.caseStudy.metrics.slice(0, 4).map((m) => (
                    <div key={m.label} className="v2-flagship-metric-item">
                      <dt className="v2-meta-label">{m.label}</dt>
                      <dd className="v2-flagship-metric-val">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              <div className="v2-tag-row" aria-label="NIGHTWATCH technologies">
                {nightwatch.technologies.map((tech) => (
                  <Badge key={tech} tone="primary">
                    {tech}
                  </Badge>
                ))}
              </div>

              <div className="v2-flagship-actions">
                <a
                  href={`#/work/${nightwatch.slug}`}
                  data-case-study-trigger={nightwatch.slug}
                  className="v2-btn v2-btn-primary"
                >
                  <span>View Case Study</span>
                  <span aria-hidden="true">→</span>
                </a>
                <DemoAvailabilityNotice project={nightwatch} />
              </div>

              <p className="v2-muted" style={{ fontSize: '0.8rem' }}>
                Source code currently unavailable.
              </p>
            </div>

            <div className="v2-flagship-visual">
              {nightwatch.caseStudy?.architecture ? (
                <ArchitectureDiagram
                  projectName={nightwatch.name}
                  architecture={nightwatch.caseStudy.architecture}
                  compact
                />
              ) : null}
            </div>
          </div>
        </article>
      ) : null}

      {pair.length > 0 ? (
        <div className="v2-flagship-pair">
          {pair.map((project, idx) => (
            <Card key={project.slug} elevated className="v2-flagship-pair-card">
              <div className="v2-project-thumb v2-flagship-thumb">
                {project.imagePath ? (
                  <SmartImage
                    src={project.imagePath}
                    optimizedSrc={project.optimizedImagePath}
                    alt={`${project.name} genuine application screenshot showing ${project.fullTitle ?? project.description}`}
                    width={1280}
                    height={640}
                    loading="lazy"
                    className="v2-project-img"
                  />
                ) : null}
              </div>

              <div className="v2-flagship-eyebrow-row">
                <span className="v2-eyebrow" style={{ margin: 0 }}>
                  FLAGSHIP 0{idx + 2} · {project.category.toUpperCase()}
                </span>
                <div className="v2-tag-row">
                  <Badge tone="success">Completed</Badge>
                  {project.periodLabel ? (
                    <Badge tone="neutral">{project.periodLabel}</Badge>
                  ) : null}
                </div>
              </div>

              <div>
                <h3 className="v2-flagship-sub-title">{project.name}</h3>
                {project.fullTitle ? (
                  <p className="v2-card-sub">{project.fullTitle}</p>
                ) : null}
              </div>

              <p className="v2-muted">{project.description}</p>

              <ul className="v2-plain-list">
                {project.highlights.map((h) => (
                  <li key={h}>
                    <FormattedText text={h} />
                  </li>
                ))}
              </ul>

              <div className="v2-tag-row">
                {project.technologies.map((tech) => (
                  <Badge key={tech} tone="primary">
                    {tech}
                  </Badge>
                ))}
              </div>

              <div className="v2-flagship-actions" style={{ marginTop: 'auto' }}>
                <a
                  href={`#/work/${project.slug}`}
                  data-case-study-trigger={project.slug}
                  className="v2-btn v2-btn-primary"
                >
                  <span>View Case Study</span>
                  <span aria-hidden="true">→</span>
                </a>
                {project.repoAccess === 'public' && project.repoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v2-btn v2-btn-secondary"
                  >
                    <span>GitHub</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
                <DemoAvailabilityNotice project={project} />
              </div>

              {project.repoAccess === 'suppressed' ? (
                <p className="v2-muted" style={{ fontSize: '0.78rem' }}>
                  Source code currently unavailable.
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      ) : null}

      {symphonix ? (
        <article
          className="v2-flagship-strip"
          aria-labelledby="flagship-symphonix-title"
        >
          <div className="v2-flagship-strip-body">
            <div className="v2-flagship-eyebrow-row">
              <span className="v2-eyebrow" style={{ margin: 0 }}>
                FLAGSHIP 04 · IN DEVELOPMENT
              </span>
              <div className="v2-tag-row">
                <Badge tone="secondary">In Development</Badge>
                {symphonix.periodLabel ? (
                  <Badge tone="neutral">{symphonix.periodLabel}</Badge>
                ) : null}
              </div>
            </div>

            <h3 id="flagship-symphonix-title" className="v2-flagship-sub-title">
              {symphonix.fullTitle ?? symphonix.name}
            </h3>

            <p className="v2-muted" style={{ maxWidth: '72ch' }}>
              {symphonix.subtitle}. Combines governance gates, single-GPU memory
              admission, and cryptographic audit logging ahead of model execution.
            </p>

            <div className="v2-tag-row">
              {symphonix.technologies.map((tech) => (
                <Badge key={tech} tone="primary">
                  {tech}
                </Badge>
              ))}
            </div>
          </div>

          <div className="v2-flagship-strip-actions">
            <a
              href={`#/work/${symphonix.slug}`}
              data-case-study-trigger={symphonix.slug}
              className="v2-btn v2-btn-primary"
            >
              <span>View Engineering Brief</span>
              <span aria-hidden="true">→</span>
            </a>
            <a href="#engineering-focus" className="v2-btn v2-btn-secondary">
              <span>Current Spotlight ↓</span>
            </a>
          </div>
        </article>
      ) : null}
    </div>
  );
}
