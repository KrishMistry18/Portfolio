import { useState } from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { ThemeToggle } from '../ui/ThemeToggle';

export interface NavItem {
  id: string;
  label: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'interactive-lab', label: '3D Lab' },
  { id: 'credentials', label: 'Credentials' },
];

const SECTION_IDS = NAV_ITEMS.map((item) => item.id);

interface NavbarProps {
  brand: string;
  email: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Navbar({ brand, email, theme, onToggleTheme }: NavbarProps) {
  const activeId = useScrollSpy(SECTION_IDS);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="v2-header">
      <div className="v2-container v2-nav-inner">
        <a href="#overview" className="v2-brand">
          {brand}
        </a>

        <nav aria-label="Primary navigation" className="v2-nav-desktop">
          <ul className="v2-nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={activeId === item.id ? 'location' : undefined}
                  className={
                    activeId === item.id ? 'v2-nav-link is-active' : 'v2-nav-link'
                  }
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="v2-nav-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <a href={`mailto:${email}`} className="v2-btn v2-btn-primary v2-hire-cta">
            Contact
          </a>
          <button
            type="button"
            className="v2-btn v2-btn-secondary v2-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="v2-mobile-menu"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="v2-mobile-menu"
          aria-label="Mobile navigation"
          className="v2-mobile-nav v2-container"
        >
          <ul className="v2-mobile-nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="v2-mobile-nav-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={`mailto:${email}`}
                className="v2-mobile-nav-link"
                onClick={() => setMenuOpen(false)}
              >
                Contact
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
