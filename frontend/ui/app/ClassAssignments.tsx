import { useEffect, useState, type FormEvent } from 'react';
import type { AssignmentTopic, ClassAssignment, ClassAssignmentResults, Continent, SchoolClass } from '@/api/types';
import { createClassAssignment, getAssignmentResults, getClassAssignments } from '@/service/quizService';
import AppLoadingSpinner from './AppLoadingSpinner';
import { CONTINENTS, isContinent } from './continents';
import { continentName, gameText } from './gameText';
import styles from './ui.module.css';

const topics: AssignmentTopic[] = ['capitals', 'countries', 'cities', 'landforms', 'waters', 'seas', 'regions'];
const errorText = (error: unknown) => error instanceof Error ? error.message : gameText.errors.unknown;

function ClassAssignments({ schoolClass, onPlay }: {
  schoolClass: SchoolClass;
  onPlay: (assignment: ClassAssignment) => Promise<void>;
}) {
  const classId = schoolClass.id;
  const [assignments, setAssignments] = useState<ClassAssignment[] | null>(null);
  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<AssignmentTopic[]>([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [continent, setContinent] = useState<Continent>('europe');
  const [report, setReport] = useState<{ assignment: ClassAssignment; results: ClassAssignmentResults } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getClassAssignments(classId)
      .then((data) => { if (active) setAssignments(data); })
      .catch((reason: unknown) => { if (active) setError(errorText(reason)); });
    return () => { active = false; };
  }, [classId]);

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

  const publish = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const assignment = await createClassAssignment(classId, { title, topics: selected, questionCount, continent });
      setAssignments((current) => [assignment, ...(current ?? [])]);
      setTitle('');
    });
  };

  return (
    <section className={styles.assignments} aria-label={`Naloge razreda ${schoolClass.name}`}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!assignments && !error && <AppLoadingSpinner label="Nalaganje nalog …" />}
      {assignments?.length === 0 && <p className={styles.muted}>Razred še nima objavljenih nalog.</p>}
      {assignments && assignments.length > 0 && (
        <ul className={styles.classList}>
          {assignments.map((assignment) => (
            <li className={styles.classItem} key={assignment.id}>
              <div>
                <strong>{assignment.title}</strong>
                <div className={styles.muted}>
                  {continentName(assignment.continent ?? 'europe')} · Število vprašanj: {assignment.questionCount}
                </div>
              </div>
              {schoolClass.isOwner ? (
                <button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => void run(async () => {
                  const results = await getAssignmentResults(classId, assignment.id);
                  setReport({ assignment, results });
                })}>
                  Rezultati
                </button>
              ) : assignment.completed ? (
                <span className={styles.badge}>Oddano</span>
              ) : (
                <button type="button" className={styles.primaryButton} disabled={busy} onClick={() => void run(() => onPlay(assignment))}>
                  Reši nalogo
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {report && (
        <section>
          <h3 className={styles.sectionTitle}>{report.assignment.title}</h3>
          <p className={styles.muted}>Oddano: {report.results.submitted}</p>
          {report.results.submitted > 0 && (
            <table className={styles.table}>
              <thead>
                <tr><th>Vprašanje</th><th>Pravilno</th><th>Delno</th><th>Napačno</th></tr>
              </thead>
              <tbody>
                {report.results.questions.map(({ id, prompt, answered, correct, partial }) => (
                  <tr key={id}><td>{prompt}</td><td>{correct}</td><td>{partial}</td><td>{answered - correct - partial}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {schoolClass.isOwner && assignments && (
        <form className={styles.assignmentForm} onSubmit={publish}>
          <div className={styles.assignmentFields}>
            <label>
              Naslov naloge
              <input className={styles.input} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} required />
            </label>
            <label>
              {gameText.continentLabel}
              <select
                className={styles.select}
                value={continent}
                onChange={(event) => isContinent(event.target.value) && setContinent(event.target.value)}
              >
                {CONTINENTS.map((value) => (
                  <option key={value} value={value}>{continentName(value)}</option>
                ))}
              </select>
            </label>
            <label>
              Število vprašanj
              <input className={styles.input} type="number" min={Math.max(1, selected.length)} max={30} value={questionCount || ''} onChange={(event) => setQuestionCount(Number(event.target.value))} required />
            </label>
          </div>
          <fieldset className={styles.assignmentTopics}>
            <legend>Teme</legend>
            {topics.map((topic) => (
              <label key={topic}>
                <input type="checkbox" checked={selected.includes(topic)} onChange={(event) => {
                  setSelected(event.target.checked ? [...selected, topic] : selected.filter((item) => item !== topic));
                }} />
                {gameText.modeTexts[topic].name}
              </label>
            ))}
          </fieldset>
          <button type="submit" className={styles.primaryButton} disabled={busy || !title.trim() || !selected.length}>
            Objavi nalogo
          </button>
        </form>
      )}
    </section>
  );
}

export default ClassAssignments;
