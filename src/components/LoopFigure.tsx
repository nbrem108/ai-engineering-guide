import type { CausalLoop, LoopEffect } from '../data/loops';

const WIDTH = 320;
const HEIGHT = 240;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const RADIUS = 84;
const CHAR = 5.2;
const LINE = 11;
const WRAP = 16;

/** Split a label into at most two lines near the middle. */
function wrap(label: string): string[] {
  if (label.length <= WRAP) return [label];
  const words = label.split(' ');
  let best: string[] = [label];
  let bestWidth = Infinity;
  for (let cut = 1; cut < words.length; cut += 1) {
    const lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    const width = Math.max(...lines.map((line) => line.length));
    if (width < bestWidth) {
      best = lines;
      bestWidth = width;
    }
  }
  return best;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;
const pointAt = (deg: number) => ({ x: CX + RADIUS * Math.cos(toRad(deg)), y: CY + RADIUS * Math.sin(toRad(deg)) });

/**
 * A causal loop drawn as a circle of quantities, from the design tokens.
 *
 * Plain SVG for the same reason as the map and the screens: every colour is a
 * variable, so it reads in all four themes. Nodes sit on one circle and each
 * arrow follows that circle to the next node. The arc is trimmed by how far
 * the label box extends *along the direction of travel*, which is why a wide
 * label at the top costs more of the arc than the same label at the side — a
 * fixed trim either collides with wide labels or leaves gaps at narrow ones.
 *
 * Each arc carries a numbered badge matching the row beside the figure. Once
 * committed, the number becomes the link's real sign, coloured by whether the
 * learner traced it right.
 */
export function LoopFigure({
  loop,
  order,
  chosen,
  committed,
  highlighted,
  onHover,
}: {
  loop: CausalLoop;
  /** Step number shown on each link, by link index. */
  order: number[];
  chosen: (LoopEffect | undefined)[];
  committed: boolean;
  highlighted: number | null;
  onHover: (link: number | null) => void;
}) {
  const size = loop.nodes.length;
  const nodes = loop.nodes.map((node, index) => {
    const angle = -90 + (index * 360) / size;
    const lines = wrap(node.label);
    const halfWidth = (Math.max(...lines.map((line) => line.length)) * CHAR) / 2 + 6;
    const halfHeight = (lines.length * LINE) / 2 + 4;
    // Distance along the tangent before leaving the label box.
    const sin = Math.abs(Math.sin(toRad(angle)));
    const cos = Math.abs(Math.cos(toRad(angle)));
    const exit = Math.min(sin > 0.01 ? halfWidth / sin : Infinity, cos > 0.01 ? halfHeight / cos : Infinity);
    const trim = ((exit + 7) / RADIUS) * (180 / Math.PI);
    return { ...pointAt(angle), angle, lines, halfWidth, halfHeight, trim };
  });

  const arcs = loop.links.map((link, index) => {
    const from = nodes[index];
    const to = nodes[(index + 1) % size];
    const start = from.angle + from.trim;
    let end = to.angle - to.trim;
    while (end <= start) end += 360;
    const mid = pointAt((start + end) / 2);
    const a = pointAt(start);
    const b = pointAt(end);
    return { link, index, path: `M ${a.x} ${a.y} A ${RADIUS} ${RADIUS} 0 0 1 ${b.x} ${b.y}`, mid };
  });

  const markerId = `loop-arrow-${loop.id}`;

  return (
    <svg
      className="loopFigure"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`A circle of ${size} quantities: ${loop.nodes.map((node) => node.label).join(', then ')}, then back to the start.`}
    >
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="loopArrowHead" />
        </marker>
      </defs>

      {arcs.map(({ index, path }) => (
        <path
          key={`arc-${index}`}
          d={path}
          className={`loopArc ${highlighted === index ? 'highlighted' : ''}`}
          markerEnd={`url(#${markerId})`}
        />
      ))}

      {nodes.map((node, index) => (
        <g key={`node-${index}`} className="loopNode">
          <rect
            x={node.x - node.halfWidth}
            y={node.y - node.halfHeight}
            width={node.halfWidth * 2}
            height={node.halfHeight * 2}
            rx={4}
          />
          {node.lines.map((line, lineIndex) => (
            <text
              key={lineIndex}
              x={node.x}
              y={node.y + (lineIndex - (node.lines.length - 1) / 2) * LINE}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {line}
            </text>
          ))}
        </g>
      ))}

      {arcs.map(({ link, index, mid }) => {
        const right = committed && chosen[index] === link.effect;
        const state = committed ? (right ? 'correct' : 'wrong') : chosen[index] ? 'placed' : '';
        const text = committed ? (link.effect === 'rises' ? '+' : '−') : String(order[index]);
        return (
          <g
            key={`badge-${index}`}
            className={`loopBadge ${state} ${highlighted === index ? 'highlighted' : ''}`}
            onMouseEnter={() => onHover(index)}
            onMouseLeave={() => onHover(null)}
          >
            <circle cx={mid.x} cy={mid.y} r={9} />
            <text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="central">
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
