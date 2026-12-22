import { formatSize, packSize, type ModelPack } from "../lib/catalog";
import { download, remove, type PackState } from "../lib/models";
import type { DownloadError } from "../lib/modelStore";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";
import { IconBadge } from "./Ui";

export const ERROR_TEXT: Record<DownloadError, string> = {
  NETWORK: "No connection",
  CHECK_FAILED: "Bad file",
  NO_SPACE: "No space",
};

export function PackCard({ pack, state }: { pack: ModelPack; state: PackState }) {
  return (
    <div className="card">
      <div className="row">
        <IconBadge icon="memory" tone="tertiary" size={44} />
        <div className="grow">
          <div className="title-medium ellipsis">{pack.name}</div>
          <div className="body-small muted ellipsis">
            {formatSize(packSize(pack))} · {pack.license}
          </div>
        </div>
      </div>
      <div className="swap" key={state.kind}>
        {state.kind === "NOT_INSTALLED" && (
          <button className="btn btn-filled wide" onClick={() => download(pack)}>
            <Icon name="download" size={18} /> Download
          </button>
        )}
        {state.kind === "DOWNLOADING" && (
          <div>
            <div className="progress">
              <span style={{ transform: `scaleX(${state.progress})` }} />
            </div>
            <div className="row">
              <span className="grow">{Math.round(state.progress * 100)}%</span>
              <button className="btn btn-text" onClick={() => remove(pack)}>
                <Icon name="close" size={18} /> Cancel
              </button>
            </div>
          </div>
        )}
        {state.kind === "INSTALLED" && (
          <div className="row">
            <span className="ok">
              <Icon name="check" size={22} />
            </span>
            <span className="grow">Ready</span>
            <button className="btn btn-outlined" onClick={() => remove(pack)}>
              <Icon name="delete" size={18} /> Remove
            </button>
          </div>
        )}
        {state.kind === "FAILED" && (
          <div>
            <div className="row">
              <Mascot mood="OFFLINE" size={56} />
              <span className="error">{ERROR_TEXT[state.error]}</span>
            </div>
            <button className="btn btn-filled wide" onClick={() => download(pack)}>
              <Icon name="refresh" size={18} /> Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
