import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';
import { resolvePublicAsset } from '../utils/format';

interface ContactSectionProps {
  onOpenResume?: (triggerEl: HTMLElement) => void;
}

const INQUIRY_PRESETS: readonly [string, string, string][] = [
  ['aiml', 'AI/ML Engineering', 'AI/ML Engineering Opportunity'],
  ['fullstack', 'Full-Stack Role', 'Full-Stack Engineering Opportunity'],
  ['general', 'General Inquiry', 'Connecting via krish.dev'],
];

export function buildMailtoHref(email: string, subject?: string): string {
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
}

export function ContactSection({ onOpenResume }: ContactSectionProps) {
  const { contact, education, profile, resume } = profileData;
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const resumeHref = resolvePublicAsset(resume?.publicPath ?? profile.publicResumePath ?? '');

  const handleCopyEmail = async () => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        setCopyStatus('failed');
        return;
      }
      await navigator.clipboard.writeText(contact.email);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus((cur) => (cur === 'copied' ? 'idle' : cur)), 2600);
    } catch {
      setCopyStatus('failed');
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="v2-section v2-contact-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="contact-heading"
          eyebrow="/ GET IN TOUCH"
          title="Let’s build something meaningful."
          subtitle={profile.availability}
        />

        <div className="v2-contact-grid">
          <Card className="v2-contact-card" elevated>
            <p className="v2-contact-kicker">Direct Outreach</p>
            <p className="v2-contact-meta-line">
              {profile.location} · {education.degree} ({education.shortName})
            </p>

            <div className="v2-contact-email-box">
              <span className="v2-contact-email-text" data-testid="contact-email-text">
                {contact.email}
              </span>
              <button
                type="button"
                className="v2-btn v2-btn-secondary v2-copy-email-btn"
                data-testid="copy-email-btn"
                onClick={() => void handleCopyEmail()}
              >
                {copyStatus === 'copied' ? 'Copied' : 'Copy Email'}
              </button>
            </div>

            <div className="v2-contact-copy-status" role="status" aria-live="polite" data-testid="copy-email-status">
              {copyStatus === 'copied'
                ? `Email copied to clipboard (${contact.email}).`
                : copyStatus === 'failed'
                  ? `Clipboard copy unavailable — select ${contact.email} above or click Send Email.`
                  : 'Use Copy Email or select a tailored mail subject below.'}
            </div>

            <div className="v2-contact-actions-row">
              <a
                href={buildMailtoHref(contact.email)}
                className="v2-btn v2-btn-primary"
                data-testid="contact-mailto-primary"
              >
                Send Email ↗
              </a>
            </div>

            <div className="v2-contact-presets" role="group" aria-label="Email subject presets">
              {INQUIRY_PRESETS.map(([id, label, subject]) => (
                <a
                  key={id}
                  href={buildMailtoHref(contact.email, subject)}
                  className="v2-contact-preset-link"
                  data-testid={`contact-preset-${id}`}
                >
                  {label}
                </a>
              ))}
            </div>
          </Card>

          <Card className="v2-contact-card" elevated>
            <p className="v2-contact-kicker">Profile Links &amp; Summary</p>

            <div className="v2-contact-links-list">
              {(
                [
                  ['GitHub', contact.github, 'github.com/KrishMistry18 ↗', true],
                  ['LinkedIn', contact.linkedin, 'linkedin.com/in/krishmistry18 ↗', true],
                  ['Developer Activity', '#activity', 'GitHub & LeetCode metrics ↓', false],
                ] as const
              ).map(([label, href, code, external]) => (
                <a
                  key={label}
                  href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className="v2-contact-row-link"
                >
                  <span>{label}</span>
                  <code>{code}</code>
                </a>
              ))}
            </div>

            {resume?.availabilityStatus !== 'withheld' && resumeHref ? (
              <div className="v2-contact-resume-box">
                <p className="v2-resume-box-status" data-testid="contact-resume-status">
                  {resume?.statusLabel ?? 'Public résumé copy'}
                </p>
                <p className="v2-muted" style={{ fontSize: '0.82rem', margin: '0.2rem 0 0.75rem' }}>
                  Redacted public PDF ({resume?.pageCount ?? 2} pages); open Summary for latest project updates.
                </p>
                <div className="v2-contact-actions-row">
                  {onOpenResume ? (
                    <button
                      type="button"
                      className="v2-btn v2-btn-primary"
                      data-testid="contact-resume-preview-btn"
                      onClick={(e) => onOpenResume(e.currentTarget)}
                    >
                      Preview Résumé &amp; Summary
                    </button>
                  ) : null}
                  <a
                    href={resumeHref}
                    download={resume?.downloadFilename ?? 'Krish_Mistry_Resume.pdf'}
                    className="v2-btn v2-btn-secondary"
                    data-testid="contact-resume-download-link"
                  >
                    Download PDF ↓
                  </a>
                </div>
              </div>
            ) : (
              <div className="v2-contact-resume-box">
                <p className="v2-resume-box-status" data-testid="contact-resume-status">
                  {resume?.statusLabel ?? 'Live HTML Profile Summary active · PDF résumé update pending'}
                </p>
                <p className="v2-muted" style={{ fontSize: '0.82rem', margin: '0.2rem 0 0.75rem' }}>
                  Outdated October 2026 PDF download is temporarily paused; view the live HTML summary or request an updated copy by email.
                </p>
                <div className="v2-contact-actions-row">
                  {onOpenResume ? (
                    <button
                      type="button"
                      className="v2-btn v2-btn-primary"
                      data-testid="contact-resume-preview-btn"
                      onClick={(e) => onOpenResume(e.currentTarget)}
                    >
                      View Profile Summary
                    </button>
                  ) : null}
                  <a
                    href={buildMailtoHref(contact.email, 'Updated Résumé Request')}
                    className="v2-btn v2-btn-secondary"
                    data-testid="contact-resume-request-link"
                  >
                    Request via Email ↗
                  </a>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}
