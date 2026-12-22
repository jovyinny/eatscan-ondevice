import tokens from "@design/tokens.json";

type Palette = Record<string, string>;

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const vars = (palette: Palette, prefix = "") =>
  Object.entries(palette)
    .map(([key, value]) => `--${prefix}${kebab(key)}: ${value};`)
    .join(" ");

/** Writes design/tokens.json into CSS custom properties, so CSS never hard-codes a colour. */
export function applyTokens(doc: Document = document) {
  const { color, accent, mascot, radius, motionMs } = tokens;
  const dark = `${vars(color.dark)} ${vars(accent.amber.dark, "amber-")} color-scheme: dark;`;
  const css = `
    :root {
      ${vars(color.light)}
      ${vars(accent.amber.light, "amber-")}
      ${vars(mascot, "mascot-")}
      --radius-small: ${radius.small}px; --radius-medium: ${radius.medium}px; --radius-large: ${radius.large}px;
      --motion: ${motionMs}ms;
      color-scheme: light;
    }
    :root[data-theme="dark"] { ${dark} }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) { ${dark} }
    }`;
  const style = doc.createElement("style");
  style.dataset.tokens = "";
  style.textContent = css;
  doc.head.prepend(style);
}

export const MOTION_MS = tokens.motionMs;
