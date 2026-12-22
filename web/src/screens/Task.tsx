import { useRef } from "react";
import { packFor } from "../lib/catalog";
import { download, useModels } from "../lib/models";
import type { ScanTask } from "../lib/tasks";
import { Icon } from "../components/Icon";
import { FlowStrip } from "../components/FlowStrip";
import { ModelAlert } from "../components/ModelAlert";
import { AppPage, Hero, IconBadge, Step } from "../components/Ui";

export function Task({ task, index }: { task: ScanTask; index: number }) {
  const states = useModels();
  const pack = packFor(task.id);
  const state = pack ? states[pack.id] : undefined;
  const ready = state?.kind === "INSTALLED";
  const tone = index % 2 ? "amber" : "primary";
  const camera = useRef<HTMLInputElement>(null);
  return (
    <AppPage title={task.title} withBack>
      <div className="hero-wrap">
        <Hero art={task.illustration} tone={tone} />
        <span className="hero-badge">
          <IconBadge icon={task.icon} tone={tone} size={56} sharedName={`icon-${task.id}`} />
        </span>
      </div>
      <FlowStrip />
      <div>
        <Step n={1} title="Get model" state={ready ? "DONE" : "CURRENT"}>
          {!ready && <ModelAlert state={state} onGet={() => pack && download(pack)} />}
        </Step>
        <Step n={2} title="Photo" state={ready ? "CURRENT" : "LOCKED"}>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden />
          <button className="btn btn-filled wide" disabled={!ready} onClick={() => camera.current?.click()}>
            <Icon name="camera" size={18} /> Camera
          </button>
        </Step>
        <Step n={3} title="Result" state="LOCKED" last />
      </div>
    </AppPage>
  );
}
