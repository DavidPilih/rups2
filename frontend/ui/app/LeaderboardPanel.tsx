import { useEffect, useState } from 'react';
import { Leaderboards, type LeaderboardContent } from '@meridiani/components';
import type { Continent, Difficulty, LeaderboardMode, LeaderboardPeriod, LeaderboardResult, SchoolClass } from '@/api/types';
import { getLeaderboard } from '@/service/quizService';
import AppLoadingSpinner from './AppLoadingSpinner';
import { continentName, gameText } from './gameText';
import styles from './ui.module.css';

const LEADERBOARD_MODES: LeaderboardMode[] = [
  'capitals',
  'countries',
  'cities',
  'landforms',
  'waters',
  'seas',
  'regions',
  'mix',
  'guess_country',
];

const TABS = LEADERBOARD_MODES.map((mode) => ({ id: mode, label: gameText.modeTexts[mode].short }));
const text = gameText.leaderboard;

type LeaderboardPanelProps = {
  currentPlayerName: string;
  isLoggedIn: boolean;
  classes: SchoolClass[];
  mode: LeaderboardMode;
  // Lestvica velja za celino, izbrano za igro
  continent: Continent;
  difficulty: Difficulty;
  onModeChange: (mode: LeaderboardMode) => void;
  // Ob spremembi se lestvica naloži znova, npr. po končani igri
  refreshKey: number;
  onError: (message: string | null) => void;
};

function LeaderboardPanel({
  currentPlayerName,
  isLoggedIn,
  classes,
  mode,
  continent,
  difficulty: initialDifficulty,
  onModeChange,
  refreshKey,
  onError,
}: LeaderboardPanelProps) {
  const [period, setPeriod] = useState<LeaderboardPeriod>('week');
  // Lestvica sledi težavnosti, izbrani za igro, dokler je igralec ne spremeni tukaj
  const [difficultyChoice, setDifficultyChoice] = useState({ base: initialDifficulty, value: initialDifficulty });
  const difficulty = difficultyChoice.base === initialDifficulty ? difficultyChoice.value : initialDifficulty;
  const setDifficulty = (value: Difficulty) => setDifficultyChoice({ base: initialDifficulty, value });
  const [classId, setClassId] = useState<string>('');
  const [result, setResult] = useState<{ key: string; data: LeaderboardResult } | null>(null);
  // Ugotovi državo nima maturitetne različice
  const effectiveDifficulty = mode === 'guess_country' ? 'standard' : difficulty;
  const activeClassId = classes.some(({ id }) => id === classId) ? classId : '';
  const key = [mode, continent, effectiveDifficulty, period, activeClassId, refreshKey, isLoggedIn].join('|');
  const isLoading = result?.key !== key;

  useEffect(() => {
    let cancelled = false;
    getLeaderboard({ mode, continent, difficulty: effectiveDifficulty, period, classId: activeClassId || null })
      .then((data) => {
        if (cancelled) return;
        setResult({ key, data });
        onError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setResult({ key, data: { entries: [], playerRank: null } });
        onError(gameText.errors.leaderboardUnavailable(error instanceof Error ? error.message : ''));
      });
    return () => {
      cancelled = true;
    };
    // key združuje vse odvisnosti
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const entries = isLoading ? [] : (result?.data.entries ?? []);
  const playerRank = isLoading ? null : (result?.data.playerRank ?? null);
  const isListed = entries.some(({ name }) => name === currentPlayerName);

  const content: LeaderboardContent = {
    ...text,
    // Celina je v nadnaslovu, da značka obdobja ostane kratka
    eyebrow: `${text.eyebrow} · ${continentName(continent).toUpperCase()}`,
    periodLabel: activeClassId ? classes.find(({ id }) => id === activeClassId)?.name : text.periods[period],
  };

  const toolbar = (
    <>
      <span className={`${styles.segmented} ${styles.compact}`} role="radiogroup" aria-label="Obdobje">
        {(['week', 'all'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={period === value}
            className={styles.segment}
            onClick={() => setPeriod(value)}
          >
            {text.periods[value]}
          </button>
        ))}
      </span>
      {mode !== 'guess_country' && (
        <span className={`${styles.segmented} ${styles.compact}`} role="radiogroup" aria-label={gameText.difficulty.label}>
          {(['standard', 'matura'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={difficulty === value}
              className={styles.segment}
              onClick={() => setDifficulty(value)}
            >
              {gameText.difficulty.options[value].name}
            </button>
          ))}
        </span>
      )}
      {classes.length > 0 && (
        <label className={styles.selectLabel}>
          <span className={styles.visuallyHidden}>{text.scopeLabel}</span>
          <select className={styles.select} value={activeClassId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">{text.everyone}</option>
            {classes.map((schoolClass) => (
              <option key={schoolClass.id} value={schoolClass.id}>
                {schoolClass.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );

  const footer = !isLoggedIn
    ? text.loginHint
    : playerRank && !isListed
      ? text.playerRank(playerRank.rank, playerRank.score)
      : null;

  return (
    <Leaderboards
      entries={entries}
      currentPlayerName={currentPlayerName}
      content={content}
      tabs={TABS}
      activeTabId={mode}
      onTabChange={(tabId) => onModeChange(tabId as LeaderboardMode)}
      isLoading={isLoading}
      loadingLabel={<AppLoadingSpinner label={text.loadingState} />}
      toolbar={toolbar}
      footer={footer}
    />
  );
}

export default LeaderboardPanel;
