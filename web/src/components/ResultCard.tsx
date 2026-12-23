import { useEffect, useMemo, useRef, useState } from "react";
import type { CheckedPhoto } from "../lib/quality";
import type { Mark, MarkKind } from "../lib/expiry";
import type { ScanOutput } from "../lib/scan";
import type { TextLine } from "../lib/textReader";
import { foodRules } from "../lib/foods";
import { rowGroups } from "../lib/nutrition";
import type { Row, Tone } from "../lib/verdict";
import { Icon } from "./Icon";
import { Mascot, type Mood } from "./Mascot";

const TONE_MOOD: Record<Tone, Mood> = { GOOD: "SUCCESS", WARN: "ESTIMATE", BAD: "ALERT", INFO: "ESTIMATE", NONE: "NOT_FOUND" };

/** Kinds that carry the answer; they take the result colour, every other mark stays neutral. */
const STRONG = new Set<MarkKind>(["EXPIRY", "ALLERGEN", "VALUE"]);

/** A box to draw on the photo: strong in the result colour, marked in neutral, else a faint outline. */
interface Outline {
  box: [number, number, number, number];
  strong: boolean;
  marked: boolean;
  cls?: number;
}

type ColorOf = (cls?: number) => string | undefined;

export const moodOf = (output: ScanOutput | null): Mood => (output ? TONE_MOOD[output.verdict.tone] : "SCANNING");

