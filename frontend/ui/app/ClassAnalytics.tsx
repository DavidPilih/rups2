import { useEffect, useState } from 'react';
import type { ClassAnalytics as Analytics, Continent, SchoolClass } from '@/api/types';
import { getClassAnalytics } from '@/service/quizService';
import AppLoadingSpinner from './AppLoadingSpinner';
import { CONTINENTS, isContinent } from './continents';
import { continentName, gameText } from './gameText';
import styles from './ui.module.css';

const text = gameText.analytics;
const DAY_MS = 24 * 60 * 60 * 1000;

const errorText = (error: unknown) => (error instanceof Error ? error.message : gameText.errors.unknown);
const categoryName = (category: string) => gameText.categoryNames[category] ?? category;
const percent = (value: number | null) => (value === null ? '–' : `${value} %`);

// »2026-11-30« → »30. 11.«
const weekLabel = (week: string) => {
  const [, month, day] = week.split('-').map(Number);
  return `${day}. ${month}.`;
};

const lastPlayed = (iso: string | null) => {
  if (!iso) return text.never;
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS));
  return text.daysAgo(days);
};

const accuracyClass = (accuracy: number) =>
  accuracy >= 70 ? styles.meterFillGood : accuracy >= 40 ? styles.meterFillMedium : styles.meterFillBad;

// Stolpci z dokončanimi igrami po tednih; višina je relativna glede na najbolj aktiven teden
function WeeklyChart({ weekly }: { weekly: Analytics['weekly'] }) {
  const most = Math.max(1, ...weekly.map(({ games }) => games));
  const barWidth = 100 / weekly.length;
  return (
    <>
      <svg className={styles.chart} viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={text.weeklyLabel}>
        <line x1="0" x2="100" y1="39.8" y2="39.8" className={styles.chartGuide} />
        {weekly.map(({ week, games, students }, index) => {
          const height = games === 0 ? 0 : Math.max(1.5, (games / most) * 38);
          return (
            <rect
              key={week}
              x={index * barWidth + barWidth * 0.15}
              y={40 - height}
              width={barWidth * 0.7}
              height={height}
              rx="0.8"
              className={styles.chartPrimary}
            >
              <title>{text.weekTooltip(weekLabel(week), games, students)}</title>
            </rect>
          );
        })}
      </svg>
      <div className={styles.chartLabels} aria-hidden="true">
        {weekly.map(({ week, games }) => (
          <span key={week}>
            <strong>{games}</strong>
            {weekLabel(week)}
          </span>
        ))}
      </div>
    </>
  );
}

