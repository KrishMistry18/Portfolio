import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { getProjectByName } from '../data/profile';
import { useReveal } from '../hooks/useReveal';
import { formatIsoDate } from '../utils/format';

export function CurrentFocusSection() {
  const symphonix = getProjectByName('Symphonix');
  const { ref, revealed } = useReveal<HTMLDivElement>();

  if (!symphonix) {
    return null;
  }

  const sectionTitle =
    symphonix.fullTitle && symphonix.fullTitle.startsWith(symphonix.name)
      ? symphonix.fullTitle
      : `${symphonix.name} — ${symphonix.fullTitle ?? 'Intelligent GPU Inference & Governance Stack'}`;

  const prototypeItems =
    symphonix.prototypeCapabilities ?? symphonix.ownerReportedCapabilities ?? [];

  return (
    <section
      id="engineering-focus"
      aria-labelledby="engineering-focus-heading"
      className="v2-section"
    >
      <div
        ref={ref}
        className={revealed ? 'v2-container v2-reveal v2-revealed' : 'v2-container v2-reveal'}
      >
        <SectionHeader
          headingId="engineering-focus-heading"
          eyebrow="/ CURRENT ENGINEERING FOCUS"
          title={sectionTitle}
          subtitle="Active engineering project in development rather than a completed production system."
        />

        <Card elevated className="v2-symphonix-banner">
          <div className="v2-symphonix-head">
            <div className="v2-symphonix-badges">
              <Badge tone="secondary">In Development</Badge>
              {symphonix.period ? (
                <Badge tone="neutral">Since {formatIsoDate(symphonix.period)}</Badge>
              ) : null}
              <Badge tone="primary">Single-GPU Inference &amp; Governance</Badge>
            </div>
            <p className="v2-muted" style={{ margin: 0 }}>
              {symphonix.description}
            </p>
            {symphonix.hardestDecision ? (
              <p className="v2-symphonix-decision">
                <strong>Architectural direction:</strong> {symphonix.hardestDecision}
              </p>
            ) : null}
          </div>

          <div className="v2-symphonix-columns">
            {(
              [
                [
                  'Prototype Architecture',
                  'Core workflow components and local guardrails built during initial prototyping.',
                  prototypeItems.map((item) => item.replace(/\s*\(reported in owner résumé[^)]*\)/i, '')),
                ],
                [
                  'Current Development Focus',
                  'Active orchestration refinement and verification work in progress.',
                  symphonix.inDevelopmentCapabilities,
                ],
                [
                  'Planned Capabilities',
                  'Roadmap architecture designed for multi-node scale and production telemetry.',
                  symphonix.plannedCapabilities,
                ],
              ] as const
            ).map(([heading, note, items]) =>
              items?.length ? (
                <div key={heading} className="v2-symphonix-col">
                  <h3 className="v2-symphonix-col-title">{heading}</h3>
                  <p className="v2-symphonix-col-note">{note}</p>
                  <ul className="v2-plain-list">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null
            )}
          </div>

          <div className="v2-symphonix-foot">
            <div className="v2-tag-row" aria-label="Symphonix technology stack">
              {symphonix.technologies.map((tech) => (
                <Badge key={tech} tone="primary">
                  {tech}
                </Badge>
              ))}
            </div>
            <p className="v2-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
              Status: Active engineering build. Prototype modules are distinguished above from
              in-progress work and planned distributed capabilities.
            </p>
          </div>
        </Card>
      </div>
    </section>
  );
}
