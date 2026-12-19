import { Badge } from '../ui/Badge';
import { FormattedText } from '../ui/FormattedText';
import type { ArchitectureLayerStatus, ProjectArchitecture } from '../../types/profile';

interface ArchitectureDiagramProps {
  projectName: string;
  architecture: ProjectArchitecture;
  compact?: boolean;
}

const layerStatusLabel: Record<ArchitectureLayerStatus, string> = {
  implemented: 'Implemented',
  'in-development': 'Prototype / In Dev',
  planned: 'Planned',
};

const layerStatusTone: Record<
  ArchitectureLayerStatus,
  'success' | 'secondary' | 'neutral'
> = {
  implemented: 'success',
  'in-development': 'secondary',
  planned: 'neutral',
};

export function ArchitectureDiagram({
  projectName,
  architecture,
  compact = false,
}: ArchitectureDiagramProps) {
  const labelMap = new Map(
    architecture.layers.map((layer) => [layer.id, layer.label])
  );
  const hasPlanned = architecture.layers.some((l) => l.status === 'planned');
  const hasInDev = architecture.layers.some((l) => l.status === 'in-development');

  return (
    <figure
      className={`v2-arch-diagram ${compact ? 'v2-arch-compact' : ''}`.trim()}
      aria-label={`${projectName} System Architecture diagram`}
    >
      <div className="v2-arch-head">
        <div>
          <span className="v2-eyebrow" style={{ marginBottom: '0.2rem', display: 'block' }}>
            SYSTEM ARCHITECTURE
          </span>
          <p className="v2-muted" style={{ fontSize: '0.86rem' }}>
            {architecture.summary}
          </p>
        </div>

        <div className="v2-arch-legend" aria-label="Architecture status legend">
          {architecture.layers.some((l) => l.status === 'implemented') ? (
            <Badge tone="success">Implemented</Badge>
          ) : null}
          {hasInDev ? <Badge tone="secondary">In Development</Badge> : null}
          {hasPlanned ? <Badge tone="neutral">Planned</Badge> : null}
        </div>
      </div>

      <ol className="v2-arch-layers">
        {architecture.layers.map((layer, index) => (
          <li
            key={layer.id}
            className={`v2-arch-node v2-arch-node-${layer.status}`}
          >
            <div className="v2-arch-node-head">
              <span className="v2-arch-step" aria-hidden="true">
                0{index + 1}
              </span>
              <Badge tone={layerStatusTone[layer.status]}>
                {layerStatusLabel[layer.status]}
              </Badge>
            </div>
            <strong className="v2-arch-node-title">{layer.label}</strong>
            <p className="v2-arch-node-detail">
              <FormattedText text={layer.detail} />
            </p>
            {index < architecture.layers.length - 1 ? (
              <svg
                className="v2-arch-arrow"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            ) : null}
          </li>
        ))}
      </ol>

      {architecture.flows.length > 0 && !compact ? (
        <figcaption className="v2-arch-flows">
          <span className="v2-meta-label">Verified Data &amp; Control Flows:</span>
          <ul className="v2-arch-flow-list">
            {architecture.flows.map((flow) => (
              <li key={`${flow.from}-${flow.to}`}>
                <span>{labelMap.get(flow.from) ?? flow.from}</span>
                <span aria-hidden="true"> → </span>
                <span>{labelMap.get(flow.to) ?? flow.to}</span>
                <span className="v2-muted"> ({flow.label})</span>
              </li>
            ))}
          </ul>
        </figcaption>
      ) : null}
    </figure>
  );
}