function ClassAnalytics({ schoolClass }: { schoolClass: SchoolClass }) {
  const classId = schoolClass.id;
  const [continent, setContinent] = useState<Continent | null>(null);
  // Odgovor si zapomni, za kateri filter je; ob menjavi celine se do novega odgovora prikaže nalaganje
  const requestKey = `${classId}:${continent ?? ''}`;
  const [result, setResult] = useState<{ key: string; analytics?: Analytics; error?: string } | null>(null);

  useEffect(() => {
    let active = true;
    getClassAnalytics(classId, continent)
      .then((data) => { if (active) setResult({ key: requestKey, analytics: data }); })
      .catch((reason: unknown) => { if (active) setResult({ key: requestKey, error: errorText(reason) }); });
    return () => { active = false; };
  }, [classId, continent, requestKey]);

  const current = result?.key === requestKey ? result : null;
  const analytics = current?.analytics ?? null;
  const error = current?.error ?? null;
  const summary = analytics?.summary;

  return (
    <section className={styles.assignments} aria-label={`${text.title}: ${schoolClass.name}`}>
      <div className={styles.analyticsHeader}>
        <div>
          <h3 className={styles.sectionTitle}>{text.title}</h3>
          <p className={styles.muted}>{text.hint}</p>
        </div>
        <label className={styles.analyticsFilter}>
          {gameText.continentLabel}
          <select
            className={styles.select}
            value={continent ?? ''}
            onChange={(event) => setContinent(isContinent(event.target.value) ? event.target.value : null)}
          >
            <option value="">{text.allContinents}</option>
            {CONTINENTS.map((value) => (
              <option key={value} value={value}>{continentName(value)}</option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {!analytics && !error && <AppLoadingSpinner label={text.loading} />}

      {analytics && summary && summary.students === 0 && <p className={styles.muted}>{text.noStudents}</p>}

      {analytics && summary && summary.students > 0 && (
        <>
          <div className={styles.kpis}>
            <div className={styles.kpi}>
              <strong>{summary.students}</strong>
              <span>{text.students}</span>
            </div>
            <div className={styles.kpi}>
              <strong>{summary.activeThisWeek}</strong>
              <span>{text.activeThisWeek}</span>
            </div>
            <div className={styles.kpi}>
              <strong>{summary.games}</strong>
              <span>{text.games}</span>
            </div>
            <div className={styles.kpi}>
              <strong>{percent(summary.accuracy)}</strong>
              <span>{text.accuracy}</span>
            </div>
          </div>

          <section className={styles.section}>
            <h4 className={styles.sectionTitle}>{text.weeklyTitle}</h4>
            <WeeklyChart weekly={analytics.weekly} />
          </section>

          {summary.answered === 0 ? (
            <p className={styles.muted}>{text.noGames}</p>
          ) : (
            <>
              <section className={styles.section}>
                <h4 className={styles.sectionTitle}>{text.categoriesTitle}</h4>
                <p className={styles.muted}>{text.categoriesHint}</p>
                <ul className={styles.meters}>
                  {analytics.categories.map(({ category, accuracy, answered }) => (
                    <li key={category} className={styles.meter}>
                      <span className={styles.meterLabel}>{categoryName(category)}</span>
                      <span className={styles.meterTrack}>
                        <span className={`${styles.meterFill} ${accuracyClass(accuracy)}`} style={{ width: `${accuracy}%` }} />
                      </span>
                      <span className={styles.meterValue}>
                        {accuracy} % <small>({answered})</small>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className={styles.section}>
                <h4 className={styles.sectionTitle}>{text.hardestTitle}</h4>
                <p className={styles.muted}>{text.hardestHint(analytics.rules.minAnswersPerQuestion)}</p>
                {analytics.hardestQuestions.length === 0 ? (
                  <p className={styles.muted}>{text.hardestEmpty}</p>
                ) : (
                  <div className={styles.tableScroll}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>{text.questionColumn}</th>
                          <th>{text.correctColumn}</th>
                          <th>{text.partialColumn}</th>
                          <th>{text.answersColumn}</th>
                          <th>{text.distanceColumn}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.hardestQuestions.map((question) => (
                          <tr key={question.id}>
                            <td>
                              {question.prompt}
                              <div className={styles.muted}>
                                {categoryName(question.category)}
                                {continent === null && ` · ${continentName(question.continent)}`}
                              </div>
                            </td>
                            <td>{question.accuracy} %</td>
                            <td>{question.partial}</td>
                            <td>{question.answered}</td>
                            <td>{question.medianDistanceKm === null ? '–' : `${question.medianDistanceKm.toLocaleString('sl-SI')} km`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          <section className={styles.section}>
            <h4 className={styles.sectionTitle}>{text.studentsTitle}</h4>
            <p className={styles.muted}>{text.studentsHint(analytics.rules.inactiveDays, analytics.rules.belowAveragePoints)}</p>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{text.studentColumn}</th>
                    <th>{text.gamesColumn}</th>
                    <th>{text.correctColumn}</th>
                    <th>{text.weakestColumn}</th>
                    <th>{text.lastPlayedColumn}</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.students.map((student) => (
                    <tr key={student.userId}>
                      <td>
                        {student.username}
                        {student.inactive && <span className={`${styles.badge} ${styles.badgeWarning}`}>{text.inactive}</span>}
                        {student.belowAverage && <span className={`${styles.badge} ${styles.badgeDanger}`}>{text.belowAverage}</span>}
                      </td>
                      <td>{student.games}</td>
                      <td>{percent(student.accuracy)}</td>
                      <td>
                        {student.weakestCategory
                          ? `${categoryName(student.weakestCategory.category)} (${student.weakestCategory.accuracy} %)`
                          : '–'}
                      </td>
                      <td>{lastPlayed(student.lastPlayedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </section>
  );
}

export default ClassAnalytics;
