import { useId, useState } from 'react';
import { profileData, resolveCategoryEvidenceSummary, resolveSkillItemEvidence } from '../../data/profile';
import type { SkillCategoryCatalog, SkillClassification } from '../../types/profile';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface SkillCategoryCardProps {
  category: SkillCategoryCatalog;
  classificationFilter: 'all' | SkillClassification;
}

const EVIDENCE_BADGE_LABELS: Record<string, string> = {
  'completed-project': 'Completed Project',
  'in-development-prototype': 'In-Development Prototype',
  internship: 'Internship',
  'coursework-foundational': 'Coursework / Résumé',
};

export function SkillCategoryCard({
  category,
  classificationFilter,
}: SkillCategoryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();

  const visibleItems =
    classificationFilter === 'all'
      ? category.items
      : category.items.filter((item) => item.classification === classificationFilter);

  if (visibleItems.length === 0) {
    return null;
  }

  const isFoundationalFilter = classificationFilter === 'foundational';
  const filteredCategory: SkillCategoryCatalog = {
    ...category,
    items: visibleItems,
  };
  const evidence = isFoundationalFilter
    ? { projects: [], hasLab: false, experiences: [] }
    : resolveCategoryEvidenceSummary(filteredCategory, profileData);
  const verifiedCount = visibleItems.filter((i) => i.classification === 'verified').length;
  const foundationalCount = visibleItems.filter(
    (i) => i.classification === 'foundational'
  ).length;

  return (
    <Card className="v2-skill-card" data-testid={`skill-category-${category.id}`}>
      <div className="v2-card-top">
        <div>
          <h3 className="v2-card-title">{category.title}</h3>
        </div>
        <div className="v2-tag-row">
          {verifiedCount > 0 ? (
            <Badge tone="primary">{verifiedCount} Verified</Badge>
          ) : null}
          {foundationalCount > 0 ? (
            <Badge tone="neutral">{foundationalCount} Foundational</Badge>
          ) : null}
        </div>
      </div>

      <p className="v2-skill-summary">{category.capabilitySummary}</p>

      <div className="v2-tag-row" aria-label={`${category.title} skills`}>
        {visibleItems.map((item) => (
          <span
            key={item.id}
            className={[
              'v2-skill-chip',
              item.classification === 'foundational' ? 'is-foundational' : 'is-verified',
              item.kind === 'capability' ? 'is-capability' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span>{item.name}</span>
            {item.kind === 'capability' ? (
              <span className="v2-skill-kind-tag">Capability</span>
            ) : item.classification === 'foundational' ? (
              <span className="v2-skill-kind-tag">Foundational</span>
            ) : null}
          </span>
        ))}
      </div>

      {!isFoundationalFilter &&
      (evidence.projects.length > 0 || evidence.hasLab || evidence.experiences.length > 0) ? (
        <div className="v2-skill-evidence-strip">
          <span className="v2-meta-label">
            Related Project &amp; Track Context (varies by skill):
          </span>
          <div className="v2-skill-evidence-links">
            {evidence.projects.slice(0, 4).map((proj) => (
              <a
                key={proj.slug}
                href={`#/work/${proj.slug}`}
                className={`v2-evidence-link ${proj.status === 'in-development' ? 'is-indev' : ''}`}
              >
                {proj.name}
                {proj.status === 'in-development' ? ' (In Dev)' : ''}
              </a>
            ))}
            {evidence.hasLab ? (
              <a href="#lab" className="v2-evidence-link">
                Interactive Lab
              </a>
            ) : null}
            {evidence.experiences.map((exp) => (
              <a key={exp.id} href="#experience" className="v2-evidence-link is-exp">
                {exp.company}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      <div className="v2-dir-expand-row">
        <button
          type="button"
          className="v2-btn v2-btn-secondary v2-dir-details-btn"
          aria-expanded={expanded}
          aria-controls={detailsId}
          data-testid={`skill-expand-${category.id}`}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? 'Hide Evidence Mapping' : 'Show Evidence Mapping'}</span>
          <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
        </button>
      </div>

      {expanded ? (
        <div
          id={detailsId}
          className="v2-skill-evidence-drawer"
          data-testid={`skill-details-${category.id}`}
        >
          <ul className="v2-skill-evidence-list">
            {visibleItems.map((item) => {
              const itemEv = resolveSkillItemEvidence(item, profileData);
              return (
                <li key={item.id} className="v2-skill-evidence-item">
                  <div className="v2-skill-evidence-item-head">
                    <strong>{item.name}</strong>
                    <span className="v2-mono-label">
                      {item.evidenceTypes
                        .map((ev) => EVIDENCE_BADGE_LABELS[ev] ?? ev)
                        .join(' · ')}
                    </span>
                  </div>
                  <div className="v2-skill-evidence-item-refs">
                    {itemEv.projects.map((proj) => (
                      <a
                        key={proj.slug}
                        href={`#/work/${proj.slug}`}
                        className={`v2-evidence-link ${proj.status === 'in-development' ? 'is-indev' : ''}`}
                      >
                        {proj.name}
                        {proj.status === 'in-development' ? ' (In Development)' : ''}
                      </a>
                    ))}
                    {itemEv.hasLab ? (
                      <a href="#lab" className="v2-evidence-link">
                        Interactive Lab (#lab)
                      </a>
                    ) : null}
                    {itemEv.experiences.map((exp) => (
                      <a key={exp.id} href="#experience" className="v2-evidence-link is-exp">
                        {exp.company} ({exp.role})
                      </a>
                    ))}
                    {item.evidenceNote ? (
                      <span className="v2-muted" style={{ fontSize: '0.82rem' }}>
                        {item.evidenceNote}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
