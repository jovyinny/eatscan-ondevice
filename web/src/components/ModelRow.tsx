import { useState } from "react";
import { formatSize, packSize, type ModelPack, type PackKind } from "../lib/catalog";
import { download, remove, type PackState } from "../lib/models";
import type { DownloadError } from "../lib/modelStore";
import { choose } from "../lib/tiers";
import { TASKS } from "../lib/tasks";
import { Icon, type IconName } from "./Icon";
import { IconBadge } from "./Ui";

export const ERROR_TEXT: Record<DownloadError, string> = {
  NETWORK: "No connection",
  CHECK_FAILED: "Bad file",
  NO_SPACE: "No space",
};

const KIND_ICON: Record<PackKind, IconName> = { TEXT: "textFields", FOOD: "focus" };
const TIER_LABEL = { SMALL: "Small", MEDIUM: "Medium" } as const;

/** Pick a size; one not on the device starts downloading and takes over when ready. */
function pick(pack: ModelPack, state: PackState) {
  choose(pack.family, pack.tier);
  if (state.kind !== "INSTALLED" && state.kind !== "DOWNLOADING") download(pack);
}

/** One model family: name and tasks on top, then each size with what it offers and its own control. */
export function ModelCard({ sizes, inUse, states }: { sizes: ModelPack[]; inUse: ModelPack; states: Record<string, PackState> }) {
  const [open, setOpen] = useState(false);
  const tasks = inUse.tasks.map((id) => TASKS.find((t) => t.id === id)?.title).join(" · ");
  return (
    <div className="group model-card">
      <button className="model-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <IconBadge icon={KIND_ICON[inUse.kind]} tone="tertiary" size={44} />
        <span className="grow model-info">
          <span className="title-medium">{inUse.name}</span>
          <span className="body-small muted ellipsis">{tasks}</span>
        </span>
        <span className={`chevron ${open ? "up" : ""}`}><Icon name="expand" size={24} /></span>
      </button>
      {open && (
        <div className="facts">
          <span className="muted">Runs</span><span>On device, offline</span>
          <span className="muted">License</span><span>{inUse.license}</span>
        </div>
      )}
      <div className="sizes">
        {sizes.map((p) => (
          <SizeOption key={p.id} pack={p} state={states[p.id]} inUse={p.id === inUse.id} />
        ))}
      </div>
    </div>
  );
}

function SizeOption({ pack, state, inUse }: { pack: ModelPack; state: PackState; inUse: boolean }) {
  return (
    <div className={`size-option ${inUse ? "in-use" : ""}`} role="radio" aria-checked={inUse} tabIndex={0}
      onClick={() => pick(pack, state)} onKeyDown={(e) => e.key === "Enter" && pick(pack, state)}>
      <span className="radio" />
      <span className="grow">
        <span className="row tight">
          <span className="title-small">{TIER_LABEL[pack.tier]} · {formatSize(packSize(pack))}</span>
          {inUse && <span className="tag strong">In use</span>}
        </span>
        <span className={`body-small ${state.kind === "FAILED" ? "error" : "muted"}`}>
          {state.kind === "FAILED" ? ERROR_TEXT[state.error] : pack.perk}
        </span>
      </span>
      <span className="swap-pop" key={state.kind} onClick={(e) => e.stopPropagation()}>
        {state.kind === "NOT_INSTALLED" && (
          <button className="icon-btn tonal" aria-label="Download" onClick={() => pick(pack, state)}>
            <Icon name="download" size={22} />
          </button>
        )}
        {state.kind === "DOWNLOADING" && (
          <button className="icon-btn ring" aria-label="Cancel" onClick={() => remove(pack)} style={{ "--p": state.progress } as React.CSSProperties}>
            <Icon name="close" size={16} />
          </button>
        )}
        {state.kind === "INSTALLED" && !inUse && (
          <button className="icon-btn" aria-label="Remove" onClick={() => remove(pack)}>
            <Icon name="delete" size={22} />
          </button>
        )}
        {state.kind === "FAILED" && (
          <button className="icon-btn tonal" aria-label="Retry" onClick={() => pick(pack, state)}>
            <Icon name="refresh" size={22} />
          </button>
        )}
      </span>
      {state.kind === "DOWNLOADING" && (
        <span className="progress flat"><span style={{ transform: `scaleX(${state.progress})` }} /></span>
      )}
    </div>
  );
}
