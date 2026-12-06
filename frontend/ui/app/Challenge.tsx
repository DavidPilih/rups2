'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@meridiani/components';
import type { Challenge } from '@/api/types';
import { getChallenge } from '@/service/quizService';
import { gameText, modeWithContinent } from './gameText';
import styles from './ui.module.css';

const text = gameText.challenge;

export const CHALLENGE_PARAM = 'izziv';

export const challengeUrl = (challengeId: string) => {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set(CHALLENGE_PARAM, challengeId);
  return url.toString();
};

export const readChallengeId = () => new URLSearchParams(window.location.search).get(CHALLENGE_PARAM);

export const clearChallengeFromUrl = () => {
  const url = new URL(window.location.href);
  url.searchParams.delete(CHALLENGE_PARAM);
  window.history.replaceState(null, '', url);
};

type ChallengeDialogProps = {
  challenge: Challenge;
  onAccept: () => void;
  onDismiss: () => void;
};

export function ChallengeDialog({ challenge, onAccept, onDismiss }: ChallengeDialogProps) {
  return (
    <Modal isOpen className={styles.dialog}>
      <div role="dialog" aria-modal="true" aria-labelledby="challenge-title" className={styles.challenge}>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        <h1 id="challenge-title" className={styles.dialogTitle}>
          {text.title(challenge.creator)}
        </h1>
        <p className={styles.muted}>
          {text.description(
            modeWithContinent(challenge.mode, challenge.continent ?? 'europe'),
            gameText.difficulty.options[challenge.difficulty].name,
            challenge.creatorScore,
            challenge.totalQuestions,
          )}
        </p>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.primaryButton} onClick={onAccept}>
            {text.accept}
          </button>
          <button type="button" className={styles.secondaryButton} onClick={onDismiss}>
            {text.dismiss}
          </button>
        </div>
      </div>
    </Modal>
  );
}

type ChallengeResultsProps = { challengeId: string; playerName: string; playerScore: number };

// Po igri izziva: primerjava z ustvarjalcem in drugimi, ki so izziv že odigrali
export function ChallengeResults({ challengeId, playerName, playerScore }: ChallengeResultsProps) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  useEffect(() => {
    getChallenge(challengeId)
      .then(setChallenge)
      .catch(() => setChallenge(null));
  }, [challengeId]);

  if (!challenge) return null;

  const difference = challenge.creatorScore - playerScore;
  const verdict = difference < 0 ? text.won : difference === 0 ? text.tie : text.lost(difference);

  return (
    <div className={styles.challengeResults}>
      <strong>{verdict}</strong>
      <ol>
        {challenge.results.map((result, index) => (
          <li key={`${result.name}-${index}`} className={result.name === playerName ? styles.highlight : undefined}>
            <span>{result.name}</span>
            <span>{result.score.toLocaleString('sl-SI')}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
