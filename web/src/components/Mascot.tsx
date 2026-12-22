export type Mood = "HELLO" | "SCANNING" | "SUCCESS" | "ESTIMATE" | "ALERT" | "BLURRY" | "TOO_DARK" | "GLARE" | "OFFLINE" | "NOT_FOUND";

export const MOODS: Mood[] = ["HELLO", "SCANNING", "SUCCESS", "ESTIMATE", "ALERT", "BLURRY", "TOO_DARK", "GLARE", "OFFLINE", "NOT_FOUND"];

const ink = "var(--mascot-ink)";
const line = { stroke: ink, strokeWidth: 2.6, strokeLinecap: "round" as const, fill: "none" };

const arcPath = (cx: number, cy: number, r: number, start: number, sweep: number) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(start));
  const y1 = cy + r * Math.sin(rad(start));
  const x2 = cx + r * Math.cos(rad(start + sweep));
  const y2 = cy + r * Math.sin(rad(start + sweep));
  return `M${x1},${y1} A${r},${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x2},${y2}`;
};

const spiral = (cx: number, cy: number) => {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * 4 * Math.PI;
    const r = 0.9 * t;
    return `${cx + r * Math.cos(t)},${cy + r * Math.sin(t)}`;
  });
  return `M${pts.join(" L")}`;
};

const sparkle = (x: number, y: number, r: number) =>
  `M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r}Z`;

