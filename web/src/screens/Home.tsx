import { nextTheme, useThemeMode } from "../lib/theme";
import logo from "@design/svg/ic_logo.svg";
import { families, packForTier, type ModelPack } from "../lib/catalog";
import { useTiers } from "../lib/tiers";
import { useModels } from "../lib/models";
import { navigate } from "../lib/router";
import { TASKS } from "../lib/tasks";
import { Icon } from "../components/Icon";
import { Mascot } from "../components/Mascot";
import { IconBadge } from "../components/Ui";

export function Home() {
  const states = useModels();
  // A model counts as ready when any of its sizes is on the device.
  const groups = families();
  const ready = groups.filter((f) => f.some((p) => states[p.id]?.kind === "INSTALLED")).length;
  const total = groups.length;
  const allReady = total > 0 && ready === total;
  const busy = Object.values(states).some((s) => s.kind === "DOWNLOADING");
  const chosen = useTiers();
  const installed = (p: ModelPack) => states[p.id]?.kind === "INSTALLED";
  // Which size each model runs on, so the card says more than a count.
  const sizes = groups
    .map((f) => packForTier(f[0].tasks[0], chosen, installed))
    .filter((p): p is ModelPack => !!p && installed(p))
    .map((p) => `${p.name}: ${p.tier === "SMALL" ? "Small" : "Medium"}`)
    .join("  ·  ");
  return (
    <div className="page">
      <header className="appbar">
        <button
          className="brand"
          onClick={() => import.meta.env.DEV && navigate("/states")}
          aria-label="EatScan"
        >
          <img src={logo} alt="" className="brand-logo" />
          <span className="title-large">EatScan</span>
        </button>
        <span className="grow" />
        <ThemeSwitch />
      </header>
      <div className="stack">
        <div className="row reveal" style={{ "--i": 0 } as React.CSSProperties}>
          <h1 className="headline-small grow">Scan</h1>
          <Mascot mood="HELLO" size={84} />
        </div>
        <div className="tiles">
          {TASKS.map((task, i) => (
            <button
              key={task.id}
              className={`tile tile-${i % 2 ? "amber" : "primary"} reveal`}
              style={{ "--i": Math.floor(i / 2) + 1 } as React.CSSProperties}
              onClick={() => navigate(`/task/${task.id}`)}
            >
              <span className="tile-top">
                <IconBadge icon={task.icon} tone={i % 2 ? "amber" : "primary"} size={40} sharedName={`icon-${task.id}`} />
                <img src={task.illustration} alt="" className="tile-art" />
              </span>
              <span className="title-medium ellipsis">{task.title}</span>
              <span className="body-small muted ellipsis">{task.oneLiner}</span>
            </button>
          ))}
        </div>
        <div className="card row reveal" style={{ "--i": 4 } as React.CSSProperties}>
          <IconBadge icon={allReady ? "offline" : "cloudDownload"} tone="tertiary" size={44} />
          <div className="grow">
            <div className="title-small">{allReady ? "Offline ready" : busy ? "Getting models" : "No model yet"}</div>
            <div className="body-small muted">
              {allReady ? sizes : `${ready}/${total}`}
            </div>
          </div>
          {busy && <span className="spinner" aria-hidden />}
          {!allReady && !busy && (
            <button className="btn btn-tonal" onClick={() => navigate("/models")}>
              Get <Icon name="chevron" size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const THEME_ICON = { SYSTEM: "brightnessAuto", LIGHT: "lightMode", DARK: "darkMode" } as const;
const THEME_LABEL = { SYSTEM: "Theme: device", LIGHT: "Theme: light", DARK: "Theme: dark" } as const;

/** One tap cycles device, light and dark; the icon shows the current choice. */
function ThemeSwitch() {
  const mode = useThemeMode();
  return (
    <button className="icon-btn theme-switch" aria-label={THEME_LABEL[mode]} title={THEME_LABEL[mode]} onClick={nextTheme}>
      <Icon name={THEME_ICON[mode]} />
    </button>
  );
}
