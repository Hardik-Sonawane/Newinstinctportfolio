export type ThemeId =
  | "dark" | "cherry" | "emerald" | "ice" | "gold" | "rose" | "lime" | "pistachio" | "lavender" | "sand" | "white" | "black";

export type ThemeInfo = {
  id: ThemeId;
  name: string;
  light: boolean;
  /** page background, used for the fade overlay and the swatch */
  bg: string;
  /** swatch sphere colours: highlight, mid, shadow */
  s: [string, string, string];
  /** sunset-scroll sky: warm horizon (top of page), dusk (middle), night (bottom) */
  sky: [string, string, string];
};

export const THEMES: ThemeInfo[] = [
  { id: "dark", name: "Dark Purple", light: false, bg: "#030006", s: ["#c79bff", "#a35cff", "#3b1580"], sky: ["#ff9a5c", "#7a2ea8", "#050012"] },
  { id: "cherry", name: "Cherry Cola", light: false, bg: "#2b010b", s: ["#ff6b7a", "#d4193c", "#540012"], sky: ["#ff8a3d", "#b3123a", "#16000a"] },
  { id: "emerald", name: "Midnight Emerald", light: false, bg: "#021a14", s: ["#6ee7b7", "#10b981", "#053b2e"], sky: ["#ffb347", "#0f7a5c", "#00100c"] },
  { id: "ice", name: "Arctic Ice", light: true, bg: "#eaf6fc", s: ["#e6f6ff", "#7dd3fc", "#0369a1"], sky: ["#ffd2a0", "#7fa8d8", "#2a3f6b"] },
  { id: "gold", name: "Champagne Gold", light: false, bg: "#170f03", s: ["#f7e7ce", "#d4af37", "#5a4210"], sky: ["#ffcf6a", "#a8561c", "#0d0701"] },
  { id: "rose", name: "Dusty Rose", light: true, bg: "#f9ecef", s: ["#f6d8de", "#c27083", "#7a3342"], sky: ["#ffb78f", "#c86a8a", "#5a3a63"] },
  { id: "lime", name: "Cyber Lime", light: false, bg: "#070d00", s: ["#ccff00", "#9be300", "#2d4a04"], sky: ["#ffd23d", "#5f8a00", "#030600"] },
  { id: "pistachio", name: "Pistachio", light: true, bg: "#f0f6df", s: ["#e3f0c0", "#9fcb5a", "#436b0c"], sky: ["#ffd98a", "#9ab86a", "#3f5a52"] },
  { id: "lavender", name: "Lavender", light: true, bg: "#f2ecfb", s: ["#e6dcfa", "#a48ae3", "#4c2f99"], sky: ["#ffc9a8", "#a58be0", "#40306f"] },
  { id: "sand", name: "Desert Sand", light: true, bg: "#f4ead8", s: ["#f1dfbd", "#ce9a62", "#8a5118"], sky: ["#ffb862", "#c9774a", "#5b3a3a"] },
  { id: "white", name: "Classic White", light: true, bg: "#ffffff", s: ["#ffffff", "#c7d2e2", "#1d4ed8"], sky: ["#ffd9a8", "#9db4e8", "#33406b"] },
  { id: "black", name: "Pure Black", light: false, bg: "#000000", s: ["#ffffff", "#9ca3af", "#111111"], sky: ["#ff8a3c", "#4b2a66", "#000000"] },
];

export const THEME_KEY = "hs-theme";
export const THEME_IDS = THEMES.map((t) => t.id);
