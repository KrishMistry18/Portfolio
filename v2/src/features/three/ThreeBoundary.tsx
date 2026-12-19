import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

interface ThreeBoundaryProps {
  title: string;
  legacySource: string;
  dependencies: string[];
  description: string;
  controlsPreview: string[];
}

/**
 * Phase P2 reserved architectural container for Three.js interactive modules.
 * Full playable 3D Chess (minimax AI) and 3D Rubik's Cube migrations occur in P4.
 */
export function ThreeBoundary({
  title,
  legacySource,
  dependencies,
  description,
  controlsPreview,
}: ThreeBoundaryProps) {
  const reducedMotion = useReducedMotion();

  return (
    <Card elevated className="v2-lab-card">
      <div className="v2-card-top">
        <div>
          <p className="v2-eyebrow" style={{ marginBottom: '0.35rem' }}>
            Interactive 3D Preservation Slot
          </p>
          <h3 className="v2-card-title">{title}</h3>
        </div>
        <Badge tone="secondary">Scheduled for P4</Badge>
      </div>

      <p className="v2-muted">{description}</p>

      <div className="v2-lab-viewport" aria-label={`${title} reserved P4 canvas slot`}>
        <div className="v2-lab-viewport-inner">
          <span className="v2-mono-label">3D WebGL Canvas Slot · Pending P4 Migration</span>
          <p className="v2-muted" style={{ fontSize: '0.84rem', textAlign: 'center' }}>
            Preserved live in root legacy portfolio; no static substitute rendered here.
          </p>
          <div className="v2-tag-row" style={{ justifyContent: 'center' }}>
            {controlsPreview.map((ctrl) => (
              <Badge key={ctrl} tone="neutral">
                {ctrl}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <dl className="v2-meta-list">
        <div>
          <dt>Legacy Source</dt>
          <dd>
            <code>{legacySource}</code>
          </dd>
        </div>
        <div>
          <dt>Dependencies</dt>
          <dd>{dependencies.join(', ')}</dd>
        </div>
        <div>
          <dt>Reduced Motion</dt>
          <dd>{reducedMotion ? 'Active (motion minimized)' : 'Standard'}</dd>
        </div>
      </dl>
    </Card>
  );
}