function Eyes({ look = false, lookAt = 0 }: { look?: boolean; lookAt?: number }) {
  return (
    <g className={look ? "m-look" : undefined} transform={lookAt ? `translate(${lookAt} 0)` : undefined}>
      {[41, 59].map((x) => (
        <g key={x} className="m-blink" style={{ transformOrigin: `${x}px 55px` }}>
          <ellipse cx={x} cy={55} rx={3.5} ry={4.5} fill={ink} />
          <circle cx={x - 1} cy={53.5} r={1.3} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

/** Sprout, the EatScan mascot. Same drawing as the Android app, animated with CSS. */
export function Mascot({ mood, size = 120 }: { mood: Mood; size?: number }) {
  return (
    <svg className="mascot" viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={mood.toLowerCase()}>
      <ellipse cx={50} cy={91.5} rx={24} ry={3.5} fill="#000" opacity={0.08} />
      <g className="m-bob">
        <line x1={50} y1={34} x2={50} y2={22} stroke="var(--mascot-leaf)" strokeWidth={3} strokeLinecap="round" />
        <g className="m-leaf-r">
          <ellipse cx={58} cy={18.5} rx={8} ry={4.5} fill="var(--mascot-leaf)" transform="rotate(-25 50 24)" />
        </g>
        <g className="m-leaf-l">
          <ellipse cx={42.5} cy={20} rx={6.5} ry={4} fill="var(--mascot-leaf-light)" transform="rotate(25 50 24)" />
        </g>
        <ellipse cx={50} cy={59} rx={30} ry={29} fill="var(--mascot-body)" />
        <ellipse cx={50} cy={75} rx={20} ry={9} fill="var(--mascot-body-shade)" />
        <circle cx={33} cy={65} r={4.5} fill="var(--mascot-cheek)" opacity={0.7} />
        <circle cx={67} cy={65} r={4.5} fill="var(--mascot-cheek)" opacity={0.7} />

        {(mood === "HELLO" || mood === "SUCCESS") && (
          <>
            <path d={arcPath(41, 57, 5, 200, 140)} {...line} />
            <path d={arcPath(59, 57, 5, 200, 140)} {...line} />
            <path d={arcPath(50, 64, 7, 20, 140)} {...line} />
          </>
        )}
        {mood === "SCANNING" && (
          <>
            <Eyes look />
            <circle cx={50} cy={68} r={2.6} fill={ink} />
          </>
        )}
        {mood === "BLURRY" && (
          <>
            <path className="m-spin" style={{ transformOrigin: "41px 55px" }} d={spiral(41, 55)} {...line} strokeWidth={1.8} />
            <path className="m-spin-rev" style={{ transformOrigin: "59px 55px" }} d={spiral(59, 55)} {...line} strokeWidth={1.8} />
            <path d="M42,69 q2,-3 4,0 q2,3 4,0 q2,-3 4,0 q2,3 4,0" {...line} strokeWidth={2.4} />
          </>
        )}
        {mood === "TOO_DARK" && (
          <>
            <path d="M36,56 H45 M55,56 H64" {...line} />
            <ellipse cx={50} cy={68.5} rx={4} ry={2.5} {...line} />
          </>
        )}
        {mood === "OFFLINE" && (
          <>
            <Eyes />
            <path d="M35,49 L44,46 M65,49 L56,46" {...line} strokeWidth={2.2} />
            <path d={arcPath(50, 74, 7, 210, 120)} {...line} />
          </>
        )}
        {mood === "GLARE" && (
          <>
            <path d="M36,52 L44,55.5 L36,59 M64,52 L56,55.5 L64,59" {...line} />
            <path d="M45,68 H55" {...line} />
          </>
        )}
        {mood === "ESTIMATE" && (
          <>
            <Eyes lookAt={2} />
            <path d="M55,45 L64,47" {...line} strokeWidth={2.2} />
            <path d={arcPath(54, 64, 5, 30, 110)} {...line} />
          </>
        )}
        {mood === "ALERT" && (
          <>
            {[41, 59].map((x) => (
              <g key={x}>
                <circle cx={x} cy={55} r={4.5} fill={ink} />
                <circle cx={x - 1} cy={53.5} r={1.6} fill="#fff" />
              </g>
            ))}
            <ellipse cx={50} cy={68.5} rx={4} ry={3.5} {...line} />
          </>
        )}
        {mood === "NOT_FOUND" && (
          <>
            <Eyes />
            <path d="M55,46 L64,44 M45,69 L55,67" {...line} />
          </>
        )}

        {mood === "HELLO" && (
          <g className="m-wave" style={{ transformOrigin: "78px 62px" }}>
            <line x1={78} y1={62} x2={90} y2={46} stroke="var(--mascot-body)" strokeWidth={8} strokeLinecap="round" />
          </g>
        )}
        {mood === "SCANNING" && (
          <g className="m-sweep">
            <circle cx={74} cy={70} r={9} fill="#fff" fillOpacity={0.6} stroke={ink} strokeWidth={3} />
            <line x1={80} y1={77} x2={88} y2={86} stroke={ink} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
        {mood === "SUCCESS" && (
          <g className="m-twinkle">
            <path d={sparkle(16, 34, 5)} fill="var(--mascot-amber)" />
            <path d={sparkle(84, 30, 4)} fill="var(--mascot-leaf)" />
            <path d={sparkle(88, 62, 3)} fill="var(--mascot-amber)" />
          </g>
        )}
        {mood === "ALERT" && (
          <g className="m-float">
            <line x1={84} y1={12} x2={84} y2={28} stroke="var(--mascot-alert)" strokeWidth={4} strokeLinecap="round" />
            <circle cx={84} cy={35} r={2.4} fill="var(--mascot-alert)" />
          </g>
        )}
        {mood === "BLURRY" && (
          <path d="M8,50 H15 M6,60 H14 M86,50 H93 M87,60 H95" stroke="var(--mascot-sky)" strokeWidth={2.4} strokeLinecap="round" />
        )}
        {mood === "TOO_DARK" && (
          <>
            <circle cx={82} cy={22} r={9} fill="var(--mascot-amber)" />
            <circle cx={86} cy={19} r={8} fill="var(--surface-container-low)" />
            <path className="m-float" d="M68,10 H75 L68,17 H75" fill="none" stroke="var(--mascot-sky)" strokeWidth={2} strokeLinecap="round" />
          </>
        )}
        {mood === "OFFLINE" && (
          <g opacity={0.9}>
            <circle cx={78} cy={20} r={7} fill="var(--mascot-sky)" fillOpacity={0.25} />
            <circle cx={86} cy={22} r={9} fill="var(--mascot-sky)" fillOpacity={0.25} />
            <rect x={72} y={21} width={22} height={8} fill="var(--mascot-sky)" fillOpacity={0.25} />
            <line x1={72} y1={14} x2={94} y2={32} stroke="var(--mascot-alert)" strokeWidth={2.6} strokeLinecap="round" />
          </g>
        )}
        {mood === "GLARE" && (
          <g>
            <circle cx={82} cy={20} r={7} fill="var(--mascot-amber)" />
            <g className="m-spin" style={{ transformOrigin: "82px 20px" }}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line key={a} x1={82} y1={8} x2={82} y2={4} stroke="var(--mascot-amber)" strokeWidth={2.4} strokeLinecap="round" transform={`rotate(${a} 82 20)`} />
              ))}
            </g>
          </g>
        )}
        {mood === "ESTIMATE" && (
          <path className="m-float" d="M74,17 q4,-4 8,0 q4,4 8,0 M74,25 q4,-4 8,0 q4,4 8,0" fill="none" stroke="var(--mascot-amber)" strokeWidth={3} strokeLinecap="round" />
        )}
        {mood === "NOT_FOUND" && (
          <g className="m-float">
            <path d="M76,18 C76,10 90,10 89,18 C88,23 82,23 82,29" fill="none" stroke="var(--mascot-amber)" strokeWidth={3} strokeLinecap="round" />
            <circle cx={82} cy={35} r={1.8} fill="var(--mascot-amber)" />
          </g>
        )}
      </g>
    </svg>
  );
}
