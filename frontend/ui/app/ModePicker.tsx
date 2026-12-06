import { Card } from '@meridiani/components';
import type { Continent, Difficulty } from '@/api/types';
import { CONTINENTS } from './continents';
import { gameText, modeDescription } from './gameText';
import type { GameMode } from './useGame';
import styles from './ui.module.css';

type DifficultySwitchProps = {
  value: Difficulty;
  onChange: (difficulty: Difficulty) => void;
};

// V opisu modala (element <p>), zato samo elementi, ki smejo biti v odstavku
export function DifficultySwitch({ value, onChange }: DifficultySwitchProps) {
  const options = gameText.difficulty.options;
  return (
    <span className={styles.difficulty}>
      <span className={styles.segmented} role="radiogroup" aria-label={gameText.difficulty.label}>
        {(Object.keys(options) as Difficulty[]).map((difficulty) => (
          <button
            key={difficulty}
            type="button"
            role="radio"
            aria-checked={value === difficulty}
            className={styles.segment}
            onClick={() => onChange(difficulty)}
          >
            {options[difficulty].name}
          </button>
        ))}
      </span>
      <span className={styles.difficultyHint}>{options[value].description}</span>
    </span>
  );
}

type ContinentSwitchProps = {
  value: Continent;
  onChange: (continent: Continent) => void;
};

// Celina velja za vse načine; zemljevid se ob izbiri premakne nanjo
export function ContinentSwitch({ value, onChange }: ContinentSwitchProps) {
  return (
    <span className={styles.difficulty}>
      <span className={`${styles.segmented} ${styles.continents}`} role="radiogroup" aria-label={gameText.continentLabel}>
        {CONTINENTS.map((continent) => (
          <button
            key={continent}
            type="button"
            role="radio"
            aria-checked={value === continent}
            className={styles.segment}
            aria-label={gameText.continents[continent].name}
            onClick={() => onChange(continent)}
          >
            <span className={styles.continentName}>{gameText.continents[continent].name}</span>
            <span className={styles.continentShort} aria-hidden="true">{gameText.continents[continent].short}</span>
          </button>
        ))}
      </span>
      <span className={styles.difficultyHint}>{gameText.continents[value].description}</span>
    </span>
  );
}

type GameOptionsProps = {
  continent: Continent;
  difficulty: Difficulty;
  onContinentChange: (continent: Continent) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
};

// V opisu modala (element <p>), zato samo elementi span
export function GameOptions({ continent, difficulty, onContinentChange, onDifficultyChange }: GameOptionsProps) {
  return (
    <span className={styles.gameOptions}>
      <ContinentSwitch value={continent} onChange={onContinentChange} />
      <DifficultySwitch value={difficulty} onChange={onDifficultyChange} />
    </span>
  );
}

type ModeCardsProps = {
  modes: GameMode[];
  continent: Continent;
  loadingModeId: string | null;
  isLoggedIn: boolean;
  mistakesDue: number | null;
  onSelect: (mode: GameMode) => void;
};

export function ModeCards({ modes, continent, loadingModeId, isLoggedIn, mistakesDue, onSelect }: ModeCardsProps) {
  return modes.map((mode) => {
    const needsLogin = mode.kind === 'map' && mode.requiresLogin && !isLoggedIn;
    const isMistakes = mode.kind === 'map' && mode.mode === 'mistakes';
    const status = needsLogin
      ? gameText.modes.loginRequired
      : isMistakes && mistakesDue !== null
        ? gameText.modes.mistakesDue(mistakesDue)
        : null;

    return (
      <Card
        key={mode.id}
        className={`${styles.modeCard} ${isMistakes ? styles.modeCardReview : ''}`}
        onClick={() => onSelect(mode)}
        aria-busy={loadingModeId === mode.id}
      >
        <span className={styles.modeTag}>{mode.tag}</span>
        <span className={styles.modeTitle}>{mode.name}</span>
        <span className={styles.modeDescription}>
          {modeDescription(mode.kind === 'map' ? mode.mode : 'guess_country', continent)}
        </span>
        <span className={styles.modeAction}>
          {loadingModeId === mode.id ? gameText.modes.loadingAction : (status ?? gameText.modes.startAction)}
          {loadingModeId !== mode.id && !status && <span aria-hidden="true"> {gameText.modes.actionArrow}</span>}
        </span>
      </Card>
    );
  });
}
