import { useState } from 'react';
import { getTerm } from '../data/terms';
import { learningPaths } from '../data/paths';
import type { Term } from '../data/types';
import { pathProgress } from '../lib/progress';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { BandPill, Meter } from './primitives';

/**
 * Curated routes. A path answers "what should I learn next", which the
 * alphabetical catalog cannot.
 */
export function PathsView({
  records,
  onSelectTerm,
  onStartDrill,
}: {
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [openId, setOpenId] = useState(learningPaths[0]?.id ?? '');

  return (
    <div className="pathsView">
      {learningPaths.map((path) => {
        const progress = pathProgress(path, records);
        const open = openId === path.id;
        return (
          <section key={path.id} className={`pathCard ${open ? 'open' : ''}`}>
            <button type="button" className="pathHeader" onClick={() => setOpenId(open ? '' : path.id)} aria-expanded={open}>
              <div>
                <h3>{path.title}</h3>
                <p>{path.blurb}</p>
              </div>
              <div className="pathScore">
                <strong>{progress.percent}%</strong>
                <small>
                  {progress.mastered}/{progress.total}
                </small>
              </div>
            </button>

            <Meter value={progress.percent / 100} label={path.title} />

            {open && (
              <div className="pathBody">
                <p className="pathOutcome">
                  <strong>You will be able to:</strong> {path.outcome}
                </p>

                {progress.stages.map((stage, index) => {
                  const stageTerms = stage.termIds.map(getTerm).filter((term): term is Term => Boolean(term));
                  const isCurrent = index === progress.currentStage;
                  return (
                    <div key={stage.title} className={`pathStage ${isCurrent ? 'current' : ''} ${stage.mastered === stage.total ? 'done' : ''}`}>
                      <div className="stageHeader">
                        <span className="stageIndex">{index + 1}</span>
                        <div>
                          <h4>{stage.title}</h4>
                          <p>{stage.goal}</p>
                        </div>
                        <span className="stageCount">
                          {stage.mastered}/{stage.total}
                        </span>
                      </div>
                      <div className="stageTerms">
                        {stageTerms.map((term) => (
                          <button key={term.id} type="button" className="stageTerm" onClick={() => onSelectTerm(term.id)}>
                            <span>{term.title}</span>
                            {bandOf(records[term.id]) !== 'unseen' && <BandPill band={bandOf(records[term.id])} />}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="secondary stageDrill"
                        onClick={() => onStartDrill(stageTerms, `${path.title} · ${stage.title}`)}
                      >
                        Drill this stage
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
