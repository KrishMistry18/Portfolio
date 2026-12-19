import type { ThemeMode } from '../../hooks/useTheme';
import { Button } from './Button';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isLight = theme === 'light';
  return (
    <Button
      variant="secondary"
      onClick={onToggle}
      aria-pressed={isLight}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}
      className="v2-theme-toggle"
    >
      <span aria-hidden="true">{isLight ? '☾' : '☀'}</span>
      <span>{isLight ? 'Dark' : 'Light'}</span>
    </Button>
  );
}
