import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { profileData } from '../../data/profile';
import { buildAssistantSystemContext } from './knowledgeAdapter';

/**
 * Phase P1 architectural boundary for the AI Portfolio Assistant.
 * Consumes the exact validated profileData object without maintaining an independent KB copy.
 */
export function AssistantBoundary() {
  const contextByteLength = buildAssistantSystemContext(profileData).length;

  return (
    <Card elevated className="v2-boundary-card">
      <div className="v2-card-top">
        <h3 className="v2-card-title">Ask Krish AI (Canonical Integration Boundary)</h3>
        <Badge tone="secondary">Pending UI Cutover (P2)</Badge>
      </div>
      <p className="v2-muted">
        Assistant prompt context and local fallback derive directly from the validated{' '}
        <code>data/profile.json</code> module ({contextByteLength.toLocaleString()} chars serialized),
        removing duplicate knowledge drift.
      </p>
    </Card>
  );
}
