import { useEffect, useRef, useState } from "react";
import type { CheckedPhoto } from "../lib/quality";
import type { ExpiryStatus, Mark, MarkKind } from "../lib/expiry";
import type { ScanOutput } from "../lib/scan";
import type { TextLine } from "../lib/textReader";
import { Icon } from "./Icon";
import { Mascot, type Mood } from "./Mascot";

const STATUS_MOOD: Record<ExpiryStatus, Mood> = { GOOD: "SUCCESS", SOON: "ESTIMATE", EXPIRED: "ALERT", NOT_FOUND: "NOT_FOUND" };
const KIND_LABEL: Record<MarkKind, string> = { EXPIRY: "Expiry", MADE: "Made", OTHER: "Date" };

/** Two colours only: the status tone for what we found, neutral for the rest. */
type Tone = "reading" | "good" | "soon" | "expired" | "neutral";

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const moodOf = (output: ScanOutput | null): Mood =>
  !output ? "SCANNING" : output.expiry ? STATUS_MOOD[output.expiry.status] : output.lines.length ? "SUCCESS" : "NOT_FOUND";

function summary(output: ScanOutput | null): { headline: string; sub: string; tone: Tone } {
  if (!output) return { headline: "Reading", sub: "", tone: "reading" };
  const e = output.expiry;
  if (!e) return output.lines.length
    ? { headline: "Text read", sub: `${output.lines.length} lines`, tone: "neutral" }
    : { headline: "Nothing found", sub: "Move closer", tone: "neutral" };
  const date = e.expiry ? formatDate(e.expiry) : "";
  switch (e.status) {
    case "NOT_FOUND": return { headline: "No date found", sub: "Move closer", tone: "neutral" };
    case "EXPIRED": return { headline: "Expired", sub: `${-e.daysLeft!} days ago · ${date}`, tone: "expired" };
    case "SOON": return { headline: e.daysLeft === 0 ? "Use today" : `${e.daysLeft} day${e.daysLeft === 1 ? "" : "s"} left`, sub: date, tone: "soon" };
    default: return { headline: `${e.daysLeft} days left`, sub: date, tone: "good" };
  }
}

/** Answer first, then what was found, then a sheet with the boxed photo and every line read. */
export function ResultCard({ photo, output }: { photo: CheckedPhoto; output: ScanOutput | null }) {
  const [sheet, setSheet] = useState(false);
  const { headline, sub, tone } = summary(output);
  const marks = output?.expiry?.marks ?? [];
  const lines = output?.lines ?? [];
  return (
    <div className="result-card swap" data-tone={tone}>
      <div className="row">
        <span className="result-thumb">
          <AnnotatedPhoto photo={photo} lines={lines} marks={marks} crop dim={!!output} />
        </span>
        <span className="grow" />
        <Mascot mood={moodOf(output)} size={76} />
      </div>
      <div className="answer">
        <div className="answer-title">{headline}</div>
        {sub && <div className="body-medium">{sub}</div>}
        {!output && <div className="progress indeterminate"><span /></div>}
      </div>
      <FoundList lines={lines} marks={marks} />
      {lines.length > 0 && (
        <button className="btn btn-tonal-full" onClick={() => setSheet(true)}>
          <Icon name="focus" size={18} /> Details
        </button>
      )}
      {sheet && (
        <Sheet onClose={() => setSheet(false)}>
          <AnnotatedPhoto photo={photo} lines={lines} marks={marks} dim />
          <FoundList lines={lines} marks={marks} />
          <div className="title-small">Text</div>
          <div className="text-block">
            {lines.map((l, i) => <MarkedLine key={i} line={l} marks={marks.filter((m) => m.line === i)} />)}
          </div>
        </Sheet>
      )}
    </div>
  );
}

/** One row per kind; the strongest reading leads, repeats show as a count. */
function FoundList({ lines, marks }: { lines: TextLine[]; marks: Mark[] }) {
  if (!marks.length) return null;
  const kinds = (["EXPIRY", "MADE", "OTHER"] as MarkKind[]).filter((k) => marks.some((m) => m.kind === k));
  return (
    <div className="found">
      {kinds.map((k) => {
        const ms = marks.filter((m) => m.kind === k);
        const m = ms.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
        return (
          <div className="found-row" key={k}>
            <span className={`chip ${k === "EXPIRY" ? "lit" : ""}`}>{KIND_LABEL[k]}</span>
            <span className="title-medium grow">{lines[m.line].text.slice(m.start, m.end).trim()}</span>
            {ms.length > 1 && <span className="muted label">×{ms.length}</span>}
          </div>
        );
      })}
    </div>
  );
}

function MarkedLine({ line, marks }: { line: TextLine; marks: Mark[] }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const m of [...marks].sort((a, b) => a.start - b.start)) {
    if (m.start < at || m.end > line.text.length) continue;
    parts.push(line.text.slice(at, m.start));
    parts.push(<mark key={m.start} className={m.kind === "EXPIRY" ? "lit" : ""}>{line.text.slice(m.start, m.end)}</mark>);
    at = m.end;
  }
  parts.push(line.text.slice(at));
  return <div>{parts}</div>;
}

/** The photo with a box on every read line; found dates get a bold box in the status colour. */
function AnnotatedPhoto({ photo, lines, marks, crop = false, dim }: {
  photo: CheckedPhoto; lines: TextLine[]; marks: Mark[]; crop?: boolean; dim: boolean;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const kindOf = (i: number) => marks.filter((m) => m.line === i).map((m) => m.kind).sort()[0];
  return (
    <span className={`annotated ${crop ? "crop" : ""} ${dim ? "dim" : ""}`}>
      <img src={photo.url} alt="" onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
      {size && (
        <svg viewBox={`0 0 ${size.w} ${size.h}`} preserveAspectRatio={crop ? "xMidYMid slice" : "xMidYMid meet"}>
          {lines.map((l, i) => {
            const [x1, y1, x2, y2] = l.box;
            const k = kindOf(i);
            return (
              <rect key={i} x={x1} y={y1} width={x2 - x1} height={y2 - y1} rx={size.w / 160}
                className={k === "EXPIRY" ? "box lit" : k ? "box found" : "box"} vectorEffect="non-scaling-stroke" />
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
