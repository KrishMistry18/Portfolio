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
        className={`v2-container v2-reveal ${revealed ? 'v2-revealed' : ''}`.trim()}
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
            {prototypeItems.length ? (
              <div className="v2-symphonix-col">
                <h3 className="v2-symphonix-col-title">Prototype Architecture</h3>
                <p className="v2-symphonix-col-note">
                  Core workflow components and local guardrails built during initial prototyping.
                </p>
                <ul className="v2-plain-list">
                  {prototypeItems.map((item) => (
                    <li key={item}>
                      {item.replace(/\s*\(reported in owner résumé[^)]*\)/i, '')}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {symphonix.inDevelopmentCapabilities?.length ? (
              <div className="v2-symphonix-col">
                <h3 className="v2-symphonix-col-title">Current Development Focus</h3>
                <p className="v2-symphonix-col-note">
                  Active orchestration refinement and verification work in progress.
                </p>
                <ul className="v2-plain-list">
                  {symphonix.inDevelopmentCapabilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {symphonix.plannedCapabilities?.length ? (
              <div className="v2-symphonix-col">
                <h3 className="v2-symphonix-col-title">Planned Capabilities</h3>
                <p className="v2-symphonix-col-note">
                  Roadmap architecture designed for multi-node scale and production telemetry.
                </p>
                <ul className="v2-plain-list">
                  {symphonix.plannedCapabilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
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
