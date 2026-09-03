import { useMemo } from 'react';
import { terms } from '../data/terms';
import type { Term } from '../data/types';
import { dueTerms, misconceptions, overallProgress, unseenTerms } from '../lib/progress';
import { createRng, hashSeed, shuffle } from '../lib/rng';
import { isoDay } from '../lib/storage';
import type { ReviewRecord } from '../lib/srs';
import type { StudyState } from '../lib/storage';
import { Meter, Stat } from './primitives';

/**
 * The landing view: what to do right now, rather than a wall of vocabulary.
 */
export function TodayView({
  state,
  records,
  streak,
  todayCount,
  persistent,
  onStartDrill,
  onSelectTerm,
  onSetGoal,
}: {
  state: StudyState;
  records: Record<string, ReviewRecord>;
  streak: number;
  todayCount: number;
  persistent: boolean;
  onStartDrill: (focus: Term[] | null, label: string | null) => void;
  onSelectTerm: (id: string) => void;
  onSetGoal: (goal: number) => void;
}) {
  const due = useMemo(() => dueTerms(terms, records), [records]);
  // Reshuffled once a day so the list is not the same eight API terms forever.
  const unseen = useMemo(() => shuffle(unseenTerms(terms, records), createRng(hashSeed(isoDay()))), [records]);
  const shaky = useMemo(() => misconceptions(terms, records), [records]);
  const overall = useMemo(() => overallProgress(terms, records), [records]);

  const goalPercent = Math.min(1, todayCount / Math.max(1, state.dailyGoal));
  const started = overall.studied > 0;

  return (
    <div className="todayView">
      {!persistent && (
        <p className="warningBar">
          Your browser is blocking local storage, so progress will not survive a refresh. Everything else still works.
        </p>
      )}

      <section className="heroPanel">
        <div className="heroCopy">
          <h2>
            {due.length > 0
              ? `${due.length} concept${due.length === 1 ? '' : 's'} due for review`
              : started
                ? 'Nothing is due. Good time to learn something new.'
                : 'Nothing scheduled yet. Start anywhere.'}
          </h2>
          <p className="heroLede">
            {shaky.length > 0
              ? `${shaky.length} concept${shaky.length === 1 ? '' : 's'} you were confident about but got wrong. Those come first.`
              : 'Reviews are scheduled by how well you actually knew each concept, not by how recently you saw it.'}
          </p>
          <div className="heroActions">
            <button type="button" className="primary" onClick={() => onStartDrill(due.length > 0 ? due : null, due.length > 0 ? 'Concepts due for review' : null)}>
              {due.length > 0 ? 'Review what is due' : 'Start a mixed drill'}
            </button>
            {shaky.length > 0 && (
              <button type="button" className="secondary" onClick={() => onStartDrill(shaky, 'Confident misses')}>
                Fix {shaky.length} misconception{shaky.length === 1 ? '' : 's'}
              </button>
            )}
            {unseen.length > 0 && (
              <button type="button" className="secondary" onClick={() => onStartDrill(unseen, 'Concepts you have never seen')}>
                Learn something new
              </button>
            )}
          </div>
        </div>

        <div className="heroStats">
          <Stat label="day streak" value={streak} hint="Consecutive days with at least one review" />
          <Stat label="reviewed today" value={todayCount} />
          <Stat label={`of ${overall.total} seen`} value={overall.studied} />
          <Stat label="best streak" value={state.longestStreak} />
        </div>
      </section>

      <section className="goalPanel">
        <div className="goalHeader">
          <h3>Daily goal</h3>
          <label>
            <span className="srOnly">Reviews per day</span>
            <input
              type="number"
              min={5}
              max={100}
              step={5}
              value={state.dailyGoal}
              onChange={(event) => onSetGoal(Number(event.target.value))}
            />
            <span>reviews/day</span>
          </label>
        </div>
        <Meter value={goalPercent} label="Daily goal" />
        <p>
          {todayCount >= state.dailyGoal
            ? `Goal met: ${todayCount} reviews today.`
            : `${state.dailyGoal - todayCount} more to hit today's goal.`}
        </p>
      </section>

      <div className="queueGrid">
        <QueueCard
          title="Due now"
          empty="Nothing is due. Reviews reappear as their intervals elapse."
          items={due.slice(0, 8)}
          onSelectTerm={onSelectTerm}
        />
        <QueueCard
          title="Confident misses"
          empty="No misconceptions on record. These appear when you answer wrong while certain."
          items={shaky.slice(0, 8)}
          onSelectTerm={onSelectTerm}
          tone={shaky.length > 0 ? 'warn' : undefined}
        />
        <QueueCard
          title="Never studied"
          empty="You have seen every concept in the catalog at least once."
          items={unseen.slice(0, 8)}
          onSelectTerm={onSelectTerm}
        />
      </div>
    </div>
  );
}

function QueueCard({
  title,
  items,
  empty,
  tone,
  onSelectTerm,
}: {
  title: string;
  items: Term[];
  empty: string;
  tone?: 'warn';
  onSelectTerm: (id: string) => void;
}) {
  return (
    <section className={`queueCard ${tone ?? ''}`}>
      <h3>
        {title} <span>{items.length > 0 ? items.length : ''}</span>
      </h3>
      {items.length === 0 ? (
        <p className="queueEmpty">{empty}</p>
      ) : (
        <ul>
          {items.map((term) => (
            <li key={term.id}>
              <button type="button" onClick={() => onSelectTerm(term.id)}>
                <span>{term.title}</span>
                <small>{term.category}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
