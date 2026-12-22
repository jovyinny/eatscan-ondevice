import logo from "@design/svg/ic_logo.svg";
import { nextTheme, useThemeMode } from "../lib/theme";
import { navigate } from "../lib/router";
import { Icon } from "./Icon";

export function Brand() {
  return (
    <button className="brand" onClick={() => navigate(import.meta.env.DEV ? "/states" : "/")} aria-label="EatScan">
      <img src={logo} alt="" className="brand-logo" />
      <span className="title-large">EatScan</span>
    </button>
  );
}

const THEME_ICON = { SYSTEM: "brightnessAuto", LIGHT: "lightMode", DARK: "darkMode" } as const;
const THEME_LABEL = { SYSTEM: "Theme: device", LIGHT: "Theme: light", DARK: "Theme: dark" } as const;

/** One tap cycles device, light and dark; the icon shows the current choice. */
export function ThemeSwitch() {
  const mode = useThemeMode();
  return (
    <button className="icon-btn theme-switch" aria-label={THEME_LABEL[mode]} title={THEME_LABEL[mode]} onClick={nextTheme}>
      <Icon name={THEME_ICON[mode]} />
    </button>
  );
}
