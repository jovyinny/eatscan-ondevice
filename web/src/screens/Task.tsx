import { useEffect, useState } from "react";
import { catalog, packForTier, type ModelPack } from "../lib/catalog";
import { choose, useTiers } from "../lib/tiers";
import { download, useModels } from "../lib/models";
import { NOTHING, runScan, type ScanOutput } from "../lib/scan";
import type { CheckedPhoto } from "../lib/quality";
import type { ScanTask } from "../lib/tasks";
import { FlowStrip, STAGE_CHECK, STAGE_RESULT, type FlowLive } from "../components/FlowStrip";
import { ModelAlert } from "../components/ModelAlert";
import { moodFor, PhotoStep, type PhotoState } from "../components/PhotoStep";
import { moodOf, ResultCard } from "../components/ResultCard";
import { Icon } from "../components/Icon";
import { AppPage, Hero, IconBadge, Step } from "../components/Ui";

export function Task({ task, index }: { task: ScanTask; index: number }) {
  const states = useModels();
  const installed = (p: ModelPack) => states[p.id]?.kind === "INSTALLED";
  const pack = packForTier(task.id, useTiers(), installed);
  const state = pack ? states[pack.id] : undefined;
  const ready = state?.kind === "INSTALLED";
  const tone = index % 2 ? "amber" : "primary";
  const [photo, setPhoto] = useState<PhotoState>({ kind: "EMPTY" });
  const good: CheckedPhoto | null = photo.kind === "CHECKED" && !photo.photo.quality.retake ? photo.photo : null;
  const [output, setOutput] = useState<ScanOutput | null>(null);

  // A good photo goes straight to reading; a new photo or another model size reads again.
  const packId = ready ? pack?.id : undefined;
  useEffect(() => {
    setOutput(null);
    if (!good || !pack || !packId) return;
    let live = true;
    runScan(task.id, pack, good.url)
      .catch((): ScanOutput => ({ lines: [], found: [], marks: [], verdict: NOTHING }))
      .then((o) => live && setOutput(o));
    return () => {
      live = false;
    };
  }, [good, packId, task.id]);

  const live = liveFor(photo, good, output);

  if (good && pack) {
    const sizes = catalog.packs.filter((p) => p.family === pack.family && installed(p));
    return (
      <AppPage title={task.title} withBack>
        <div className="result-page">
          <FlowStrip live={live} />
          {sizes.length > 1 && (
            <div className="row tight model-switch">
              <Icon name="memory" size={18} />
              {sizes.map((p) => (
                <button key={p.id} className={`filter-chip ${p.id === pack.id ? "on" : ""}`} disabled={!output && p.id !== pack.id}
                  onClick={() => choose(p.family, p.tier)}>
                  {p.tier === "SMALL" ? "Small" : "Medium"}
                </button>
              ))}
            </div>
          )}
          <ResultCard photo={good} output={output} />
          <PhotoStep enabled state={photo} onState={setPhoto} showCard={false} />
        </div>
      </AppPage>
    );
  }

  return (
    <AppPage title={task.title} withBack>
      <div className="hero-wrap">
        <Hero art={task.illustration} tone={tone} />
        <span className="hero-badge">
          <IconBadge icon={task.icon} tone={tone} size={56} sharedName={`icon-${task.id}`} />
        </span>
      </div>
      <FlowStrip live={live} />
      <div>
        <Step n={1} title="AI checks" state={ready ? "DONE" : "CURRENT"}>
          {!ready && <ModelAlert state={state} onGet={() => pack && download(pack)} />}
        </Step>
        <Step n={2} title="Photo" state={ready ? "CURRENT" : "LOCKED"}>
          <PhotoStep enabled={ready} state={photo} onState={setPhoto} />
        </Step>
        <Step n={3} title="Result" state="LOCKED" last />
      </div>
    </AppPage>
  );
}

function liveFor(photo: PhotoState, good: CheckedPhoto | null, output: ScanOutput | null): FlowLive | null {
  if (output) return { stage: STAGE_RESULT, mood: moodOf(output) };
  if (good) return { stage: STAGE_CHECK, mood: "SCANNING" };
  if (photo.kind === "EMPTY") return null;
  if (photo.kind === "CHECKING") return { stage: STAGE_CHECK, mood: "SCANNING" };
  return { stage: STAGE_CHECK, mood: moodFor(photo.photo) };
}
