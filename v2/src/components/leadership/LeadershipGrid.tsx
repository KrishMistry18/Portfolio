import './LeadershipGrid.css';
import { useId, useState } from 'react';
import defaultLeadership from '../../data/public-leadership.generated.json' with { type: 'json' };
import { getSortedLeadership, profileData } from '../../data/profile';
import type { LeadershipEntry } from '../../types/profile';
import { formatDateRange } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { SmartImage } from '../ui/SmartImage';

interface LeadershipGridProps {
  leadership?: readonly LeadershipEntry[];
  onOpenCredential: (credentialId: string, triggerEl: HTMLElement) => void;
}

const CREDENTIAL_BUTTON_LABELS: Record<string, string> = {
  'gsa-semester-1': 'View GSA Semester 1 Certificate',
  'nss-head-sfit': 'View NSS Head Recognition',
  'samadhan-2026-organizer': 'View SAMADHAN 2026 Organizer Cert',
  'nss-volunteer-special-camp': 'View NSS & Special Camp Certificate',
  'colloquium-2025-volunteering': 'View Colloquium Volunteering Cert',
};

export function LeadershipGrid({ leadership, onOpenCredential }: LeadershipGridProps) {
  const effectiveLeadership =
    leadership ?? (defaultLeadership as unknown as LeadershipEntry[]);
  const roles = getSortedLeadership({
    ...profileData,
    leadership: [...effectiveLeadership],
  });
  const cipherMonks = roles.find(
    (r) => r.id === 'cipher-monks-lead' || r.organization === 'Cipher Monks'
  );
  const gsa = roles.find(
    (r) => r.id === 'google-student-ambassador' || r.organization === 'Google'
  );
  const nssRoles = roles.filter((r) => r.organizationGroupId === 'sfit-nss');
  const standaloneRoles = [cipherMonks, gsa].filter((r): r is LeadershipEntry =>
    Boolean(r)
  );

  const [nssExpanded, setNssExpanded] = useState(false);
  const nssDetailsId = useId();
  const nssCredentialIds = Array.from(
    new Set(nssRoles.flatMap((r) => r.relatedCredentialIds ?? []))
  );

  return (
    <div className="v2-leadership-grid">
      {standaloneRoles.map((item) => (
        <Card
          key={item.id ?? `${item.role}-${item.organization}`}
          elevated
          className="v2-lead-card"
        >
          <div className="v2-exp-head">
            {item.logoPath ? (
                <SmartImage
                  src={item.logoPath}
                  optimizedSrc={item.logoOptimizedPath}
                  alt={`${item.organization} emblem`}
                  width={48}
                  height={48}
                  loading="eager"
                  className="v2-org-logo"
                />
            ) : null}
            <div className="v2-exp-title-group">
              <div className="v2-tag-row" style={{ marginBottom: '0.35rem' }}>
                <Badge tone={item.status === 'active' ? 'success' : 'neutral'}>
                  {item.status === 'active' ? 'Active' : 'Completed'}
                </Badge>
                <Badge tone="primary">Leadership</Badge>
              </div>
              <h3 className="v2-card-title">{item.role}</h3>
              <p className="v2-card-sub">
                {item.organization} · {formatDateRange(item.start, item.end)}
              </p>
            </div>
          </div>

          {item.summary ? <p className="v2-exp-summary">{item.summary}</p> : null}

          {item.highlights && item.highlights.length > 0 ? (
            <ul className="v2-bullet-list">
              {item.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          ) : null}

          {item.credentialNote ? (
            <p className="v2-cred-note" style={{ marginTop: '0.6rem' }}>
              {item.credentialNote}
            </p>
          ) : null}

          {item.relatedCredentialIds && item.relatedCredentialIds.length > 0 ? (
            <div className="v2-lead-actions">
              {item.relatedCredentialIds.map((cid) => (
                <button
                  key={cid}
                  type="button"
                  className="v2-btn v2-btn-secondary v2-lead-cert-btn"
                  data-testid={`lead-cert-${cid}`}
                  onClick={(e) => onOpenCredential(cid, e.currentTarget)}
                >
                  {CREDENTIAL_BUTTON_LABELS[cid] ?? 'View Related Certificate'}
                </button>
              ))}
            </div>
          ) : null}
        </Card>
      ))}

      {nssRoles.length > 0 ? (
        <Card
          elevated
          className="v2-lead-card v2-lead-nss-card"
          data-testid="nss-progression-card"
        >
          <div className="v2-exp-head">
            <div className="v2-exp-title-group">
              <div className="v2-tag-row" style={{ marginBottom: '0.35rem' }}>
                <Badge tone="neutral">Completed</Badge>
                <Badge tone="success">Two NSS Leadership &amp; Service Roles · 2024–2026</Badge>
              </div>
              <h3 className="v2-card-title">National Service Scheme (NSS) Progression</h3>
              <p className="v2-card-sub">
                St. Francis Institute of Technology (University of Mumbai) · Jun 2024 – May
                2026
              </p>
            </div>
          </div>

          <div className="v2-nss-timeline">
            {nssRoles.map((role) => (
              <div key={role.id ?? role.role} className="v2-nss-step">
                <div className="v2-nss-step-head">
                  <strong>{role.role}</strong>
                  <span className="v2-mono-label">
                    {formatDateRange(role.start, role.end)}
                  </span>
                </div>
                {role.tenureLabel ? (
                  <p className="v2-muted" style={{ margin: '0.15rem 0 0', fontSize: '0.84rem' }}>
                    {role.tenureLabel}
                  </p>
                ) : null}
                {role.summary ? (
                  <p className="v2-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
                    {role.summary}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="v2-dir-expand-row">
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-dir-details-btn"
              aria-expanded={nssExpanded}
              aria-controls={nssDetailsId}
              data-testid="nss-expand-btn"
              onClick={() => setNssExpanded((prev) => !prev)}
            >
              <span>{nssExpanded ? 'Hide Activities & Contributions' : 'View Activities & Contributions'}</span>
              <span aria-hidden="true">{nssExpanded ? '▴' : '↻'}</span>
            </button>
          </div>

          {nssExpanded ? (
            <div id={nssDetailsId} className="v2-exp-details" data-testid="nss-expanded-details">
              <ul className="v2-bullet-list">
                {nssRoles
                  .flatMap((r) => r.highlights ?? [])
                  .map((h) => (
                    <li key={h}>{h}</li>
                  ))}
              </ul>
            </div>
          ) : null}

          <div className="v2-lead-actions">
            {nssCredentialIds.map((cid) => (
              <button
                key={cid}
                type="button"
                className="v2-btn v2-btn-secondary v2-lead-cert-btn"
                data-testid={`lead-cert-${cid}`}
                onClick={(e) => onOpenCredential(cid, e.currentTarget)}
              >
                {CREDENTIAL_BUTTON_LABELS[cid] ?? 'View Related Certificate'}
              </button>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default LeadershipGrid;
