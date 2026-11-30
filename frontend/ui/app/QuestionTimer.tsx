import { useEffect, useRef, useState } from 'react';
import { gameText } from './gameText';
import styles from './ui.module.css';

type QuestionTimerProps = {
  startedAt: number;
  limitSec: number;
  // Pokliče se enkrat, ko čas poteče
  onExpire: () => void;
};

const TICK_MS = 200;

function QuestionTimer({ startedAt, limitSec, onExpire }: QuestionTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expired.current = false;
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, [startedAt]);

  const remainingMs = Math.max(0, limitSec * 1000 - (now - startedAt));
  const remaining = Math.ceil(remainingMs / 1000);

  useEffect(() => {
    if (remainingMs === 0 && !expired.current) {
      expired.current = true;
      onExpireRef.current();
    }
  }, [remainingMs]);

  return (
    <div
      className={`${styles.timer} ${remaining <= 5 ? styles.timerLow : ''}`}
      role="timer"
      aria-label={gameText.question.timeLabel}
    >
      <span className={styles.timerBar} style={{ transform: `scaleX(${remainingMs / (limitSec * 1000)})` }} />
      <span className={styles.timerText}>{gameText.question.timeLeft(remaining)}</span>
    </div>
  );
}

export default QuestionTimer;
