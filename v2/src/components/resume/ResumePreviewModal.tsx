import './ResumePreviewModal.css';
import { useEffect, useId, useRef, useState } from 'react';
import { profileData } from '../../data/profile';
import { getSortedExperience, getHeroStats } from '../../data/selectors';
import type { ResumeMetadata } from '../../types/profile';
import { resolvePublicAsset } from '../../utils/format';

interface ResumePreviewModalProps {
  resume?: ResumeMetadata;
  onClose: () => void;
}

export function ResumePreviewModal({ resume, onClose }: ResumePreviewModalProps) {
  const [activeTab, setActiveTab] = useState<'summary' | 'pdf'>('summary');
  const titleId = useId();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const meta = resume ?? {
    availabilityStatus: 'withheld' as const,
    publicPath: profileData.profile.publicResumePath,
    displayFilename: 'Krish_Mistry_Resume_Public.pdf',
    downloadFilename: 'Krish_Mistry_Resume.pdf',
    documentDateLabel: 'October 2026',
    pageCount: 2,
    fileSizeBytes: 159261,
    privacyStatus: 'redacted-public-copy' as const,
    currencyStatus: 'provisional' as const,
    statusLabel: 'PDF résumé withheld pending updated edition · Live HTML Profile Summary active',
    knownLimitations: [
      'The October 2026 PDF edition is temporarily withheld pending an updated edition.',
    ],
  };

  const hasPdfAvailable = meta.availabilityStatus !== 'withheld' && Boolean(meta.publicPath);
  const pdfHref = hasPdfAvailable && meta.publicPath ? resolvePublicAsset(meta.publicPath) : '';
  const fileSizeKb = Math.round(meta.fileSizeBytes / 1024);
  const stats = getHeroStats(profileData);
  const experiences = getSortedExperience(profileData);
  const flagshipProjects = profileData.projects.filter((p) => p.featured || p.slug === 'nightwatch');

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="v2-cert-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        id="v2-resume-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="v2-resume-modal"
        data-testid="resume-preview-modal"
      >
        <div className="v2-resume-modal-head">
          <div>
            <p className="v2-eyebrow" style={{ marginBottom: '0.2rem' }}>
              CURRICULUM VITAE &amp; PROFILE SUMMARY
            </p>
            <h2 id={titleId} className="v2-resume-modal-title">
              {profileData.profile.name} — Profile Summary
            </h2>
            <p className="v2-resume-status-note" data-testid="resume-status-label">
              {hasPdfAvailable
                ? `${meta.statusLabel} · ${meta.pageCount} pages · ${fileSizeKb} KB (redacted)`
                : meta.statusLabel}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="v2-btn v2-btn-secondary v2-resume-close-btn"
            aria-label="Close résumé preview modal"
            data-testid="resume-modal-close"
            onClick={onClose}
          >
            Close ✕
          </button>
        </div>

        <div className="v2-resume-tabs" role="tablist" aria-label="Résumé views">
          <button
            type="button"
            role="tab"
            id="tab-resume-summary"
            aria-selected={activeTab === 'summary'}
            aria-controls="panel-resume-summary"
            className={`v2-filter-pill ${activeTab === 'summary' ? 'is-active' : ''}`}
            data-testid="resume-tab-summary"
            onClick={() => setActiveTab('summary')}
          >
            Current Profile Summary
          </button>
          {hasPdfAvailable ? (
            <button
              type="button"
              role="tab"
              id="tab-resume-pdf"
              aria-selected={activeTab === 'pdf'}
              aria-controls="panel-resume-pdf"
              className={`v2-filter-pill ${activeTab === 'pdf' ? 'is-active' : ''}`}
              data-testid="resume-tab-pdf"
              onClick={() => setActiveTab('pdf')}
            >
              Provisional PDF Preview ({meta.documentDateLabel})
            </button>
          ) : null}
        </div>

        <div
          className="v2-resume-modal-body"
          role="region"
          tabIndex={0}
          aria-label="Profile summary and credentials snapshot"
        >
          {activeTab === 'summary' || !hasPdfAvailable ? (
            <div
              id="panel-resume-summary"
              role="tabpanel"
              aria-labelledby="tab-resume-summary"
              className="v2-resume-summary-panel"
              data-testid="resume-summary-panel"
            >
              <div className="v2-resume-notice-box">
                <strong>Live Canonical Summary:</strong> This structured HTML summary reflects
                current portfolio records (including Symphonix, ImpactGlobe, HemiSphere,
                HeritageGuide, and NIGHTWATCH).{' '}
                {hasPdfAvailable
                  ? `The downloadable ${meta.documentDateLabel} PDF is a provisional redacted copy awaiting its next update.`
                  : 'Downloadable PDF is temporarily withheld while the October 2026 edition is being updated.'}
              </div>

              <div className="v2-resume-summary-grid">
                <section className="v2-resume-block">
                  <h3>Education</h3>
                  <p>
                    <strong>{profileData.education.degree}</strong> — {profileData.education.institution} ({profileData.education.startYear}–{profileData.education.graduationYear})
                  </p>
                  <p className="v2-muted">Standing: {stats.cgpaLabel} CGPA · {profileData.profile.location}</p>
                </section>

                <section className="v2-resume-block">
                  <h3>Experience ({stats.completedInternships} Internships + {stats.completedTrainings} Training)</h3>
                  <ul>
                    {experiences.map((exp) => (
                      <li key={exp.id}>
                        <strong>{exp.role}</strong> · {exp.company} ({exp.start} – {exp.end})
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="v2-resume-block">
                  <h3>Featured Systems ({stats.completedProjects} Completed · {stats.inDevelopmentProjects} In Dev)</h3>
                  <ul>
                    {flagshipProjects.map((proj) => (
                      <li key={proj.slug}>
                        <strong>{proj.name}</strong> ({proj.status === 'in-development' ? 'In Development' : proj.periodLabel ?? 'Completed'}) — {proj.description}
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="v2-resume-block">
                  <h3>Honors &amp; Leadership</h3>
                  <ul>
                    <li>Google Student Ambassador (May–Dec 2026) &amp; Cipher Monks Team Leader (Jun 2025–Present)</li>
                    <li>Head of NSS SFIT (AY 2025–26) &amp; SAMADHAN 2026 Ideathon Organizer</li>
                    <li>Colloquium &apos;25 Second Prize (HistoryGate) · ICCC Autumn 2026 Division 20 Participant</li>
                  </ul>
                </section>
              </div>
            </div>
          ) : (
            <div
              id="panel-resume-pdf"
              role="tabpanel"
              aria-labelledby="tab-resume-pdf"
              className="v2-resume-pdf-panel"
              data-testid="resume-pdf-panel"
            >
              <div className="v2-resume-notice-box">
                <strong>Document Notes ({meta.statusLabel}):</strong>
                <ul className="v2-resume-notes-list">
                  {meta.knownLimitations.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>

              <object
                data={pdfHref}
                type="application/pdf"
                aria-label="Provisional Public Résumé PDF Preview"
                className="v2-resume-pdf-frame"
                data-testid="resume-pdf-object"
              >
                <div className="v2-resume-pdf-fallback">
                  <p>
                    Inline PDF preview is not available in this browser view. Use the buttons below
                    to download or open the {meta.pageCount}-page redacted PDF in a dedicated tab.
                  </p>
                </div>
              </object>
            </div>
          )}
        </div>

        <div className="v2-resume-modal-foot">
          <div className="v2-resume-foot-links">
            <a href={`mailto:${profileData.contact.email}`} className="v2-social-link">
              Email
            </a>
            <a
              href={profileData.contact.github}
              target="_blank"
              rel="noopener noreferrer"
              className="v2-social-link"
            >
              GitHub
            </a>
            <a
              href={profileData.contact.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="v2-social-link"
            >
              LinkedIn
            </a>
          </div>
          <div className="v2-resume-foot-actions">
            {hasPdfAvailable && pdfHref ? (
              <>
                <a
                  href={pdfHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-btn v2-btn-secondary"
                  data-testid="resume-open-new-tab"
                >
                  Open PDF ↗
                </a>
                <a
                  href={pdfHref}
                  download={meta.downloadFilename}
                  className="v2-btn v2-btn-primary"
                  data-testid="resume-download-pdf"
                >
                  Download PDF
                </a>
              </>
            ) : (
              <a
                href={`mailto:${profileData.contact.email}?subject=${encodeURIComponent('Updated Résumé Request')}`}
                className="v2-btn v2-btn-primary"
                data-testid="resume-request-email"
              >
                Request Updated Résumé ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumePreviewModal;
