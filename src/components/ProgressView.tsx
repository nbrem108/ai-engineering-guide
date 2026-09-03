import { useEffect, useMemo, useRef, useState } from 'react';
import { terms } from '../data/terms';
import type { Term } from '../data/types';
import {
  brierScore,
  calibrationRows,
  calibrationVerdict,
  MIN_SAMPLE,
  totalAnswered,
  type CalibrationRow,
} from '../lib/calibration';
import { activityGrid, misconceptions, overallProgress, progressByCategory, progressByTrack } from '../lib/progress';
import { clearRecordings, countRecordings, recordingsAvailable } from '../lib/recordings';
import type { ReviewRecord } from '../lib/srs';
import type { StudyState } from '../lib/storage';
import { confidenceLabels } from '../lib/types';
import { Meter, Stat } from './primitives';

export function ProgressView({
  state,
  records,
  onSelectTerm,
  onStartDrill,
  onExport,
  onImport,
  onReset,
}: {
  state: StudyState;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
  onExport: () => string;
  onImport: (raw: string) => boolean;
  onReset: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const overall = useMemo(() => overallProgress(terms, records), [records]);
  const byCategory = useMemo(() => progressByCategory(terms, records), [records]);
  const byTrack = useMemo(() => progressByTrack(terms, records), [records]);
  const shaky = useMemo(() => misconceptions(terms, records), [records]);
  const grid = useMemo(() => activityGrid(state), [state]);

  const maxCount = Math.max(1, ...grid.map((cell) => cell.count));

  return (
    <div className="progressView">
      <section className="progressHero">
        <div>
          <h2>{Math.round(overall.mastery * 100)}% average mastery</h2>
          <Meter value={overall.mastery} label="Overall mastery" />
        </div>
        <div className="heroStats">
          <Stat label="mastered" value={overall.bands.mastered} />
          <Stat label="solid" value={overall.bands.solid} />
          <Stat label="learning" value={overall.bands.learning} />
          <Stat label="shaky" value={overall.bands.shaky} />
          <Stat label="not started" value={overall.bands.unseen} />
        </div>
      </section>

      <section className="panel">
        <h3>Last 12 weeks</h3>
        <div className="activityGrid" role="img" aria-label="Daily review activity for the last 12 weeks">
          {grid.map((cell) => (
            <span
              key={cell.day}
              className="activityCell"
              title={`${cell.day}: ${cell.count} review${cell.count === 1 ? '' : 's'}`}
              style={{ opacity: cell.count === 0 ? 0.12 : 0.35 + (cell.count / maxCount) * 0.65 }}
            />
          ))}
        </div>
      </section>

      <CalibrationPanel state={state} />

      {shaky.length > 0 && (
        <section className="panel warn">
          <div className="panelHeader">
            <h3>Confident misses</h3>
            <button type="button" className="secondary" onClick={() => onStartDrill(shaky, 'Confident misses')}>
              Drill these {shaky.length}
            </button>
          </div>
          <p className="panelNote">
            You answered these wrong while marking yourself certain. That combination is worth more attention than a
            straightforward gap.
          </p>
          <div className="chipRow">
            {shaky.map((term) => (
              <button key={term.id} type="button" className="relatedChip" onClick={() => onSelectTerm(term.id)}>
                {term.title}
                <small>{term.category}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <h3>Weakest areas first</h3>
        <div className="breakdownList">
          {byCategory.map((row) => (
            <div key={row.key} className="breakdownRow">
              <div className="breakdownLabel">
                <strong>{row.key}</strong>
                <small>
                  {row.studied}/{row.total} studied
                </small>
              </div>
              <Meter value={row.mastery} label={row.key} />
              <button
                type="button"
                className="linkButton"
                onClick={() => onStartDrill(terms.filter((term) => term.category === row.key), row.key)}
              >
                Drill
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>FDE readiness tracks</h3>
        <div className="breakdownList">
          {byTrack.map((row) => (
            <div key={row.key} className="breakdownRow">
              <div className="breakdownLabel">
                <strong>{row.key}</strong>
                <small>
                  {row.studied}/{row.total} studied
                </small>
              </div>
              <Meter value={row.mastery} label={row.key} />
              <button
                type="button"
                className="linkButton"
                onClick={() => onStartDrill(terms.filter((term) => term.fdeTrack === row.key), `${row.key} track`)}
              >
                Drill
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>Your data</h3>
        <p className="panelNote">
          Progress lives only in this browser. Export it to move to another machine or keep a backup.
        </p>
        <RecordingsNote />
        <div className="dataActions">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const blob = new Blob([onExport()], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = 'field-guide-progress.json';
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export progress
          </button>
          <button type="button" className="secondary" onClick={() => fileRef.current?.click()}>
            Import progress
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="srOnly"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const ok = onImport(await file.text());
              if (!ok) window.alert('That file is not a valid progress export.');
              event.target.value = '';
            }}
          />
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (window.confirm('Erase all review history and streaks? This cannot be undone.')) onReset();
            }}
          >
            Reset progress
          </button>
        </div>
      </section>
    </div>
  );
}

/**
 * Confidence against reality.
 *
 * Mastery says what you know; this says whether you can tell. Both bars sit on
 * one track so the gap between the claim and the outcome is the thing you see
 * first, rather than two numbers you have to subtract yourself.
 */
function CalibrationPanel({ state }: { state: StudyState }) {
  const rows = useMemo(() => calibrationRows(state.calibration), [state.calibration]);
  const verdict = useMemo(() => calibrationVerdict(state.calibration), [state.calibration]);
  const brier = useMemo(() => brierScore(state.calibration), [state.calibration]);
  const answered = totalAnswered(state.calibration);

  return (
    <section className={`panel calibrationPanel tone-${verdict.tone}`}>
      <div className="panelHeader">
        <h3>Calibration</h3>
        <small className="panelCount">{answered} graded answers</small>
      </div>

      <p className="calibrationHeadline">{verdict.headline}</p>
      <p className="panelNote">{verdict.detail}</p>

      <div className="calibrationRows">
        {rows.map((row) => (
          <CalibrationBar key={row.level} row={row} />
        ))}
      </div>

      <p className="panelNote calibrationFoot">
        {brier === null || answered < MIN_SAMPLE
          ? `A Brier score appears after ${MIN_SAMPLE} answers. Before that it says more about the questions you happened to draw than about you.`
          : `Brier score ${brier.toFixed(3)} — squared error between what you claimed and what happened. 0 is perfect, 0.25 is a coin flip.`}
      </p>
    </section>
  );
}

function CalibrationBar({ row }: { row: CalibrationRow }) {
  const claimedPercent = Math.round(row.claimed * 100);
  const actualPercent = row.accuracy === null ? null : Math.round(row.accuracy * 100);
  const over = row.gap !== null && row.gap > 0;

  return (
    <div className="calibrationRow">
      <div className="calibrationLabel">
        <strong>{confidenceLabels[row.level]}</strong>
        <small>
          {row.answered === 0
            ? 'no answers yet'
            : `${row.correct}/${row.answered} right`}
        </small>
      </div>

      <div
        className="calibrationTrack"
        role="img"
        aria-label={`${confidenceLabels[row.level]}: claims ${claimedPercent}%, actual ${actualPercent === null ? 'not enough answers' : `${actualPercent}%`}`}
      >
        {actualPercent !== null && (
          <div className={`calibrationFill ${over ? 'over' : 'under'}`} style={{ width: `${actualPercent}%` }} />
        )}
        <div className="calibrationClaim" style={{ left: `${claimedPercent}%` }} />
      </div>

      <div className="calibrationNumbers">
        {actualPercent === null ? (
          <small className="calibrationThin">needs more answers</small>
        ) : (
          <>
            <strong>{actualPercent}%</strong>
            <small>claims {claimedPercent}%</small>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Teach-back clips are the only thing the app puts on disk that a learner
 * cannot read in an export, so the count and a way to delete them belong next
 * to everything else about their data rather than buried in the drill.
 */
function RecordingsNote() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    if (!recordingsAvailable()) return;
    countRecordings().then((total) => {
      if (live) setCount(total);
    });
    return () => {
      live = false;
    };
  }, []);

  if (count === null || count === 0) return null;

  return (
    <p className="panelNote">
      {count} spoken explanation{count === 1 ? '' : 's'} are stored in this browser and never uploaded.{' '}
      <button
        type="button"
        className="linkButton"
        onClick={async () => {
          if (!window.confirm(`Delete ${count} recorded explanation${count === 1 ? '' : 's'}?`)) return;
          await clearRecordings();
          setCount(0);
        }}
      >
        Delete them
      </button>
    </p>
  );
}
