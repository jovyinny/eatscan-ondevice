import { Icon, type IconName } from "./Icon";
import { navigate } from "../lib/router";

export const TABS: { route: string; label: string; icon: IconName }[] = [
  { route: "/", label: "Scan", icon: "scan" },
  { route: "/models", label: "Models", icon: "memory" },
];

export function BottomNav({ route }: { route: string }) {
  return (
    <nav className="bottom-nav">
      {TABS.map((tab) => (
        <button
          key={tab.route}
          className={`nav-item${route === tab.route ? " active" : ""}`}
          onClick={() => navigate(tab.route, "tab")}
        >
          <span className="nav-pill">
            <Icon name={tab.icon} />
          </span>
          <span className="label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
