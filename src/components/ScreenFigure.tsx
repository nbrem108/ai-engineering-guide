import type { MockScreen, RegionStyle, ScreenBox } from '../data/screens';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../data/screens';

/**
 * A mock screen, drawn as plain SVG from the design tokens.
 *
 * Same rule as the concept map: no drawing library, no baked palette. Every
 * fill and stroke is a CSS variable, so a wireframe is legible in all four
 * themes and correct in dark mode without a second asset. The geometry is
 * authored data; this file only decides what each `RegionStyle` looks like.
 *
 * Drawn in three passes, because a screen is a stack of overlapping boxes and
 * one pass loses whatever is underneath. Shapes go down first, largest to
 * smallest, so a container never paints over what sits inside it. Then every
 * label, so no surface can cover text — a dialog used to swallow the help line
 * printed inside it. Then the markers, which have to sit above everything or
 * the puzzle has no numbers.
 */
export function ScreenFigure({
  screen,
  placed,
  selected,
  highlighted,
  committed,
  answer,
  onSelect,
  onHover,
}: {
  screen: MockScreen;
  /** Title placed on each marker so far, by marker index. */
  placed: (string | undefined)[];
  selected: number | null;
  /** Marker the learner is pointing at, from here or from the slot list. */
  highlighted: number | null;
  committed: boolean;
  answer: string[];
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
}) {
  type Painted = ScreenBox & { style: RegionStyle; label?: string; muted: boolean; inset: boolean; key: string };

  const painted: Painted[] = [
    ...screen.chrome.map((box, index) => ({ ...box, muted: true, inset: false, key: `chrome-${index}` })),
    ...screen.regions.map((region) => ({
      x: region.x,
      y: region.y,
      w: region.w,
      h: region.h,
      style: region.style,
      label: region.label,
      muted: false,
      inset: true,
      key: `region-${region.termId}`,
    })),
  ];
  const byArea = [...painted].sort((a, b) => b.w * b.h - a.w * a.h);

  return (
    <svg
      className="screenFigure"
      viewBox={`0 0 ${SCREEN_WIDTH} ${SCREEN_HEIGHT}`}
      role="img"
      aria-label={`${screen.title}. ${screen.caption} ${screen.regions.length} parts are numbered for labelling.`}
    >
      <rect x={0} y={0} width={SCREEN_WIDTH} height={SCREEN_HEIGHT} className="screenGround" />

      {byArea.map((box) => (
        <BoxShape key={`shape-${box.key}`} box={box} style={box.style} muted={box.muted} />
      ))}

      {painted.map((box) =>
        box.label ? (
          <BoxLabel
            key={`label-${box.key}`}
            box={box}
            style={box.style}
            label={box.label}
            muted={box.muted}
            inset={box.inset}
          />
        ) : null,
      )}

      {screen.regions.map((region, index) => {
        const state = !committed ? '' : placed[index] === answer[index] ? 'correct' : 'wrong';
        return (
          <g
            key={region.termId}
            className={`screenRegion ${state} ${selected === index ? 'selected' : ''} ${
              highlighted === index ? 'highlighted' : ''
            } ${placed[index] ? 'placed' : ''}`}
            onClick={() => !committed && onSelect(index)}
            onMouseEnter={() => onHover(index)}
            onMouseLeave={() => onHover(null)}
          >
            <rect x={region.x} y={region.y} width={region.w} height={region.h} className="regionHit" rx={2} />
            <circle cx={region.x + 8} cy={region.y + 8} r={7} className="markerDot" />
            <text x={region.x + 8} y={region.y + 8} className="markerText" textAnchor="middle" dominantBaseline="central">
              {index + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const isCentred = (style: RegionStyle) => style === 'button' || style === 'danger' || style === 'chip';

function BoxShape({ box, style, muted }: { box: ScreenBox; style: RegionStyle; muted: boolean }) {
  const className = `screenBox box-${style} ${muted ? 'muted' : ''}`;

  if (style === 'rows') {
    return (
      <g className={className}>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} className="boxShape" rx={2} />
        {rowLines(box).map((y) => (
          <line key={y} x1={box.x + 6} x2={box.x + box.w - 6} y1={y} y2={y} className="boxRule" />
        ))}
      </g>
    );
  }

  if (style === 'bars') {
    return (
      <g className={className}>
        {barBlocks(box).map((bar, index) => (
          <rect key={index} x={bar.x} y={bar.y} width={bar.w} height={bar.h} className="boxBar" rx={2} />
        ))}
      </g>
    );
  }

  return (
    <g className={className}>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} className="boxShape" rx={style === 'chip' ? 6 : 2} />
    </g>
  );
}

/** `label` may carry newlines, which become stacked lines of text. */
function BoxLabel({
  box,
  style,
  label,
  muted,
  inset,
}: {
  box: ScreenBox;
  style: RegionStyle;
  label: string;
  muted: boolean;
  /** True for a labelled region: leaves room for the marker at its corner. */
  inset: boolean;
}) {
  const lines = label.split('\n');
  const centred = isCentred(style);
  // A marker sits at the top-left of every region, so a region's own text has
  // to start clear of it: nudged right when left-aligned, and re-centred in
  // whatever space is left when centred.
  const textX = box.x + (centred ? (inset ? (box.w + 14) / 2 : box.w / 2) : inset ? 19 : 6);
  // A tall container's label is its heading, and headings sit at the top.
  // Centring one drops a dialog's title into the middle of its own contents.
  const heading = (style === 'surface' || style === 'float') && box.h > 40;
  const baseY = heading ? box.y + 12 : box.y + box.h / 2 - ((lines.length - 1) * 11) / 2;

  return (
    <g className={`screenBox box-${style} ${muted ? 'muted' : ''}`}>
      {lines.map((line, index) => (
        <text
          key={line + index}
          x={textX}
          y={baseY + index * 11}
          className="boxLabel"
          textAnchor={centred ? 'middle' : 'start'}
          dominantBaseline="central"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

/** Evenly spaced rules inside a tabular box, skipping the header strip. */
function rowLines(box: ScreenBox): number[] {
  const out: number[] = [];
  for (let y = box.y + 24; y < box.y + box.h - 6; y += 18) out.push(y);
  return out;
}

/** Placeholder blocks: a wide bar and a short one per notional row. */
function barBlocks(box: ScreenBox): ScreenBox[] {
  const out: ScreenBox[] = [];
  for (let y = box.y + 6; y < box.y + box.h - 10; y += 26) {
    out.push({ x: box.x + 8, y, w: box.w * 0.55, h: 8 });
    out.push({ x: box.x + 8, y: y + 12, w: box.w * 0.3, h: 6 });
  }
  return out;
}
