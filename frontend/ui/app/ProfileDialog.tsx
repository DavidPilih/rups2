'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Modal } from '@meridiani/components';
import type { AuthUser, ClassAssignment, Continent, PlayerStats, SchoolClass } from '@/api/types';
import { createClass, getPlayerStats, joinClass, leaveClass } from '@/service/quizService';
import AppLoadingSpinner from './AppLoadingSpinner';
import ClassAnalytics from './ClassAnalytics';
import ClassAssignments from './ClassAssignments';
import { CONTINENTS } from './continents';
import { continentName, gameText, modeWithContinent } from './gameText';
import styles from './ui.module.css';

const text = gameText.profile;

type ProfileDialogProps = {
  user: AuthUser;
  classes: SchoolClass[];
  onClassesChange: (classes: SchoolClass[]) => void;
  onClose: () => void;
  onReviewMistakes: (continent: Continent) => void;
  onPlayAssignment: (assignment: ClassAssignment) => Promise<void>;
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : gameText.errors.unknown);

// Stolpci za delež pravilnih odgovorov v zadnjih igrah, od najstarejše do najnovejše
function ProgressChart({ recent }: { recent: PlayerStats['recent'] }) {
  if (recent.length === 0) {
    return <p className={styles.muted}>{text.progressEmpty}</p>;
  }
  const games = [...recent].reverse();
  // Vsaj deset mest, da en sam stolpec ne zapolni celotne širine
  const barWidth = 100 / Math.max(games.length, 10);
  return (
    <svg className={styles.chart} viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={text.progressLabel}>
      <line x1="0" x2="100" y1="20" y2="20" className={styles.chartGuide} />
      {games.map((game, index) => {
        const share = game.total === 0 ? 0 : game.correct / game.total;
        const height = Math.max(1.5, share * 38);
        return (
          <rect
            key={`${game.createdAt}-${index}`}
            x={index * barWidth + barWidth * 0.15}
            y={40 - height}
            width={barWidth * 0.7}
            height={height}
            rx="0.8"
            className={share >= 0.7 ? styles.chartGood : share >= 0.4 ? styles.chartMedium : styles.chartBad}
          >
            <title>{`${modeWithContinent(game.mode, game.continent ?? 'europe')}: ${game.correct}/${game.total}, ${game.score} točk`}</title>
          </rect>
        );
      })}
    </svg>
  );
}

