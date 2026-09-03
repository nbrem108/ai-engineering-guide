import { useEffect, useRef, useState } from 'react';
import { getTerm, terms } from '../data/terms';
import type { AtlasLayout } from '../lib/atlas';
import type { ConceptGraph } from '../lib/graph';
import { bandOf, type ReviewRecord } from '../lib/srs';

/**
 * The whole catalog on one canvas. Pan by dragging, zoom with the wheel.
 * Labels appear for hubs, the selected concept, anything on the route, and
 * everything once you are zoomed in far enough to read them.
 */

type View = { x: number; y: number; w: number; h: number };

const PAD = 70;
const MIN_ZOOM = 0.12;
const MAX_ZOOM = 1.4;

export function AtlasMap({
  layout,
  graph,
  records,
  centreId,
  routeIds,
  onSelect,
}: {
  layout: AtlasLayout;
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  centreId: string;
  routeIds: string[];
  onSelect: (id: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>(() => fit(layout));
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef<{ clientX: number; clientY: number; view: View; moved: boolean } | null>(null);

  useEffect(() => setView(fit(layout)), [layout]);

  // React's onWheel is passive, so the page would scroll under the map.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = toSvgPoint(svg, event.clientX, event.clientY);
      const factor = Math.exp(event.deltaY * 0.0015);
      setView((current) => zoomAt(current, point, factor, layout.size));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [layout.size]);

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    drag.current = { clientX: event.clientX, clientY: event.clientY, view, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const start = drag.current;
    if (!start) return;
    const scale = view.w / event.currentTarget.clientWidth;
    const dx = (event.clientX - start.clientX) * scale;
    const dy = (event.clientY - start.clientY) * scale;
    if (Math.abs(event.clientX - start.clientX) + Math.abs(event.clientY - start.clientY) > 3) start.moved = true;
    setView({ ...start.view, x: start.view.x - dx, y: start.view.y - dy });
  };
  const onPointerUp = () => {
    // Keep `moved` around for the click that fires right after pointerup.
    const start = drag.current;
    drag.current = null;
    if (start?.moved) suppressClick.current = true;
  };
  const suppressClick = useRef(false);
  const select = (id: string) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    onSelect(id);
  };

  // Fit-all shows category labels only; hubs get names once you zoom in a step,
  // everything gets a name once you are close enough to read them.
  const zoomedIn = view.w < layout.size * 0.5;
  const hubsLabelled = view.w < layout.size * 0.85;

  // Type-to-find: 252 tab stops is a poor way to reach one node by keyboard.
  const [query, setQuery] = useState('');
  const find = (value: string) => {
    setQuery(value);
    const match = terms.find((term) => term.title.toLowerCase() === value.trim().toLowerCase());
    const node = match && layout.nodes.get(match.id);
    if (!match || !node) return;
    onSelect(match.id);
    const w = layout.size * 0.35;
    setView((current) => ({ x: node.x - w / 2, y: node.y - (current.h / current.w) * w / 2, w, h: (current.h / current.w) * w }));
  };
  const fontSize = view.w / 70;
  const routeSet = new Set(routeIds);
  const routePoints = routeIds
    .map((id) => layout.nodes.get(id))
    .filter((node): node is NonNullable<typeof node> => Boolean(node))
    .map((node) => `${node.x},${node.y}`)
    .join(' ');

  return (
    <div className="atlasWrap">
      <div className="atlasToolbar">
        <button type="button" className="secondary" onClick={() => setView((current) => zoomAt(current, centreOf(current), 0.7, layout.size))}>
          Zoom in
        </button>
        <button type="button" className="secondary" onClick={() => setView((current) => zoomAt(current, centreOf(current), 1.4, layout.size))}>
          Zoom out
        </button>
        <button type="button" className="secondary" onClick={() => setView(fit(layout))}>
          Fit all
        </button>
        <label className="atlasFind">
          <span className="srOnly">Find a concept</span>
          <input list="atlas-term-titles" value={query} onChange={(event) => find(event.target.value)} placeholder="Find a concept" />
        </label>
        <datalist id="atlas-term-titles">
          {terms.map((term) => (
            <option key={term.id} value={term.title} />
          ))}
        </datalist>
        <span className="mapLegend">Drag to pan, scroll to zoom. Click a concept to select it.</span>
      </div>
      <svg
        ref={svgRef}
        className={`atlasSvg ${drag.current ? 'dragging' : ''}`}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        role="img"
        aria-label="Every concept in the catalog, clustered by category"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {layout.edges.map(([a, b]) => {
          const from = layout.nodes.get(a);
          const to = layout.nodes.get(b);
          if (!from || !to) return null;
          return <line key={`${a}-${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="atlasEdge" />;
        })}

        {routePoints && <polyline points={routePoints} className="routeLine" />}

        {layout.clusters.map((cluster) => {
          // Push the label outward from the atlas centre so it sits on the
          // quiet edge of its cluster instead of on top of the nodes.
          const mid = layout.size / 2;
          const dx = cluster.x - mid;
          const dy = cluster.y - mid;
          const length = Math.hypot(dx, dy) || 1;
          const offset = 34 + Math.sqrt(cluster.count) * 6;
          return (
            <text
              key={cluster.category}
              x={cluster.x + (dx / length) * offset}
              y={cluster.y + (dy / length) * offset}
              className="clusterLabel"
              fontSize={fontSize * 1.25}
              textAnchor="middle"
            >
              {cluster.category}
            </text>
          );
        })}

        {[...layout.nodes.values()].map((node) => {
          const term = getTerm(node.id);
          if (!term) return null;
          const degree = graph.degree.get(node.id) ?? 0;
          const selected = node.id === centreId;
          const labelled = zoomedIn || selected || (hubsLabelled && degree >= 7) || routeSet.has(node.id) || hover === node.id;
          return (
            <g
              key={node.id}
              className={`atlasNode band-${bandOf(records[node.id])} ${selected ? 'selected' : ''} ${routeSet.has(node.id) ? 'onRoute' : ''}`}
              transform={`translate(${node.x} ${node.y})`}
              role="button"
              tabIndex={0}
              onClick={() => select(node.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(node.id);
                }
              }}
              onPointerEnter={() => setHover(node.id)}
              onPointerLeave={() => setHover(null)}
            >
              <title>{`${term.title} · ${term.category}`}</title>
              <circle r={selected ? 7 : 3.5 + Math.min(degree, 10) * 0.35} />
              {labelled && (
                <text y={-(6 + fontSize * 0.4)} fontSize={fontSize} textAnchor="middle">
                  {term.title}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function fit(layout: AtlasLayout): View {
  const { minX, minY, maxX, maxY } = layout.bounds;
  return { x: minX - PAD, y: minY - PAD, w: maxX - minX + PAD * 2, h: maxY - minY + PAD * 2 };
}

function centreOf(view: View) {
  return { x: view.x + view.w / 2, y: view.y + view.h / 2 };
}

function zoomAt(view: View, point: { x: number; y: number }, factor: number, size: number): View {
  const w = Math.max(size * MIN_ZOOM, Math.min(size * MAX_ZOOM, view.w * factor));
  const ratio = w / view.w;
  const h = view.h * ratio;
  return { x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio, w, h };
}

function toSvgPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: point.x, y: point.y };
}
