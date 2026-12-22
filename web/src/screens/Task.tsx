import { useState } from "react";
import { packForTier } from "../lib/catalog";
import { useTiers } from "../lib/tiers";
import { download, useModels } from "../lib/models";
import type { ScanTask } from "../lib/tasks";
import { FlowStrip, STAGE_CHECK, type FlowLive } from "../components/FlowStrip";
import { ModelAlert } from "../components/ModelAlert";
import { moodFor, PhotoStep, type PhotoState } from "../components/PhotoStep";
import { AppPage, Hero, IconBadge, Step } from "../components/Ui";

export function Task({ task, index }: { task: ScanTask; index: number }) {
  const states = useModels();
  const pack = packForTier(task.id, useTiers(), (p) => states[p.id]?.kind === "INSTALLED");
  const state = pack ? states[pack.id] : undefined;
  const ready = state?.kind === "INSTALLED";
  const tone = index % 2 ? "amber" : "primary";
  const [photo, setPhoto] = useState<PhotoState>({ kind: "EMPTY" });
  const good = photo.kind === "CHECKED" && !photo.photo.quality.retake;
  return (
    <AppPage title={task.title} withBack>
      <div className="hero-wrap">
        <Hero art={task.illustration} tone={tone} />
        <span className="hero-badge">
          <IconBadge icon={task.icon} tone={tone} size={56} sharedName={`icon-${task.id}`} />
        </span>
      </div>
      <FlowStrip live={liveFor(photo)} />
      <div>
        <Step n={1} title="AI checks" state={ready ? "DONE" : "CURRENT"}>
          {!ready && <ModelAlert state={state} onGet={() => pack && download(pack)} />}
        </Step>
        <Step n={2} title="Photo" state={!ready ? "LOCKED" : good ? "DONE" : "CURRENT"}>
          <PhotoStep enabled={ready} state={photo} onState={setPhoto} />
        </Step>
        <Step n={3} title="Result" state="LOCKED" last />
      </div>
    </AppPage>
  );
}

function liveFor(photo: PhotoState): FlowLive | null {
  if (photo.kind === "EMPTY") return null;
  if (photo.kind === "CHECKING") return { stage: STAGE_CHECK, mood: "SCANNING" };
  return photo.photo.quality.retake
    ? { stage: STAGE_CHECK, mood: moodFor(photo.photo) }
    : { stage: STAGE_CHECK, mood: "HELLO" };
}
