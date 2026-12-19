import type { ContactInfo, ProfileIdentity } from '../../types/profile';

interface FooterProps {
  profile: ProfileIdentity;
  contact: ContactInfo;
}

export function Footer({ profile, contact }: FooterProps) {
  return (
    <footer className="v2-footer">
      <div className="v2-container v2-footer-inner">
        <div>
          <strong className="v2-brand">{profile.brand}</strong>
          <p className="v2-footer-note">
            Phase P1 Architecture Foundation — Root legacy portfolio remains the active production baseline until feature parity is verified.
          </p>
        </div>
        <div className="v2-footer-links">
          <a href={`mailto:${contact.email}`}>Email</a>
          <a href={contact.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        </div>
      </div>
    </footer>
  );
}
