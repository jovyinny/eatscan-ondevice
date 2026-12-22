import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { back } from "../lib/router";

export function IconBadge({ icon, tone, size = 52, sharedName }: {
  icon: IconName;
  tone: "primary" | "amber" | "tertiary";
  size?: number;
  sharedName?: string;
}) {
  return (
    <span
      className={`badge badge-${tone}`}
      style={{ width: size, height: size, viewTransitionName: sharedName }}
    >
      <Icon name={icon} size={size / 2} />
    </span>
  );
}

/** Top bar with a large title, like Android's collapsing app bar. */
export function AppPage({ title, withBack = false, children }: { title: string; withBack?: boolean; children: ReactNode }) {
  return (
    <div className="page">
      <header className="appbar">
        {withBack && (
          <button className="icon-btn" aria-label="Back" onClick={back}>
            <Icon name="back" />
          </button>
        )}
        <h1 className="appbar-title">{title}</h1>
      </header>
      <div className="stack">{children}</div>
    </div>
  );
}

export function Hero({ art, tone }: { art: string; tone: "primary" | "amber" | "tertiary" }) {
  return (
    <div className={`hero hero-${tone}`}>
      <img src={art} alt="" />
    </div>
  );
}

export type StepState = "DONE" | "CURRENT" | "LOCKED";

export function Step({ n, title, state, last = false, children }: {
  n: number;
  title: string;
  state: StepState;
  last?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`step step-${state.toLowerCase()}`}>
      <div className="step-rail">
        <span className="step-dot">{state === "DONE" ? <Icon name="check" size={18} /> : n}</span>
        {!last && <span className="step-line" />}
      </div>
      <div className="step-body">
        <h3 className="title-medium">{title}</h3>
        {children}
      </div>
    </div>
  );
}
