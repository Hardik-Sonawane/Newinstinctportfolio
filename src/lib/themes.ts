export type ThemeId =
  | "dark" | "cherry" | "emerald" | "ice" | "gold" | "rose" | "lime" | "pistachio" | "lavender" | "sand" | "white";

export type ThemeInfo = {
  id: ThemeId;
  name: string;
  light: boolean;
  /** page background, used for the fade overlay and the swatch */
  bg: string;
  /** swatch sphere colours: highlight, mid, shadow */
  s: [string, string, string];
};

export const THEMES: ThemeInfo[] = [
  { id: "dark", name: "Dark Purple", light: false, bg: "#030006", s: ["#c79bff", "#a35cff", "#3b1580"] },
  { id: "cherry", name: "Cherry Cola", light: false, bg: "#2b010b", s: ["#ff6b7a", "#d4193c", "#540012"] },
  { id: "emerald", name: "Midnight Emerald", light: false, bg: "#021a14", s: ["#6ee7b7", "#10b981", "#053b2e"] },
  { id: "ice", name: "Arctic Ice", light: true, bg: "#eaf6fc", s: ["#e6f6ff", "#7dd3fc", "#0369a1"] },
  { id: "gold", name: "Champagne Gold", light: false, bg: "#170f03", s: ["#f7e7ce", "#d4af37", "#5a4210"] },
  { id: "rose", name: "Dusty Rose", light: true, bg: "#f9ecef", s: ["#f6d8de", "#c27083", "#7a3342"] },
  { id: "lime", name: "Cyber Lime", light: false, bg: "#070d00", s: ["#ccff00", "#9be300", "#2d4a04"] },
  { id: "pistachio", name: "Pistachio", light: true, bg: "#f0f6df", s: ["#e3f0c0", "#9fcb5a", "#436b0c"] },
  { id: "lavender", name: "Lavender", light: true, bg: "#f2ecfb", s: ["#e6dcfa", "#a48ae3", "#4c2f99"] },
  { id: "sand", name: "Desert Sand", light: true, bg: "#f4ead8", s: ["#f1dfbd", "#ce9a62", "#8a5118"] },
  { id: "white", name: "Classic White", light: true, bg: "#ffffff", s: ["#ffffff", "#c7d2e2", "#1d4ed8"] },
];

export const THEME_KEY = "hs-theme";
export const THEME_IDS = THEMES.map((t) => t.id);
