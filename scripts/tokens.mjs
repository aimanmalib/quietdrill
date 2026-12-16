// Generates app/tokens.css (and the favicon app/icon.svg) from design/tokens.json (colors, type, space) + kit.config.json (corner radius).
//   node scripts/tokens.mjs           write app/tokens.css
//   node scripts/tokens.mjs --check   exit 1 when app/tokens.css is stale (runs before every build)
// Code reads tokens; code does not store values. Two themes: Light and Dim. The device decides, unless <html data-theme="light|dim"> is set.
// More contrast and forced colors change the same variables (design/tokens.json color.more, color.forced).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const out = join(root, "app", "tokens.css");
const iconOut = join(root, "app", "icon.svg");

const VIEW_MIN = 390; // iPhone 13 CSS width: phone sizes apply at and below this
const VIEW_MAX = 1440; // desktop sizes apply at and above this
const TEXT_CONTRAST_MIN = 7; // our own floor for text in both themes: WCAG AAA, body text
const LARGE_CONTRAST_MIN = 3; // WCAG AA, large text and UI parts

const lum = (hex) => {
  const c = [0, 2, 4].map((i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const rem = (px) => `${+(px / 16).toFixed(4)}rem`;
const fluid = (a, b) => {
  if (a === b) return rem(a);
  const slope = (b - a) / (VIEW_MAX - VIEW_MIN);
  const base = a - slope * VIEW_MIN;
  return `clamp(${rem(a)}, calc(${rem(base)} + ${+(slope * 100).toFixed(4)}vw), ${rem(b)})`;
};
const fonts = (list) => list.map((f) => (f.includes(" ") ? `"${f}"` : f)).join(", ");

/** The most readable text color for a filled button. */
const textOn = (c, fill) => [c.surface, c.background, c.text].sort((x, y) => contrast(y, fill) - contrast(x, fill))[0];

function checksFor(theme, c, strip, controlMin = LARGE_CONTRAST_MIN) {
  const grounds = { page: c.background, surface: c.surface };
  const scene = { ...grounds, wall: c.wall, floor: c.floor, outside: c.outside };
  const on = (name, color, behind, min) => Object.entries(behind).map(([ground, bg]) => [`${theme}: ${name} on ${ground}`, contrast(color, bg), min]);
  return [
    ...on("text", c.text, grounds, TEXT_CONTRAST_MIN),
    ...on("second text", c.soft, grounds, TEXT_CONTRAST_MIN),
    ...on("control line", c.control, grounds, controlMin),
    ...on("accent (also the student)", c.accent, scene, LARGE_CONTRAST_MIN),
    ...on("crowd", c.crowd, scene, LARGE_CONTRAST_MIN),
    ...on("alarm box", c.alarm, scene, LARGE_CONTRAST_MIN),
    [`${theme}: text on accent`, contrast(textOn(c, c.accent), c.accent), TEXT_CONTRAST_MIN],
    [`${theme}: text on Stop`, contrast(textOn(c, c.stop), c.stop), TEXT_CONTRAST_MIN],
    [`${theme}: text on the practice strip`, contrast(strip.text, strip.background), TEXT_CONTRAST_MIN],
  ];
}

/** The CSS variables that change with the theme: [name, color of a theme]. */
const THEMED = [
  ["background", (c) => c.background],
  ["foreground", (c) => c.text],
  ["surface", (c) => c.surface],
  ["wall", (c) => c.wall],
  ["floor", (c) => c.floor],
  ["outside", (c) => c.outside],
  ["crowd", (c) => c.crowd],
  ["alarm", (c) => c.alarm],
  ["stop", (c) => c.stop],
  ["stop-foreground", (c) => textOn(c, c.stop)],
  ["primary", (c) => c.accent],
  ["primary-foreground", (c) => textOn(c, c.accent)],
  ["accent", (c) => c.accentSoft],
  ["border", (c) => c.border],
  ["input", (c) => c.control],
  ["muted-foreground", (c) => c.soft],
];

/** Forced colors (Windows contrast themes): the same variables become the system colors in design/tokens.json color.forced. */
const FORCED = {
  background: "background", foreground: "text", surface: "surface", wall: "wall", floor: "floor", outside: "outside", crowd: "crowd", alarm: "alarm",
  stop: "stop", "stop-foreground": "stopText", primary: "accent", "primary-foreground": "accentText", accent: "accentSoft",
  border: "border", input: "control", "muted-foreground": "soft", strip: "strip", "strip-foreground": "stripText", ring: "text",
};

/**
 * Each color is written once, with both values: `var(--in-light, A) var(--in-dim, B)`. A switch set to `initial` uses its
 * value; an empty switch leaves nothing. Works in every browser that has CSS variables, which light-dark() does not.
 */
const SWITCH = {
  light: ["--in-light: initial;", "--in-dim: ;", "color-scheme: light;"],
  dim: ["--in-light: ;", "--in-dim: initial;", "color-scheme: dark;"],
};

export function build(tokens, config) {
  const { light, dim, strip, more = { light: {}, dim: {} }, forced = {} } = tokens.color;
  // More contrast (Display): the changed colors over each theme. Text and control lines must reach the text floor.
  const moreLight = { ...light, ...more.light }, moreDim = { ...dim, ...more.dim };
  const checks = [
    ...checksFor("light", light, strip),
    ...checksFor("dim", dim, strip),
    ...checksFor("light, more contrast", moreLight, strip, TEXT_CONTRAST_MIN),
    ...checksFor("dim, more contrast", moreDim, strip, TEXT_CONTRAST_MIN),
  ];
  const missing = Object.values(FORCED).filter((key) => !forced[key]);
  if (missing.length) throw new Error("design/tokens.json color.forced lacks: " + missing.join(", "));
  const themed = (c1, c2) => THEMED.map(([name, color]) => [name, `var(--in-light, ${color(c1)}) var(--in-dim, ${color(c2)})`]);
  const moreVars = themed(moreLight, moreDim).filter(([name], i) => themed(light, dim)[i][1] !== themed(moreLight, moreDim)[i][1]);
  const moreBlock = moreVars.map(([name, value]) => `--${name}: ${value};`).join(" ");
  const failed = checks.filter(([, v, min]) => v < min);
  if (failed.length) throw new Error("contrast below floor: " + failed.map(([n, v, m]) => `${n} ${v.toFixed(2)} < ${m}`).join("; "));
  const accent = light.accent;

  const p = tokens.size.phone, d = tokens.size.desktop;
  const geo = (a, b) => Math.sqrt(a * b); // sizes between two measured steps are derived, never picked
  const lines = [
    "/* GENERATED by scripts/tokens.mjs from design/tokens.json + kit.config.json. Do not edit by hand. */",
    ":root {",
    `  --font-display: ${fonts(tokens.font.display)};`,
    `  --size-h1: ${tokens.size.h1Fluid ? `clamp(${rem(p.h1)}, ${tokens.size.h1Fluid}, ${rem(d.h1)})` : fluid(p.h1, d.h1)};`,
    `  --size-h2: ${fluid(p.h2, d.h2)};`,
    `  --size-h3: ${fluid(p.h3, d.h3)};`,
    p.lead ? `  --size-lead: ${fluid(p.lead, d.lead)};` : `  --size-lead: ${fluid(geo(p.body, p.h3), geo(d.body, d.h3))}; /* derived: sqrt(body × h3) */`,
    ...(p.step ? [`  --size-step: ${fluid(p.step, d.step)};`] : []),
    `  --size-body: ${fluid(p.body, d.body)};`,
    `  --size-note: ${fluid(geo(p.body, p.small), geo(d.body, d.small))}; /* derived: sqrt(body × small) */`,
    `  --size-small: ${fluid(p.small, d.small)};`,
    `  --space-unit: ${rem(tokens.space.unit)};`,
    `  --space-section: ${rem(tokens.space.section)};`,
    `  --content-max: ${rem(tokens.space.contentMax)};`,
    `  --touch-min: ${rem(44)}; /* WCAG 2.5.5 target size */`,
    `  --radius: ${rem(config.radius)};`,
    // Layout sizes the screens measure against (scene heights, bars). px in the source become rem, so 150% text scales them.
    ...Object.entries(tokens.layout ?? {}).map(([name, value]) => `  --${name}: ${value.replace(/(\d*\.?\d+)px\b/g, (_, n) => rem(+n))};`),
    "  --accent-foreground: var(--foreground);",
    "  --ring: var(--foreground);",
    "  --card: var(--surface);",
    "  --card-foreground: var(--foreground);",
    "  --popover: var(--surface);",
    "  --popover-foreground: var(--foreground);",
    "  --secondary: color-mix(in oklab, var(--foreground) 6%, var(--background));",
    "  --secondary-foreground: var(--foreground);",
    "  --muted: color-mix(in oklab, var(--foreground) 4%, var(--background));",
    `  --strip: ${strip.background};`,
    `  --strip-foreground: ${strip.text};`,
    // A QR code stays dark on white in both themes, so every phone camera reads it.
    `  --qr-dark: ${light.text};`,
    `  --qr-light: ${light.surface};`,
    "  --destructive: var(--primary);",
    ...THEMED.map(([name, color]) => `  --${name}: var(--in-light, ${color(light)}) var(--in-dim, ${color(dim)});`),
    "}",
    `:root { ${SWITCH.light.join(" ")} }`,
    "/* The device chooses the theme until <html data-theme> does. */",
    `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${SWITCH.dim.join(" ")} } }`,
    `:root[data-theme="dim"] { ${SWITCH.dim.join(" ")} }`,
    "/* More contrast: the device asks for it (prefers-contrast), or <html data-contrast=\"more\"> does. */",
    `@media (prefers-contrast: more) { :root { ${moreBlock} } }`,
    `:root[data-contrast="more"] { ${moreBlock} }`,
    "/* Forced colors: the reader's own system colors, also inside the scene, which a browser does not recolor by itself. */",
    `@media (forced-colors: active) { :root, :root[data-contrast] { ${Object.entries(FORCED).map(([name, key]) => `--${name}: ${forced[key]};`).join(" ")} } }`,
    // Breakpoints become Tailwind variants (`wide:`). Media queries cannot read CSS variables, so they are written as values.
    ...(tokens.breakpoints ? [`@theme { ${Object.entries(tokens.breakpoints).map(([n, px]) => `--breakpoint-${n}: ${rem(px)};`).join(" ")} }`] : []),
  ];
  // The favicon cannot read CSS variables, so it is generated from the same values.
  // The mark: a doorway whose arch is a dial, its knob resting at zero, and a person walking out through it.
  const icon = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">',
    `<rect width="32" height="32" rx="7" fill="${accent}"/>`,
    `<path d="M6 27V16a10 10 0 0 1 20 0v11" fill="none" stroke="${light.background}" stroke-width="2.4" stroke-linecap="round"/>`,
    `<circle cx="6" cy="16" r="3.2" fill="${strip.background}"/>`,
    `<circle cx="16.6" cy="12" r="2.5" fill="${light.background}"/>`,
    `<path d="M16.4 16.4 15.8 21.2 19 26.6M15.8 21.2 12.4 26.6M12.6 20.2l3.6-3.6 3.8 3.4" fill="none" stroke="${light.background}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    "</svg>\n",
  ].join("");
  return { css: lines.join("\n") + "\n", icon, checks };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { css, icon, checks } = build(read("design/tokens.json"), read("kit.config.json"));
  if (process.argv.includes("--check")) {
    const same = [[out, css], [iconOut, icon]].every(([file, text]) => existsSync(file) && readFileSync(file, "utf8") === text);
    if (!same) {
      console.error("app/tokens.css or app/icon.svg is stale. Run: npm run tokens");
      process.exit(1);
    }
  } else {
    writeFileSync(out, css);
    writeFileSync(iconOut, icon);
    for (const [name, v, min] of checks) console.log(`${v.toFixed(2)}:1  (floor ${min})  ${name}`);
    console.log("wrote app/tokens.css and app/icon.svg");
  }
}
