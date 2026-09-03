import { useMemo, useRef } from 'react';
import { terms } from '../data/terms';
import type { Term } from '../data/types';
import { activityGrid, misconceptions, overallProgress, progressByCategory, progressByTrack } from '../lib/progress';
import type { ReviewRecord } from '../lib/srs';
import type { StudyState } from '../lib/storage';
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
          <p className="eyebrow">Progress</p>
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
