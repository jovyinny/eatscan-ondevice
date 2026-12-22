import { Mascot, type Mood } from "./Mascot";

export const MOOD_COPY: Record<Mood, { title: string; body?: string }> = {
  HELLO: { title: "Hi!" },
  SCANNING: { title: "Reading…" },
  SUCCESS: { title: "Done" },
  ESTIMATE: { title: "Estimate" },
  BLURRY: { title: "Blurry", body: "Hold steady" },
  GLARE: { title: "Glare", body: "Tilt a little" },
  ALERT: { title: "Expired", body: "" },
  TOO_DARK: { title: "Too dark", body: "More light" },
  OFFLINE: { title: "Offline" },
  NOT_FOUND: { title: "Nothing found", body: "Move closer" },
};

export function StateView({ mood, size = 140, action, onAction }: {
  mood: Mood;
  size?: number;
  action?: string;
  onAction?: () => void;
}) {
  const copy = MOOD_COPY[mood];
  return (
    <div className="state">
      <Mascot mood={mood} size={size} />
      <h3 className="title-large">{copy.title}</h3>
      {copy.body && <p className="muted">{copy.body}</p>}
      {action && (
        <button className="btn btn-filled" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
