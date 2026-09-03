import { getTerm } from '../data/terms';
import { edgesAmong, neighboursOf, type ConceptGraph } from '../lib/graph';
import { bandOf, type ReviewRecord } from '../lib/srs';

/**
 * One concept at the centre, direct connections on the inner ring, two-hop
 * concepts on the outer ring. Every drawn edge is a real `related` link:
 * centre to inner, inner to inner, and outer to whichever inner nodes it
 * actually touches.
 */

export const EGO_INNER_CAP = 14;
export const EGO_OUTER_CAP = 26;

export type EgoLayout = { inner: string[]; outer: string[]; innerTotal: number; outerTotal: number };

/**
 * Inner ring sorted by category so like sits beside like. Outer ring ordered
 * by inner parent so each two-hop concept lands near the node it hangs off.
 */
export function egoLayout(graph: ConceptGraph, centreId: string): EgoLayout {
  const direct = neighboursOf(graph, centreId);
  const inner = [...direct].sort((a, b) => sortKey(a).localeCompare(sortKey(b))).slice(0, EGO_INNER_CAP);
  const outer: string[] = [];
  const seen = new Set([centreId, ...inner]);
  let outerTotal = 0;
  for (const id of inner) {
    for (const next of neighboursOf(graph, id)) {
      if (seen.has(next)) continue;
      seen.add(next);
      outerTotal += 1;
      if (outer.length < EGO_OUTER_CAP) outer.push(next);
    }
  }
  return { inner, outer, innerTotal: direct.length, outerTotal };
}

function sortKey(id: string): string {
  const term = getTerm(id);
  return term ? `${term.category}|${term.title}` : id;
}

const SIZE = 900;
const MID = SIZE / 2;
const INNER_R = 145;
const OUTER_R = 255;

export function EgoMap({
  graph,
  records,
  centreId,
  routeIds,
  onSelect,
}: {
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  centreId: string;
  routeIds: string[];
  onSelect: (id: string) => void;
}) {
  const centre = getTerm(centreId);
  if (!centre) return null;

  const { inner, outer, innerTotal, outerTotal } = egoLayout(graph, centreId);
  const position = new Map<string, { x: number; y: number; angle: number }>();
  inner.forEach((id, index) => position.set(id, onRing(index, inner.length, INNER_R)));
  outer.forEach((id, index) => position.set(id, onRing(index, outer.length, OUTER_R)));

  const innerEdges = edgesAmong(graph, inner);
  const outerEdges: [string, string][] = [];
  for (const id of outer) {
    for (const next of neighboursOf(graph, id)) {
      if (inner.includes(next)) outerEdges.push([id, next]);
    }
  }

  const onRoute = (a: string, b: string) => {
    const i = routeIds.indexOf(a);
    const j = routeIds.indexOf(b);
    return i >= 0 && j >= 0 && Math.abs(i - j) === 1;
  };
  const routeSet = new Set(routeIds);
  const capped = inner.length < innerTotal || outer.length < outerTotal;

  return (
    <div>
      <svg viewBox="70 55 760 790" role="img" aria-label={`Concepts connected to ${centre.title}`} className="egoSvg">
        <circle cx={MID} cy={MID} r={OUTER_R} className="mapRing" />
        <circle cx={MID} cy={MID} r={INNER_R} className="mapRing" />

        {outerEdges.map(([a, b]) => (
          <Edge key={`${a}-${b}`} a={position.get(a)} b={position.get(b)} faint route={onRoute(a, b)} />
        ))}
        {innerEdges.map(([a, b]) => (
          <Edge key={`${a}-${b}`} a={position.get(a)} b={position.get(b)} route={onRoute(a, b)} />
        ))}
        {inner.map((id) => (
          <Edge key={`c-${id}`} a={{ x: MID, y: MID }} b={position.get(id)} route={onRoute(centreId, id)} />
        ))}

        {outer.map((id) => {
          const point = position.get(id) as { x: number; y: number; angle: number };
          const term = getTerm(id);
          if (!term) return null;
          const left = Math.cos(point.angle) < 0;
          const degrees = (point.angle * 180) / Math.PI + (left ? 180 : 0);
          return (
            <g key={id} className={`mapNode small band-${bandOf(records[id])} ${routeSet.has(id) ? 'onRoute' : ''}`} transform={`translate(${point.x} ${point.y})`} {...nodeProps(id, onSelect)}>
              <title>{`${term.title} · ${term.category}`}</title>
              <circle r={6} />
              <text transform={`rotate(${degrees})`} x={left ? -11 : 11} textAnchor={left ? 'end' : 'start'} dominantBaseline="middle">
                {clip(term.title, 30)}
              </text>
            </g>
          );
        })}

        {inner.map((id) => {
          const point = position.get(id) as { x: number; y: number };
          const term = getTerm(id);
          if (!term) return null;
          const lines = wrap(term.title);
          return (
            <g key={id} className={`mapNode band-${bandOf(records[id])} ${routeSet.has(id) ? 'onRoute' : ''}`} transform={`translate(${point.x} ${point.y})`} {...nodeProps(id, onSelect)}>
              <title>{`${term.title} · ${term.category}`}</title>
              <circle r={9} />
              <text y={22} textAnchor="middle">
                {lines.map((line, index) => (
                  <tspan key={line} x={0} dy={index === 0 ? 0 : 12}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}

        <g className="mapCentre">
          <circle cx={MID} cy={MID} r={40} />
          <text x={MID} y={MID} textAnchor="middle">
            {wrap(centre.title, 12).map((line, index, all) => (
              <tspan key={line} x={MID} dy={index === 0 ? `${-(all.length - 1) * 0.6}em` : '1.2em'}>
                {line}
              </tspan>
            ))}
          </text>
        </g>
      </svg>
      <p className="mapLegend">
        {inner.length} of {innerTotal} direct connections shown, {outer.length} of {outerTotal} two hops away.
        {capped ? ' Click a node to see what was cut.' : ''} Colour is how well you know each one.
      </p>
    </div>
  );
}

function Edge({ a, b, faint, route }: { a?: { x: number; y: number }; b?: { x: number; y: number }; faint?: boolean; route: boolean }) {
  if (!a || !b) return null;
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`mapEdge ${faint ? 'faint' : ''} ${route ? 'onRoute' : ''}`} />;
}

function nodeProps(id: string, onSelect: (id: string) => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => onSelect(id),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(id);
      }
    },
  };
}

function onRing(index: number, total: number, radius: number) {
  const angle = (index / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
  return { x: MID + Math.cos(angle) * radius, y: MID + Math.sin(angle) * radius, angle };
}

/** Greedy word wrap, at most three lines. */
export function wrap(title: string, max = 15): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of title.split(' ')) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function clip(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
