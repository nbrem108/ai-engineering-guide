import { getTerm, type Term } from '../data/terms';
import { relationBetween, relationCopy } from '../data/relations';
import { neighboursOf, type ConceptGraph } from '../lib/graph';
import { bandOf, masteryOf, type ReviewRecord } from '../lib/srs';
import { BandPill, Meter } from './primitives';

/**
 * The study card.
 * `related` renders as navigation, not as a comma-joined string, so the catalog
 * can actually be explored by following connections.
 */
export function TermDetail({
  term,
  graph,
  records,
  bookmarked,
  onNavigate,
  onToggleBookmark,
}: {
  term: Term;
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  bookmarked: boolean;
  onNavigate: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}) {
  const record = records[term.id];
  const neighbours = neighboursOf(graph, term.id);

  return (
    <article className="termCard">
      <div className="cardTop">
        <div className="cardMeta">
          <span className="metaCategory">{term.category}</span>
          <span className={`metaLevel level-${term.difficulty}`}>{term.difficulty}</span>
          {term.fdeTrack && <span className="metaTrack">{term.fdeTrack}</span>}
          <BandPill band={bandOf(record)} />
        </div>
        <button
          type="button"
          className={`bookmark ${bookmarked ? 'on' : ''}`}
          onClick={() => onToggleBookmark(term.id)}
          aria-pressed={bookmarked}
        >
          {bookmarked ? 'Saved' : 'Save'}
        </button>
      </div>

      <h2>{term.title}</h2>
      <p className="definition">{term.definition}</p>

      {record && record.seen > 0 && (
        <div className="masteryStrip">
          <Meter value={masteryOf(record)} label={`${term.title} mastery`} />
          <span>
            {record.correct}/{record.seen} correct
            {record.intervalDays >= 1 && ` · next review in ${Math.round(record.intervalDays)}d`}
            {record.misconception && ' · flagged as a confident miss'}
          </span>
        </div>
      )}

      {term.scenario && (
        <section className="fieldNote">
          <strong>In the field</strong>
          <p>{term.scenario}</p>
        </section>
      )}

      {term.visual && (
        <section className="visualCard" aria-label={`Walkthrough: ${term.visual.title}`}>
          <div className="visualHeader">
            <span>Walkthrough</span>
            <h3>{term.visual.title}</h3>
          </div>
          <ol className="visualFlow">
            {term.visual.steps.map((step, index) => (
              <li className="visualStep" key={`${step}-${index}`}>
                <span aria-hidden="true">{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <p className="visualCaption">{term.visual.caption}</p>
        </section>
      )}

      <div className="detailGrid">
        <InfoBlock title="Example" body={term.example} />
        <InfoBlock title="Why it matters" body={term.whyItMatters} />
        <InfoBlock title="How it goes wrong" body={term.pitfall} tone="warn" />
      </div>

      {neighbours.length > 0 && (
        <section className="relatedBlock">
          <h3>Connected concepts</h3>
          <div className="relatedRow">
            {neighbours.map((id) => {
              const neighbour = getTerm(id);
              if (!neighbour) return null;
              // Where the link has been typed, say what it does rather than
              // just that it exists. Direction matters, so an inbound edge is
              // phrased from the neighbour's side.
              const typed = relationBetween(term.id, id);
              const verb = typed
                ? typed.from === term.id
                  ? `${relationCopy[typed.rel].label} this`
                  : `this ${relationCopy[typed.rel].label} it`
                : null;
              return (
                <button key={id} type="button" className="relatedChip" onClick={() => onNavigate(id)}>
                  {neighbour.title}
                  <small>{verb ?? neighbour.category}</small>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="tagRow">
        {term.tags.map((tag) => (
          <span key={tag}>#{tag}</span>
        ))}
      </div>
    </article>
  );
}

function InfoBlock({ title, body, tone }: { title: string; body: string; tone?: 'warn' }) {
  return (
    <section className={`infoBlock ${tone ?? ''}`}>
      <h3>{title}</h3>
      <p>{body}</p>
    </section>
  );
}
