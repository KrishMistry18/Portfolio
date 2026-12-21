import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

export function AssistantBoundary() {
  return (
    <Card elevated className="v2-boundary-card">
      <div className="v2-card-top">
        <h3 className="v2-card-title">Ask Krish AI</h3>
        <Badge tone="secondary">Grounded Portfolio Assistant</Badge>
      </div>
      <p className="v2-muted">
        Explore Krish’s completed projects, internships, verified skills, and credentials through
        a citation-backed assistant powered directly by the canonical public profile dataset.
      </p>
      <div className="v2-lab-actions" style={{ marginTop: '0.85rem' }}>
        <button
          type="button"
          className="v2-btn v2-btn-secondary"
          data-testid="lab-open-assistant-btn"
          onClick={() => window.dispatchEvent(new CustomEvent('v2:open-assistant'))}
        >
          Open Ask Krish AI
        </button>
      </div>
    </Card>
  );
}