function ProfileDialog({ user, classes, onClassesChange, onClose, onReviewMistakes, onPlayAssignment }: ProfileDialogProps) {
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [className, setClassName] = useState('');
  const [busy, setBusy] = useState(false);
  // Pod razredom je odprt največ en pogled: naloge ali analitika (samo za lastnika)
  const [openPanel, setOpenPanel] = useState<{ classId: string; kind: 'assignments' | 'analytics' } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    getPlayerStats()
      .then(setStats)
      .catch((reason: unknown) => setError(errorText(reason)));
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  };

  const join = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const joined = await joinClass(joinCode);
      onClassesChange([...classes.filter(({ id: classId }) => classId !== joined.id), joined]);
      setJoinCode('');
    });
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const created = await createClass(className);
      onClassesChange([...classes, created]);
      setClassName('');
    });
  };

  const leave = (schoolClass: SchoolClass) => {
    if (schoolClass.isOwner && !window.confirm(text.confirmDelete)) return;
    void run(async () => {
      await leaveClass(schoolClass.id);
      onClassesChange(classes.filter(({ id: classId }) => classId !== schoolClass.id));
    });
  };

  const copy = async (schoolClass: SchoolClass) => {
    try {
      await navigator.clipboard.writeText(schoolClass.code);
      setCopiedId(schoolClass.id);
    } catch {
      setCopiedId(null);
    }
  };

  const bestModes = stats?.modes.filter(({ mode }) => mode !== 'mistakes') ?? [];
  // Ponavljanje napak se igra za eno celino, zato je za vsako celino svoj gumb
  const dueByContinent = CONTINENTS.map((continent) => ({
    continent,
    due: stats?.mistakesDueByContinent?.[continent] ?? (continent === 'europe' ? (stats?.mistakesDue ?? 0) : 0),
  })).filter(({ due }) => due > 0);

  return (
    <Modal isOpen className={styles.dialog}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
        <button type="button" className={styles.close} onClick={onClose} aria-label={text.closeLabel}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        <h1 id={`${id}-title`} className={styles.dialogTitle}>
          {user.username}
        </h1>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {!stats && !error && <AppLoadingSpinner label={text.loading} />}

        {stats && (
          <>
            <div className={styles.kpis}>
              <div className={styles.kpi}>
                <strong>{stats.games}</strong>
                <span>{text.games}</span>
              </div>
              <div className={styles.kpi}>
                <strong>{stats.accuracy === null ? '–' : `${stats.accuracy} %`}</strong>
                <span>{text.accuracy}</span>
              </div>
              <div className={styles.kpi}>
                <strong>{stats.streakDays}</strong>
                <span>{text.streak}</span>
              </div>
              <div className={styles.kpi}>
                <strong>{stats.mastered}</strong>
                <span>{text.mastered}</span>
              </div>
            </div>

            <div className={styles.reviewBox}>
              <div>
                <strong>
                  {text.mistakes}: {stats.mistakesDue}
                </strong>
                <span className={styles.muted}> / {stats.mistakesTotal}</span>
              </div>
              {dueByContinent.length > 0 ? (
                <span className={styles.reviewActions}>
                  {dueByContinent.map(({ continent, due }) => (
                    <button key={continent} type="button" className={styles.primaryButton} onClick={() => onReviewMistakes(continent)}>
                      {dueByContinent.length === 1 && continent === 'europe'
                        ? text.reviewNow(due)
                        : text.reviewContinent(due, continentName(continent))}
                    </button>
                  ))}
                </span>
              ) : (
                <span className={styles.muted}>{text.noReview}</span>
              )}
            </div>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.progressTitle}</h2>
              <ProgressChart recent={stats.recent} />
            </section>

            {stats.categories.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>{text.weakestTitle}</h2>
                <p className={styles.muted}>{text.weakestHint}</p>
                <ul className={styles.meters}>
                  {stats.categories.map(({ category, accuracy, answered }) => (
                    <li key={category} className={styles.meter}>
                      <span className={styles.meterLabel}>{gameText.categoryNames[category] ?? category}</span>
                      <span className={styles.meterTrack}>
                        <span className={styles.meterFill} style={{ width: `${accuracy ?? 0}%` }} />
                      </span>
                      <span className={styles.meterValue}>
                        {accuracy ?? 0} % <small>({answered})</small>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {bestModes.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>{text.bestTitle}</h2>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>{text.modeColumn}</th>
                      <th>{text.bestColumn}</th>
                      <th>{text.gamesColumn}</th>
                      <th>{text.accuracyColumn}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bestModes.map((row) => (
                      <tr key={`${row.mode}-${row.continent}-${row.difficulty}`}>
                        <td>
                          {modeWithContinent(row.mode, row.continent ?? 'europe')}
                          {row.difficulty === 'matura' && <span className={styles.badge}>Matura</span>}
                        </td>
                        <td>{(row.bestScore ?? 0).toLocaleString('sl-SI')}</td>
                        <td>{row.games}</td>
                        <td>{row.accuracy === null ? '–' : `${row.accuracy} %`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )}

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{text.classesTitle}</h2>
          <p className={styles.muted}>{text.classesHint}</p>
          {classes.length === 0 ? (
            <p className={styles.muted}>{text.noClasses}</p>
          ) : (
            <ul className={styles.classList}>
              {classes.map((schoolClass) => (
                <li key={schoolClass.id} className={styles.classItem}>
                  <div>
                    <strong>{schoolClass.name}</strong>
                    {schoolClass.isOwner && <span className={styles.badge}>{text.ownerBadge}</span>}
                    <div className={styles.muted}>{text.members(schoolClass.memberCount)}</div>
                  </div>
                  <div className={styles.classActions}>
                    {(['assignments', 'analytics'] as const)
                      .filter((kind) => kind === 'assignments' || schoolClass.isOwner)
                      .map((kind) => {
                        const isOpen = openPanel?.classId === schoolClass.id && openPanel.kind === kind;
                        return (
                          <button
                            key={kind}
                            type="button"
                            className={styles.secondaryButton}
                            aria-expanded={isOpen}
                            onClick={() => setOpenPanel(isOpen ? null : { classId: schoolClass.id, kind })}
                          >
                            {kind === 'assignments' ? text.assignmentsAction : text.analyticsAction}
                          </button>
                        );
                      })}
                    <button type="button" className={styles.codeButton} onClick={() => void copy(schoolClass)} title={text.copyCode}>
                      {text.code}: <strong>{schoolClass.code}</strong>
                      {copiedId === schoolClass.id && <span className={styles.copied}> {text.copied}</span>}
                    </button>
                    <button type="button" className={styles.linkButton} onClick={() => leave(schoolClass)} disabled={busy}>
                      {schoolClass.isOwner ? text.deleteClass : text.leave}
                    </button>
                  </div>
                  {openPanel?.classId === schoolClass.id && openPanel.kind === 'assignments' && (
                    <ClassAssignments schoolClass={schoolClass} onPlay={onPlayAssignment} />
                  )}
                  {openPanel?.classId === schoolClass.id && openPanel.kind === 'analytics' && (
                    <ClassAnalytics schoolClass={schoolClass} />
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className={styles.forms}>
            <form className={styles.inlineForm} onSubmit={join}>
              <label htmlFor={`${id}-join`}>{text.joinLabel}</label>
              <div>
                <input
                  id={`${id}-join`}
                  className={styles.input}
                  value={joinCode}
                  onChange={(event) => setJoinCode(event.target.value)}
                  placeholder={text.joinPlaceholder}
                  maxLength={8}
                  autoComplete="off"
                />
                <button type="submit" className={styles.secondaryButton} disabled={busy || joinCode.trim().length < 6}>
                  {text.joinAction}
                </button>
              </div>
            </form>
            <form className={styles.inlineForm} onSubmit={create}>
              <label htmlFor={`${id}-create`}>{text.createLabel}</label>
              <div>
                <input
                  id={`${id}-create`}
                  className={styles.input}
                  value={className}
                  onChange={(event) => setClassName(event.target.value)}
                  placeholder={text.createPlaceholder}
                  maxLength={80}
                />
                <button type="submit" className={styles.secondaryButton} disabled={busy || !className.trim()}>
                  {text.createAction}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </Modal>
  );
}

export default ProfileDialog;
