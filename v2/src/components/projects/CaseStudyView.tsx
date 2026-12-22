import './CaseStudyView.css';
import { useEffect, useRef } from 'react';
import defaultCaseStudies from '../../data/public-case-studies.generated.json' with { type: 'json' };
import { profileData } from '../../data/profile';
import type { ProjectCaseStudy, ProjectEntry } from '../../types/profile';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { FormattedText } from '../ui/FormattedText';
import { SmartImage } from '../ui/SmartImage';
import { ArchitectureDiagram } from './ArchitectureDiagram';

interface CaseStudyViewProps {
  project: ProjectEntry;
  caseStudies?: Record<string, ProjectCaseStudy>;
  onBackToWork: (returnToSlug?: string) => void;
}

export function CaseStudyView({
  project,
  caseStudies,
  onBackToWork,
}: CaseStudyViewProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const allProjects = profileData.projects;
  const idx = allProjects.findIndex((p) => p.slug === project.slug);
  const prevProject = idx > 0 ? allProjects[idx - 1] : null;
  const nextProject =
    idx >= 0 && idx < allProjects.length - 1 ? allProjects[idx + 1] : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    headingRef.current?.focus();
  }, [project.slug]);

  const allStudies =
    caseStudies ?? (defaultCaseStudies as unknown as Record<string, ProjectCaseStudy>);
  const caseStudy = allStudies[project.slug] ?? project.caseStudy;
  const isInDev = project.status === 'in-development';
  const headingTitle =
    project.fullTitle && project.fullTitle.startsWith(project.name)
      ? project.fullTitle
      : `${project.name}${project.fullTitle ? ` — ${project.fullTitle}` : ''}`;

  return (
    <article
      className="v2-section v2-case-study"
      aria-labelledby="case-study-heading"
    >
      <div className="v2-container">
        <div className="v2-case-nav-top">
          <button
            type="button"
            className="v2-btn v2-btn-secondary"
            onClick={() => onBackToWork(project.slug)}
          >
            <span aria-hidden="true">←</span>
            <span>Back to Work</span>
          </button>

          <span className="v2-eyebrow" style={{ margin: 0 }}>
            / CASE STUDY · {project.category.toUpperCase()}
          </span>
        </div>

        <header className="v2-case-header">
          <div className="v2-tag-row" style={{ marginBottom: '0.85rem' }}>
            <Badge tone={isInDev ? 'secondary' : 'success'}>
              {isInDev ? 'In Development' : 'Completed'}
            </Badge>
            {project.featured ? <Badge tone="primary">Flagship</Badge> : null}
            {project.periodLabel ? (
              <Badge tone="neutral">{project.periodLabel}</Badge>
            ) : null}
          </div>

          <h1
            id="case-study-heading"
            ref={headingRef}
            tabIndex={-1}
            className="v2-case-title"
          >
            {headingTitle}
          </h1>

          <p className="v2-case-subtitle">
            {project.subtitle ?? project.description}
          </p>

          <div className="v2-flagship-actions" style={{ marginTop: '1.25rem' }}>
            {project.repoAccess === 'public' && project.repoUrl ? (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn v2-btn-primary"
              >
                <span>GitHub Repository</span>
                <span aria-hidden="true">↗</span>
              </a>
            ) : null}

            {project.demoStatus === 'live' && project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn v2-btn-secondary"
              >
                <span>Open Live Demo</span>
                <span aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>

          {project.demoStatus !== 'live' && project.demoStatusNote ? (
            <p className="v2-case-notice" role="note">
              {project.demoStatusNote}
            </p>
          ) : null}

          {project.repoAccess === 'suppressed' ? (
            <p className="v2-case-notice" role="note">
              Source code currently unavailable.
            </p>
          ) : null}
        </header>

        {project.imagePath ? (
          <div className="v2-case-hero-media">
            <SmartImage
              src={project.imagePath}
              optimizedSrc={project.optimizedImagePath}
              alt={`${project.name} genuine application screenshot`}
              width={1280}
              height={640}
              loading="eager"
              fetchPriority="high"
              className="v2-project-img"
            />
          </div>
        ) : null}

        {caseStudy?.metrics && caseStudy.metrics.length > 0 ? (
          <section aria-labelledby="case-metrics-heading" className="v2-case-block">
            <h2 id="case-metrics-heading" className="v2-subsection-title">
              Verified Engineering Metrics
            </h2>
            <div className="v2-case-metrics-grid">
              {caseStudy.metrics.map((metric) => (
                <Card key={metric.label} elevated>
                  <dl className="v2-stat-dl">
                    <dt className="v2-meta-label">{metric.label}</dt>
                    <dd className="v2-stat-val" style={{ margin: '0.2rem 0' }}>
                      {metric.value}
                    </dd>
                    <dd className="v2-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                      <FormattedText text={metric.context} />
                    </dd>
                  </dl>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        <div className="v2-case-two-col">
          <Card>
            <h2 className="v2-card-title">Project Overview</h2>
            <p className="v2-muted">
              <FormattedText text={caseStudy?.overview ?? project.description} />
            </p>
            {caseStudy?.problemStatement ? (
              <>
                <h3 className="v2-card-title" style={{ marginTop: '0.75rem' }}>
                  Problem &amp; Constraints
                </h3>
                <p className="v2-muted">
                  <FormattedText text={caseStudy.problemStatement} />
                </p>
              </>
            ) : null}
          </Card>

          <Card>
            <h2 className="v2-card-title">
              {caseStudy ? 'Architecture & Solution' : 'Verified Highlights'}
            </h2>
            {caseStudy ? (
              <p className="v2-muted">
                <FormattedText text={caseStudy.solution} />
              </p>
            ) : null}
            <ul className="v2-plain-list">
              {project.highlights.map((h) => (
                <li key={h}>
                  <FormattedText text={h} />
                </li>
              ))}
            </ul>
            {project.hardestDecision ? (
              <p className="v2-symphonix-decision" style={{ marginTop: '0.5rem' }}>
                <strong>Core technical trade-off:</strong>{' '}
                <FormattedText text={project.hardestDecision} />
              </p>
            ) : null}
          </Card>
        </div>

        {caseStudy?.architecture ? (
          <section aria-labelledby="case-arch-heading" className="v2-case-block">
            <h2 id="case-arch-heading" className="v2-subsection-title">
              System Architecture
            </h2>
            <ArchitectureDiagram
              projectName={project.name}
              architecture={caseStudy.architecture}
            />
          </section>
        ) : null}

        {caseStudy ? (
          <div className="v2-case-two-col" style={{ marginTop: '1.5rem' }}>
            <Card>
              <h2 className="v2-card-title">Engineering Challenges</h2>
              <ul className="v2-plain-list">
                {caseStudy.engineeringChallenges.map((item) => (
                  <li key={item}>
                    <FormattedText text={item} />
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h2 className="v2-card-title">Technical Decisions</h2>
              <ul className="v2-plain-list">
                {caseStudy.technicalDecisions.map((item) => (
                  <li key={item}>
                    <FormattedText text={item} />
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ) : null}

        {caseStudy?.futureImprovements?.length ? (
          <Card elevated className="v2-case-block" >
            <h2 className="v2-card-title">Next Engineering Steps</h2>
            <ul className="v2-plain-list">
              {caseStudy.futureImprovements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Card>
        ) : null}

        <Card className="v2-case-block">
          <h2 className="v2-card-title">Technology Stack</h2>
          <div className="v2-tag-row">
            {project.technologies.map((tech) => (
              <Badge key={tech} tone="primary">
                {tech}
              </Badge>
            ))}
          </div>
        </Card>

        <nav className="v2-case-pager" aria-label="Case study pagination">
          {prevProject ? (
            <a href={`/work/${prevProject.slug}`} className="v2-btn v2-btn-secondary">
              <span>← {prevProject.name}</span>
            </a>
          ) : (
            <span />
          )}
          {nextProject ? (
            <a href={`/work/${nextProject.slug}`} className="v2-btn v2-btn-secondary">
              <span>{nextProject.name} →</span>
            </a>
          ) : null}
        </nav>
      </div>
    </article>
  );
}

export default CaseStudyView;
