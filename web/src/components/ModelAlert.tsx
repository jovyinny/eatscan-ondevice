import type { PackState } from "../lib/models";
import { ERROR_TEXT } from "./ModelRow";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";

/** Shown in a task when its model isn't ready: missing, downloading or failed. */
export function ModelAlert({ state, onGet }: { state?: PackState; onGet: () => void }) {
  return (
    <div className="alert swap" key={state?.kind}>
      {state?.kind === "DOWNLOADING" ? (
        <div className="grow">
          <div className="title-small">Getting model · {Math.round(state.progress * 100)}%</div>
          <div className="progress">
            <span style={{ transform: `scaleX(${state.progress})` }} />
          </div>
        </div>
      ) : state?.kind === "FAILED" ? (
        <>
          <Mascot mood="OFFLINE" size={44} />
          <span className="title-small grow">{ERROR_TEXT[state.error]}</span>
          <button className="btn btn-tonal" onClick={onGet}>Retry</button>
        </>
      ) : (
        <>
          <span className="badge badge-amber" style={{ width: 40, height: 40 }}>
            <Icon name="warning" size={20} />
          </span>
          <span className="title-small grow">No model</span>
          <button className="btn btn-tonal" onClick={onGet}>Get</button>
        </>
      )}
    </div>
  );
}
