import { useState, type ReactNode } from 'react';
import styles from './PlayerScore.module.css';
import FloatingPanel from './FloatingPanel';

export type PlayerScoreProps = {
  name: ReactNode;
  points: number;
  pointsLabel: ReactNode;
};

const PlayerScore = ({ name, points, pointsLabel }: PlayerScoreProps) => {
  const score = points.toLocaleString('sl-SI');
  const [roll, setRoll] = useState({ current: score, previous: score });

  if (score !== roll.current) {
    setRoll({ current: score, previous: roll.current });
  }

  return (
    <FloatingPanel position="top-right">
      <aside className={styles.score}>
        <div className={styles.scoreHeader}>
          <span className={styles.playerName}>{name}</span>
        </div>

        <div className={styles.points}>
          <span className={styles.scoreLabel}>{pointsLabel}</span>
          <strong className={styles.scoreValue}>
            <span className={styles.scoreText}>{score}</span>
            <span className={styles.scoreDigits} aria-hidden="true">
              {score.split('').map((digit, index) => {
                const place = score.length - index;
                const previous = roll.previous.at(-place);
                const changed = /[0-9]/.test(digit) && digit !== previous;

                return (
                  <span className={styles.digit} key={place}>
                    {changed && previous && (
                      <span className={styles.digitLeaving} key={previous}>{previous}</span>
                    )}
                    <span className={changed ? styles.digitEntering : undefined} key={digit}>
                      {digit}
                    </span>
                  </span>
                );
              })}
            </span>
          </strong>
        </div>
      </aside>
    </FloatingPanel>
  );
};

export default PlayerScore;