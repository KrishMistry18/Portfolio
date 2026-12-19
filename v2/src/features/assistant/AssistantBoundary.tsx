import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { profileData } from '../../data/profile';
import { buildAssistantSystemContext } from './knowledgeAdapter';

/**
 * Phase P2 architectural boundary for the AI Portfolio Assistant.
 * Full interactive assistant UI & API cutover is scheduled for P7.
 */
export function AssistantBoundary() {
  const contextByteLength = buildAssistantSystemContext(profileData).length;

  return (
    <Card elevated className="v2-boundary-card">
      <div className="v2-card-top">
        <h3 className="v2-card-title">Ask Krish AI (Canonical Integration Boundary)</h3>
        <Badge tone="secondary">Scheduled for P7</Badge>
      </div>
      <p className="v2-muted">
        Assistant prompt context and deterministic fallback derive directly from the validated{' '}
        <code>data/profile.json</code> module ({contextByteLength.toLocaleString()} chars serialized),
        removing duplicate knowledge drift ahead of the P7 UI & API cutover.
      </p>
    </Card>
  );
}
