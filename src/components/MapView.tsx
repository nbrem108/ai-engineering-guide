import { useMemo, useState } from 'react';
import { getTerm, terms } from '../data/terms';
import { exploreFrom, hubs, neighboursOf, shortestPath, type ConceptGraph } from '../lib/graph';
import { bandOf, type ReviewRecord } from '../lib/srs';

/**
 * The concept map.
 *
 * Rather than a hairball of 255 nodes, this shows one concept at the centre
 * with its direct connections around it and second-hop concepts beyond, laid
 * out on two rings. Clicking re-centres, which turns the catalog into
 * something you can wander through.
 */
export function MapView({
  graph,
  records,
  centreId,
  onSelect,
}: {
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  centreId: string;
  onSelect: (id: string) => void;
}) {
  const [trailTarget, setTrailTarget] = useState('');

  const centre = getTerm(centreId) ?? terms[0];
  const inner = useMemo(() => neighboursOf(graph, centre.id).slice(0, 12), [graph, centre.id]);
  const outer = useMemo(() => {
    const distances = exploreFrom(graph, centre.id, 2);
    return [...distances.entries()]
      .filter(([, hop]) => hop === 2)
      .map(([id]) => id)
      .slice(0, 18);
  }, [graph, centre.id]);

  const trail = useMemo(() => {
    if (!trailTarget) return [];
    const match = terms.find((term) => term.title.toLowerCase() === trailTarget.trim().toLowerCase());
    return match ? shortestPath(graph, centre.id, match.id) : [];
  }, [graph, centre.id, trailTarget]);

  const topHubs = useMemo(() => hubs(graph, 8), [graph]);

  const size = 640;
  const mid = size / 2;

  return (
    <div className="mapView">
      <aside className="mapSidebar">
        <div>
          <p className="eyebrow">Concept map</p>
          <h2>{centre.title}</h2>
          <p className="mapBlurb">{centre.definition}</p>
        </div>

        <label className="sidebarField">
          Route from here to…
          <input
            list="map-term-titles"
            value={trailTarget}
            onChange={(event) => setTrailTarget(event.target.value)}
            placeholder="e.g. Saga"
          />
        </label>
        <datalist id="map-term-titles">
          {terms.map((term) => (
            <option key={term.id} value={term.title} />
          ))}
        </datalist>

        {trailTarget && (
          <div className="trailBox">
            {trail.length > 1 ? (
              <>
                <strong>{trail.length - 1} hops</strong>
                <ol>
                  {trail.map((id) => (
                    <li key={id}>
                      <button type="button" className="linkButton" onClick={() => onSelect(id)}>
                        {getTerm(id)?.title ?? id}
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p>No route found. Try a title from the list.</p>
            )}
          </div>
        )}

        <div className="hubList">
          <h3>Well-connected starting points</h3>
          {topHubs.map((hub) => (
            <button key={hub.id} type="button" className="linkButton" onClick={() => onSelect(hub.id)}>
              {getTerm(hub.id)?.title ?? hub.id} <small>{hub.degree} links</small>
            </button>
          ))}
        </div>
      </aside>

      <div className="mapCanvas">
        {/* Cropped to the drawn content: a full 0 0 size size box leaves dead margin. */}
          <svg viewBox={`70 92 ${size - 140} ${size - 184}`} role="img" aria-label={`Concepts connected to ${centre.title}`}>
          <circle cx={mid} cy={mid} r={200} className="mapRing" />
          <circle cx={mid} cy={mid} r={120} className="mapRing" />

          {outer.map((id, index) => {
            const point = onRing(index, outer.length, 200, mid);
            return <line key={`l-${id}`} x1={mid} y1={mid} x2={point.x} y2={point.y} className="mapEdge faint" />;
          })}
          {inner.map((id, index) => {
            const point = onRing(index, inner.length, 120, mid);
            return <line key={`l-${id}`} x1={mid} y1={mid} x2={point.x} y2={point.y} className="mapEdge" />;
          })}

          {outer.map((id, index) => (
            <MapNode key={id} id={id} point={onRing(index, outer.length, 200, mid)} records={records} onSelect={onSelect} small />
          ))}
          {inner.map((id, index) => (
            <MapNode key={id} id={id} point={onRing(index, inner.length, 120, mid)} records={records} onSelect={onSelect} />
          ))}

          <g className="mapCentre">
            <circle cx={mid} cy={mid} r={46} />
            <text x={mid} y={mid} textAnchor="middle" dominantBaseline="middle">
              {truncate(centre.title, 16)}
            </text>
          </g>
        </svg>
        <p className="mapLegend">
          Inner ring: directly connected. Outer ring: two hops away. Colour shows how well you know each one. Click any concept to re-centre.
        </p>
      </div>
    </div>
  );
}

function MapNode({
  id,
  point,
  records,
  onSelect,
  small,
}: {
  id: string;
  point: { x: number; y: number };
  records: Record<string, ReviewRecord>;
  onSelect: (id: string) => void;
  small?: boolean;
}) {
  const term = getTerm(id);
  if (!term) return null;
  return (
    <g
      className={`mapNode band-${bandOf(records[id])} ${small ? 'small' : ''}`}
      transform={`translate(${point.x} ${point.y})`}
      onClick={() => onSelect(id)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onSelect(id);
      }}
    >
      <title>{`${term.title} — ${term.category}`}</title>
      <circle r={small ? 6 : 9} />
      <text y={small ? -12 : -16} textAnchor="middle">
        {truncate(term.title, small ? 14 : 18)}
      </text>
    </g>
  );
}

function onRing(index: number, total: number, radius: number, mid: number) {
  const angle = (index / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
  return { x: mid + Math.cos(angle) * radius, y: mid + Math.sin(angle) * radius };
}

function truncate(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
