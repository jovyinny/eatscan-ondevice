import { catalog, formatSize, packSize, type ModelPack, type PackKind } from "../lib/catalog";
import { download, remove, type PackState } from "../lib/models";
import type { DownloadError } from "../lib/modelStore";
import { TASKS } from "../lib/tasks";
import { Icon, type IconName } from "./Icon";
import { IconBadge } from "./Ui";

export const ERROR_TEXT: Record<DownloadError, string> = {
  NETWORK: "No connection",
  CHECK_FAILED: "Bad file",
  NO_SPACE: "No space",
};

const KIND_ICON: Record<PackKind, IconName> = { TEXT: "textFields", FOOD: "focus" };

/** One model in the Models list: what it is, which tasks use it, and one control for its state. */
export function ModelRow({ pack, state }: { pack: ModelPack; state: PackState }) {
  const isDefault = Object.values(catalog.defaults).includes(pack.id);
  return (
    <div className="model-row">
      <div className="row">
        <IconBadge icon={KIND_ICON[pack.kind]} tone="tertiary" size={44} />
        <div className="grow model-info">
          <div className="row tight">
            <span className="title-medium ellipsis">{pack.name}</span>
            {isDefault && <span className="tag">Default</span>}
          </div>
          <div className={`body-small ellipsis ${state.kind === "FAILED" ? "error" : "muted"}`}>
            {state.kind === "FAILED" ? ERROR_TEXT[state.error] : `${formatSize(packSize(pack))} · ${pack.license}`}
          </div>
          <div className="task-dots">
            {pack.tasks.map((id) => {
              const i = TASKS.findIndex((t) => t.id === id);
              return (
                <span key={id} className={`task-dot badge-${i % 2 ? "amber" : "primary"}`} title={TASKS[i]?.title}>
                  <Icon name={TASKS[i]?.icon ?? "scan"} size={13} />
                </span>
              );
            })}
          </div>
        </div>
        <span className="swap-pop" key={state.kind}>
          {state.kind === "NOT_INSTALLED" && (
            <button className="icon-btn tonal" aria-label="Download" onClick={() => download(pack)}>
              <Icon name="download" size={22} />
            </button>
          )}
          {state.kind === "DOWNLOADING" && (
            <button className="icon-btn ring" aria-label="Cancel" onClick={() => remove(pack)} style={{ "--p": state.progress } as React.CSSProperties}>
              <Icon name="close" size={16} />
            </button>
          )}
          {state.kind === "INSTALLED" && (
            <span className="row tight">
              <span className="ok"><Icon name="checkCircle" size={24} /></span>
              <button className="icon-btn" aria-label="Remove" onClick={() => remove(pack)}>
                <Icon name="delete" size={22} />
              </button>
            </span>
          )}
          {state.kind === "FAILED" && (
            <button className="icon-btn tonal" aria-label="Retry" onClick={() => download(pack)}>
              <Icon name="refresh" size={22} />
            </button>
          )}
        </span>
      </div>
      {state.kind === "DOWNLOADING" && (
        <div className="progress flat">
          <span style={{ transform: `scaleX(${state.progress})` }} />
        </div>
      )}
    </div>
  );
}
