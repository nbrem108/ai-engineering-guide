import { useMemo, useState } from 'react';
import { getTerm, terms as allTerms } from '../data/terms';
import { learningPaths } from '../data/paths';
import type { Term } from '../data/types';
import { gapRoutes, type GapRoute } from '../lib/gaps';
import type { ConceptGraph } from '../lib/graph';
import { pathProgress } from '../lib/progress';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { BandPill, Meter } from './primitives';

/**
 * Curated routes. A path answers "what should I learn next", which the
 * alphabetical catalog cannot.
 */
export function PathsView({
  graph,
  records,
  onSelectTerm,
  onStartDrill,
}: {
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [openId, setOpenId] = useState(learningPaths[0]?.id ?? '');
  const gaps = useMemo(() => gapRoutes(allTerms, graph, records), [graph, records]);

  return (
    <div className="pathsView">
      {gaps.length > 0 && (
        <section className="panel gapPanel">
          <div className="panelHeader">
            <h3>Routes out of your own gaps</h3>
          </div>
          <p className="panelNote">
            Built from your record rather than an author's plan: the shortest way through the concept graph from
            something you already hold to something you keep missing. Every step is a link the catalog actually claims.
          </p>
          {gaps.map((route) => (
            <GapRouteRow key={route.target.id} route={route} onSelectTerm={onSelectTerm} onStartDrill={onStartDrill} />
          ))}
        </section>
      )}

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

const reasonCopy: Record<GapRoute['reason'], string> = {
  misconception: 'You were certain and wrong about this one',
  weak: 'Not solid yet',
  unseen: 'Never studied',
};

function GapRouteRow({
  route,
  onSelectTerm,
  onStartDrill,
}: {
  route: GapRoute;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const routeTerms = route.steps.map((step) => step.term);
  return (
    <div className={`gapRoute ${route.reason === 'misconception' ? 'warn' : ''}`}>
      <div className="gapHead">
        <strong>{route.target.title}</strong>
        <small>{reasonCopy[route.reason]}</small>
      </div>

      <ol className="gapSteps">
        {route.steps.map((step, index) => (
          <li key={step.term.id} className={step.known ? 'known' : ''}>
            {index > 0 && <span className="gapArrow" aria-hidden="true">→</span>}
            <button type="button" className="gapStep" onClick={() => onSelectTerm(step.term.id)}>
              {step.term.title}
            </button>
          </li>
        ))}
      </ol>

      <p className="gapNote">
        {route.anchor
          ? `You already have ${route.anchor.title}. That is ${route.steps.length - 1} step${route.steps.length === 2 ? '' : 's'} from here.`
          : 'Nothing you have got solid yet connects to this one, so start with the concept itself.'}
      </p>

      <button type="button" className="secondary" onClick={() => onStartDrill(routeTerms, `Route to ${route.target.title}`)}>
        Drill this route
      </button>
    </div>
  );
}
