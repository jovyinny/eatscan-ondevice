import { navigate } from "../lib/router";
import { Brand, ThemeSwitch } from "./Brand";
import { TABS } from "./BottomNav";

/** Top bar for wide screens, where the bottom tabs give way to links. */
export function SiteHeader({ route }: { route: string }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Brand />
        <nav className="site-links">
          {TABS.map((tab) => (
            <a
              key={tab.route}
              href={`#${tab.route}`}
              className={route === tab.route || (tab.route === "/" && route.startsWith("/task")) ? "active" : ""}
              onClick={(e) => { e.preventDefault(); navigate(tab.route, "tab"); }}
            >
              {tab.label}
            </a>
          ))}
        </nav>
        <span className="grow" />
        <ThemeSwitch />
      </div>
    </header>
  );
}
