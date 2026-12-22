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
          eyebrow="/ CURRENTLY BUILDING"
          title="Symphonix"
          subtitle="Single-GPU inference scheduling, policy gates, and tamper-evident audit logging — actively in development."
        />

        <Card elevated className="v2-symphonix-banner">
          <div className="v2-symphonix-top-row">
            <div className="v2-symphonix-badges">
              <Badge tone="secondary">In Development</Badge>
              {symphonix.period ? (
                <Badge tone="neutral">Since {formatIsoDate(symphonix.period)}</Badge>
              ) : null}
            </div>
            <a
              href={`/work/${symphonix.slug}`}
              data-case-study-trigger={symphonix.slug}
              className="v2-inline-link"
            >
              Read Engineering Brief →
            </a>
          </div>

          <div className="v2-symphonix-columns">
            {(
              [
                [
                  'Prototype Architecture',
                  prototypeItems.map((item) => item.replace(/\s*\(reported in owner résumé[^)]*\)/i, '')),
                ],
                [
                  'Current Development Focus',
                  symphonix.inDevelopmentCapabilities,
                ],
                [
                  'Planned Capabilities',
                  symphonix.plannedCapabilities,
                ],
              ] as const
            ).map(([heading, items]) =>
              items?.length ? (
                <div key={heading} className="v2-symphonix-col">
                  <h3 className="v2-symphonix-col-title">{heading}</h3>
                  <ul className="v2-plain-list">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
