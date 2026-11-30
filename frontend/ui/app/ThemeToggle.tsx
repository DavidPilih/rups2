import type { EuropeMapTheme } from '@meridiani/components';
import { gameText } from './gameText';
import styles from './ui.module.css';

type ThemeToggleProps = { theme: EuropeMapTheme; onToggle: () => void };

function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const label = theme === 'dark' ? gameText.theme.toLight : gameText.theme.toDark;
  return (
    <button type="button" className={styles.iconButton} onClick={onToggle} aria-label={label} title={label}>
      {theme === 'dark' ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      )}
    </button>
  );
}

export default ThemeToggle;
