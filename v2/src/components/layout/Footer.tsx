import type { ContactInfo, ProfileIdentity } from '../../types/profile';

interface FooterProps {
  profile: ProfileIdentity;
  contact: ContactInfo;
  homeHref?: string;
}

export function Footer({ profile, contact, homeHref = '#home' }: FooterProps) {
  return (
    <footer className="v2-footer">
      <div className="v2-container v2-footer-inner">
        <div>
          <strong className="v2-brand">{profile.brand}</strong>
          <p className="v2-footer-note">
            © 2026 {profile.name} · {profile.location}
          </p>
        </div>
        <nav className="v2-footer-links" aria-label="Footer navigation">
          <a href={homeHref}>Back to top ↑</a>
          <a href={`mailto:${contact.email}`}>Email</a>
          <a href={contact.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        </nav>
      </div>
    </footer>
  );
}
