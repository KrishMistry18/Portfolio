import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

interface ThreeBoundaryProps {
  title: string;
  legacySource: string;
  dependencies: string[];
  description: string;
}

/**
 * Phase P1 architectural boundary for Three.js interactive modules.
 * Full playable 3D Chess (minimax AI) and 3D Rubik's Cube migrations occur in P2/P3.
 */
export function ThreeBoundary({
  title,
  legacySource,
  dependencies,
  description,
}: ThreeBoundaryProps) {
  const reducedMotion = useReducedMotion();

  return (
    <Card elevated className="v2-boundary-card">
      <div className="v2-card-top">
        <h3 className="v2-card-title">{title}</h3>
        <Badge tone="secondary">Pending Migration (P2/P3)</Badge>
      </div>
      <p className="v2-muted">{description}</p>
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
