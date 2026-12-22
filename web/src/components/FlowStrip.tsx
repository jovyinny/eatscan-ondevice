import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";
import { Mascot, type Mood } from "./Mascot";

/** Photo, Check (light and blur), Scan (model), Rules (our validation), Tips. */
const STAGES: { icon: IconName; label: string; mood: Mood; linger: number }[] = [
  { icon: "photo", label: "Photo", mood: "HELLO", linger: 300 },
  { icon: "tune", label: "Check", mood: "SCANNING", linger: 350 },
  { icon: "docScan", label: "Scan", mood: "SCANNING", linger: 350 },
  { icon: "factCheck", label: "Rules", mood: "ESTIMATE", linger: 750 },
  { icon: "lightbulb", label: "Tips", mood: "SUCCESS", linger: 2000 },
];
const RULES = 3;
const HOP_MS = 440;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sprout hops through the scan flow: arcs between stages, squashes on landing, cheers at the end. */
export function FlowStrip() {
  const [at, setAt] = useState(0);
  const [hop, setHop] = useState(0);
  const [mood, setMood] = useState<Mood>("HELLO");

  useEffect(() => {
    let alive = true;
    (async () => {
      while (alive) {
        setAt(0);
        setMood("HELLO");
        await wait(900);
        for (let i = 1; i < STAGES.length && alive; i++) {
          const stage = STAGES[i];
          setHop((h) => h + 1);
          setAt(i);
          await wait(HOP_MS);
          setMood(stage.mood);
          await wait(stage.linger);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const pct = (i: number) => `${(i / (STAGES.length - 1)) * 100}%`;
  return (
    <div className="flow" style={{ "--hop": `${HOP_MS}ms` } as React.CSSProperties}>
      <div className="flow-lane">
        <div className="flow-sprout" style={{ left: pct(at) }}>
          <div className={hop ? "flow-hop" : undefined} key={hop}>
            <Mascot mood={mood} size={40} />
          </div>
        </div>
      </div>
      <div className="flow-track">
        <span className="flow-fill" style={{ width: pct(at) }} />
        {STAGES.map((s, i) => (
          <span
            key={s.label}
            className={`flow-node ${i <= at ? (i === RULES ? "on amber" : "on") : ""} ${i === at ? "now" : ""}`}
            style={{ left: pct(i) }}
          >
            <Icon name={s.icon} size={20} />
            <span className="flow-label">{s.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
