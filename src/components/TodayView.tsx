import { useMemo } from 'react';
import { learningPaths } from '../data/paths';
import { terms } from '../data/terms';
import type { Term } from '../data/types';
import { suggestLoop } from '../lib/loops';
import { dueTerms, misconceptions, overallProgress, suggestPath, unseenTerms } from '../lib/progress';
import { createRng, hashSeed, shuffle } from '../lib/rng';
import { bandOf, type MasteryBand, type ReviewRecord } from '../lib/srs';
import { isoDay, type StudyState } from '../lib/storage';

type Destination = 'deck' | 'loops' | 'paths' | 'progress';

/**
 * The landing view: what to do right now, rather than a wall of vocabulary.
 *
 * One card says where to start and how far today has got; everything else is
 * a smaller card beside it. The order of the cards is the order of value:
 * confident misses before due reviews before anything new.
 */
export function TodayView({
  state,
  records,
  todayCount,
  persistent,
  onStartDrill,
  onSelectTerm,
  onSetGoal,
  onOpen,
}: {
  state: StudyState;
  records: Record<string, ReviewRecord>;
  todayCount: number;
  persistent: boolean;
  onStartDrill: (focus: Term[] | null, label: string | null) => void;
  onSelectTerm: (id: string) => void;
  onSetGoal: (goal: number) => void;
  onOpen: (destination: Destination) => void;
}) {
  const due = useMemo(() => dueTerms(terms, records), [records]);
  // Reshuffled once a day so the list is not the same eight API terms forever.
  const unseen = useMemo(() => shuffle(unseenTerms(terms, records), createRng(hashSeed(isoDay()))), [records]);
  const shaky = useMemo(() => misconceptions(terms, records), [records]);
  const overall = useMemo(() => overallProgress(terms, records), [records]);
  const path = useMemo(() => suggestPath(learningPaths, records), [records]);
  const loop = useMemo(() => suggestLoop(records), [records]);

  const goal = Math.max(1, state.dailyGoal);
  const remaining = Math.max(0, state.dailyGoal - todayCount);
  const started = overall.studied > 0;

  const headline =
    due.length > 0
      ? `${due.length} due.${remaining > 0 ? ` ${remaining} more and today counts.` : ' Today already counts.'}`
      : started
        ? 'Nothing due. Good time to learn something new.'
        : 'Nothing scheduled yet. Start anywhere.';
  const lede =
    shaky.length > 0
      ? `${shaky.length} ${shaky.length === 1 ? 'is a confident miss' : 'are confident misses'}. They come first, because certainty is what you are retraining.`
      : 'Reviews are scheduled by how well you actually knew each concept, not by how recently you saw it.';

  const stage = path && path.currentStage >= 0 ? path.stages[path.currentStage] : null;
  const stageTerms = stage
    ? stage.termIds.map((id) => terms.find((term) => term.id === id)).filter((term): term is Term => Boolean(term))
    : [];

  return (
    <div className="todayView">
      {!persistent && (
        <p className="warningBar">
          Your browser is blocking local storage, so progress will not survive a refresh. Everything else still works.
        </p>
      )}

      <section className="todayHero">
        <GoalRing done={todayCount} goal={goal} />
        <div className="todayHeroCopy">
          <h2>{headline}</h2>
          <p className="heroLede">{lede}</p>
          {/* The daily deck is the review: quick, swipeable, weighted toward
              what you are weakest on. A drill is the deeper test, one tap away. */}
          <div className="heroActions">
            <button type="button" className="primary big" onClick={() => onOpen('deck')}>
              Start today's deck
            </button>
            {shaky.length > 0 ? (
              <button type="button" className="secondary big" onClick={() => onStartDrill(shaky, 'Confident misses')}>
                Drill {shaky.length} confident {shaky.length === 1 ? 'miss' : 'misses'}
              </button>
            ) : due.length > 0 ? (
              <button type="button" className="secondary big" onClick={() => onStartDrill(due, 'Concepts due for review')}>
                Drill all {due.length} due
              </button>
            ) : (
              <button type="button" className="secondary big" onClick={() => onStartDrill(null, null)}>
                Mixed drill
              </button>
            )}
          </div>
          <label className="goalField">
            Daily goal
            <input
              type="number"
              min={5}
              max={100}
              step={5}
              value={state.dailyGoal}
              onChange={(event) => onSetGoal(Number(event.target.value))}
            />
            reviews
          </label>
        </div>
      </section>

      <div className="todayGrid">
        {shaky.length > 0 && (
          <TermCard
            title="Confident misses"
            tone="attention"
            items={shaky.slice(0, 4)}
            total={shaky.length}
            onSelectTerm={onSelectTerm}
          />
        )}

        <TermCard
          title="Due now"
          items={due.slice(0, 5)}
          total={due.length}
          empty="Nothing is due. Reviews reappear as their intervals elapse."
          onSelectTerm={onSelectTerm}
        />

        {path && stage && (
          <section className="todayCard">
            <span className="cardLabel">Continue a path</span>
            <strong className="cardHeadline">{path.path.title}</strong>
            <div className="stageBar" aria-label={`Stage ${path.currentStage + 1} of ${path.stages.length}`}>
              {path.stages.map((item, index) => (
                <span
                  key={item.title}
                  className={index < path.currentStage ? 'done' : index === path.currentStage ? 'now' : ''}
                />
              ))}
            </div>
            <span className="cardDetail">
              Stage {path.currentStage + 1} · {stage.title}
            </span>
            <div className="cardActions">
              <button type="button" className="linkButton strong" onClick={() => onStartDrill(stageTerms, `${path.path.title}: ${stage.title}`)}>
                Drill this stage
              </button>
              <button type="button" className="linkButton" onClick={() => onOpen('paths')}>
                All paths
              </button>
            </div>
          </section>
        )}

        {loop && (
          <section className="todayCard">
            <span className="cardLabel">Loop to trace</span>
            <strong className="cardHeadline">{loop.title}</strong>
            <LoopGlyph size={loop.nodes.length} />
            <span className="cardDetail">{loop.setting}</span>
            <div className="cardActions">
              <button type="button" className="linkButton strong" onClick={() => onOpen('loops')}>
                Trace it
              </button>
            </div>
          </section>
        )}

        <section className="todayCard wide">
          <div className="cardTop">
            <span className="cardLabel">Mastery</span>
            <span className="cardCount">
              {overall.studied} / {overall.total} seen
            </span>
          </div>
          <MasteryGrid records={records} />
          <div className="bandKey">
            {(['shaky', 'learning', 'solid', 'mastered'] as MasteryBand[]).map((band) => (
              <span key={band}>
                <i className={`band-${band}`} aria-hidden="true" />
                {band} {overall.bands[band]}
              </span>
            ))}
          </div>
          <div className="cardActions">
            <button type="button" className="linkButton strong" onClick={() => onOpen('progress')}>
              See where you stand
            </button>
            <span className="cardDetail">Best streak {state.longestStreak} days</span>
          </div>
        </section>

        {unseen.length > 0 && (
          <TermCard
            title="Never studied"
            items={unseen.slice(0, 5)}
            total={unseen.length}
            action={{ label: 'Learn five new', run: () => onStartDrill(unseen.slice(0, 5), 'Concepts you have never seen') }}
            onSelectTerm={onSelectTerm}
          />
        )}
      </div>
    </div>
  );
}