/** Answer first, then what was found, then a sheet with the boxed photo and every line read. */
export function ResultCard({ photo, output }: { photo: CheckedPhoto; output: ScanOutput | null }) {
  const [sheet, setSheet] = useState(false);
  const verdict = output?.verdict;
  const lines = output?.lines ?? [];
  const marks = output?.marks ?? [];
  const outlines = useMemo<Outline[]>(() => {
    if (!output) return [];
    return [
      ...output.lines.map((l, i) => {
        const kinds = output.marks.filter((m) => m.line === i).map((m) => m.kind);
        return { box: l.box as Outline["box"], strong: kinds.some((k) => STRONG.has(k)), marked: kinds.length > 0 };
      }),
      ...output.found.map((d) => ({ box: d.box, strong: true, marked: true, cls: d.cls })),
    ];
  }, [output]);
  const rows = verdict?.rows ?? [];
  // Each food keeps its own colour from the rules, on its boxes and its row.
  const colorOf: ColorOf = (cls) => foodRules.foods.find((f) => f.cls === cls)?.color;
  const nameOf = (cls?: number) => foodRules.foods.find((f) => f.cls === cls)?.name;
  return (
    <div className="result-card swap" data-tone={verdict ? verdict.tone.toLowerCase() : "reading"}>
      <div className="row">
        <span className="result-thumb">
          <AnnotatedPhoto photo={photo} outlines={outlines} colorOf={colorOf} crop dim={!!output} />
        </span>
        <span className="grow" />
        <Mascot mood={moodOf(output)} size={76} />
      </div>
      <div className="answer">
        <div className="answer-title">{verdict?.headline ?? "Reading"}</div>
        {verdict?.detail && <div className="body-medium">{verdict.detail}</div>}
        {!output && <div className="progress indeterminate"><span /></div>}
      </div>
      <FoundList rows={rows.slice(0, 4)} />
      {verdict?.note && <p className="body-medium muted verdict-note">{verdict.note}</p>}
      {outlines.length > 0 && (
        <button className="btn btn-outline-full" onClick={() => setSheet(true)}>
          <Icon name="focus" size={18} /> Details
        </button>
      )}
      {sheet && (
        <Sheet onClose={() => setSheet(false)}>
          <AnnotatedPhoto photo={photo} outlines={outlines} colorOf={colorOf} nameOf={nameOf} dim />
          <FoundList rows={rows} />
          {verdict?.note && <p className="body-medium muted verdict-note">{verdict.note}</p>}
          {lines.length > 0 && (
            <>
              <div className="title-small">Text</div>
              <div className="text-block">
                {rowGroups(lines).map((r) => (
                  <div key={r[0]} className="text-row">
                    {r.map((i) => <MarkedLine key={i} line={lines[i]} marks={marks.filter((m) => m.line === i)} />)}
                  </div>
                ))}
              </div>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

function FoundList({ rows }: { rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <div className={`found-list ${rows.some((r) => r.sub) ? "roomy" : ""}`}>
      {rows.map((r, i) => (
        <div className="found-row" key={i}>
          {r.chip ? (
            <span className={`chip ${r.strong ? "lit" : ""}`} style={r.color ? { background: `color-mix(in srgb, ${r.color} 45%, transparent)` } : undefined}>{r.chip}</span>
          ) : r.color && <span className="swatch" style={{ background: r.color }} />}
          <span className="grow wrap">
            <span className="title-medium">{r.text}</span>
            {r.sub && <span className="body-medium muted found-sub">{r.sub}</span>}
          </span>
          {r.note && <span className={r.sub ? "note-pill" : "muted label"}>{r.note}</span>}
        </div>
      ))}
    </div>
  );
}

function MarkedLine({ line, marks }: { line: TextLine; marks: Mark[] }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const m of [...marks].sort((a, b) => a.start - b.start)) {
    if (m.start < at || m.end > line.text.length) continue;
    parts.push(line.text.slice(at, m.start));
    parts.push(<mark key={m.start} className={STRONG.has(m.kind) ? "lit" : ""}>{line.text.slice(m.start, m.end)}</mark>);
    at = m.end;
  }
  parts.push(line.text.slice(at));
  return <div>{parts}</div>;
}

/** The photo with every outline drawn over it, in the photo's own pixels. */
function AnnotatedPhoto({ photo, outlines, colorOf, nameOf, crop = false, dim }: {
  photo: CheckedPhoto; outlines: Outline[]; colorOf: ColorOf; nameOf?: (cls?: number) => string | undefined; crop?: boolean; dim: boolean;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const area = (b: Outline["box"]) => (b[2] - b[0]) * (b[3] - b[1]);
  const sorted = [...outlines].sort((a, b) => area(b.box) - area(a.box));
  return (
    <span className={`annotated ${crop ? "crop" : ""} ${dim ? "dim" : ""}`}>
      <img src={photo.url} alt="" onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
      {size && (
        <svg viewBox={`0 0 ${size.w} ${size.h}`} preserveAspectRatio={crop ? "xMidYMid slice" : "xMidYMid meet"}>
          {/* Big boxes first, so smaller boxes stay on top; name tags go last so no box covers them. */}
          {sorted.map(({ box: [x1, y1, x2, y2], strong, marked, cls }, i) => {
            const food = colorOf(cls);
            return (
              <g key={i}>
                {food && <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} rx={size.w / 160} className="box-edge" vectorEffect="non-scaling-stroke" />}
                <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} rx={size.w / 160}
                  className={strong ? "box lit" : marked ? "box found" : "box"} vectorEffect="non-scaling-stroke"
                  style={food ? { stroke: food, fill: "none" } : undefined} />
              </g>
            );
          })}
          {nameOf && sorted.map(({ box: [x1, y1], cls }, i) => {
            const food = colorOf(cls);
            const name = nameOf(cls);
            if (!food || !name) return null;
            const fs = size.w / 26;
            const w = fs * name.length * 0.62 + fs;
            return (
              <g key={`t${i}`} transform={`translate(${Math.min(x1, size.w - w)} ${y1})`}>
                <rect width={w} height={fs * 1.5} rx={fs / 3} fill={food} />
                <text x={fs / 2} y={fs * 1.1} fontSize={fs} fontWeight={600} fill="#1E201D">{name}</text>
              </g>
            );
          })}
        </svg>
      )}
    </span>
  );
}

/** A bottom sheet on the native dialog element: Escape, back gesture and backdrop all close it. */
function Sheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="sheet-body">
        <span className="sheet-handle" />
        {children}
      </div>
    </dialog>
  );
}