/** Today's reviews against the daily goal, as a ring that fills. */
function GoalRing({ done, goal }: { done: number; goal: number }) {
  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.min(1, done / goal) * circumference;
  return (
    <svg className="goalRing" viewBox="0 0 160 160" role="img" aria-label={`${done} of ${goal} reviews today`}>
      <circle cx="80" cy="80" r={radius} className="goalRingTrack" />
      <circle
        cx="80"
        cy="80"
        r={radius}
        className={`goalRingFill ${done === 0 ? 'empty' : ''}`}
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 80 80)"
      />
      <text x="80" y="78" textAnchor="middle" className="goalRingValue">
        {done}
      </text>
      <text x="80" y="102" textAnchor="middle" className="goalRingLabel">
        of {goal} today
      </text>
    </svg>
  );
}

/**
 * Every concept in the catalog as one square, coloured by mastery and grouped
 * by category, so the whole of what there is to learn is visible at a glance.
 */
function MasteryGrid({ records }: { records: Record<string, ReviewRecord> }) {
  const columns = 40;
  const cell = 6;
  const gap = 2;
  const ordered = useMemo(() => [...terms].sort((a, b) => a.category.localeCompare(b.category)), []);
  const rows = Math.ceil(ordered.length / columns);
  return (
    <svg
      className="masteryGrid"
      viewBox={`0 0 ${columns * (cell + gap)} ${rows * (cell + gap)}`}
      role="img"
      aria-label="Every concept as one square, coloured by mastery"
    >
      {ordered.map((term, index) => (
        <rect
          key={term.id}
          x={(index % columns) * (cell + gap)}
          y={Math.floor(index / columns) * (cell + gap)}
          width={cell}
          height={cell}
          rx={1.5}
          className={`band-${bandOf(records[term.id])}`}
        />
      ))}
    </svg>
  );
}

function LoopGlyph({ size }: { size: number }) {
  const points = Array.from({ length: size }, (_, index) => {
    const angle = ((-90 + (index * 360) / size) * Math.PI) / 180;
    return { x: 120 + 92 * Math.cos(angle), y: 44 + 30 * Math.sin(angle) };
  });
  return (
    <svg className="loopGlyph" viewBox="0 0 240 88" aria-hidden="true">
      <ellipse cx="120" cy="44" rx="92" ry="30" />
      {points.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r="7" className={index === 0 ? 'lead' : ''} />
      ))}
    </svg>
  );
}

function TermCard({
  title,
  items,
  total,
  empty,
  tone,
  action,
  onSelectTerm,
}: {
  title: string;
  items: Term[];
  total: number;
  empty?: string;
  tone?: 'attention';
  action?: { label: string; run: () => void };
  onSelectTerm: (id: string) => void;
}) {
  return (
    <section className={`todayCard ${tone ?? ''}`}>
      <div className="cardTop">
        <span className="cardLabel">{title}</span>
        {total > 0 && <span className="cardCount">{total}</span>}
      </div>
      {items.length === 0 ? (
        <p className="cardDetail">{empty}</p>
      ) : (
        <ul className="termTiles">
          {items.map((term) => (
            <li key={term.id}>
              <button type="button" onClick={() => onSelectTerm(term.id)}>
                <strong>{term.title}</strong>
                <span>{term.category}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {action && (
        <div className="cardActions">
          <button type="button" className="linkButton strong" onClick={action.run}>
            {action.label}
          </button>
        </div>
      )}
    </section>
  );
}
