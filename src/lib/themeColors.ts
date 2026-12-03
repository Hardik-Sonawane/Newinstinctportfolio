"use client";

import { useEffect, useSyncExternalStore } from "react";
import * as THREE from "three";

/** Dark-theme base colour -> token name. Components keep writing the Dark hex; tm() returns the live theme colour. */
const BASE: Record<string, string> = {
  "#a35cff": "a1", "#c45cff": "a2", "#7c5cff": "a3", "#e879f9": "a4", "#8b2cf5": "core",
  "#c79bff": "light", "#d9b8ff": "star", "#3b1580": "glow", "#030006": "bg", "#f1e8ff": "text",
  "#7c3aed": "a3b", "#4c1d95": "deep", "#06b6d4": "emis", "#a855f7": "a2b", "#6d28d9": "deep2",
  "#f3eaff": "lf1", "#c9a2ff": "lf2", "#c4b5fd": "lf3", "#090314": "ink1", "#1c0a3d": "ink2",
  "#080312": "ink3", "#0a0010": "ink4", "#b4c0d6": "mute",
};
const TOKENS = Array.from(new Set(Object.values(BASE)));
const DARK: Record<string, string> = {};
for (const [hex, tok] of Object.entries(BASE)) DARK[tok] = hex;

let cur: Record<string, string> = { ...DARK };
let lightMode = false;
let version = 0;
const subs = new Set<() => void>();
let started = false;
let raf = 0;
const FADE_MS = 600;

function readTarget(): Record<string, string> {
  const cs = getComputedStyle(document.documentElement);
  const out: Record<string, string> = {};
  lightMode = cs.getPropertyValue("--t-light-mode").trim() === "1";
  for (const t of TOKENS) {
    const v = cs.getPropertyValue("--t-" + t).trim();
    // CSS minifiers shorten #ccff00 to #cf0; always hand out full 6-digit hex (callers append alpha like "66")
    out[t] = "#" + new THREE.Color(v || DARK[t]).getHexString();
  }
  return out;
}

function emit() {
  version++;
  subs.forEach((f) => f());
}

function animateTo(target: Record<string, string>) {
  const from: Record<string, THREE.Color> = {};
  const to: Record<string, THREE.Color> = {};
  for (const t of TOKENS) {
    from[t] = new THREE.Color(cur[t]);
    to[t] = new THREE.Color(target[t]);
  }
  const t0 = performance.now();
  const c = new THREE.Color();
  cancelAnimationFrame(raf);
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / FADE_MS);
    const e = k * k * (3 - 2 * k);
    const next: Record<string, string> = {};
    for (const t of TOKENS) next[t] = "#" + c.copy(from[t]).lerp(to[t], e).getHexString();
    cur = k >= 1 ? { ...target } : next;
    emit();
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

function start() {
  if (started || typeof document === "undefined") return;
  started = true;
  const onChange = () => animateTo(readTarget());
  new MutationObserver(onChange).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("themechange", onChange);
  // first read: jump (no fade) to the saved theme
  const t = readTarget();
  if (TOKENS.some((k) => t[k] !== cur[k])) {
    cur = t;
    emit();
  }
}

function subscribe(f: () => void) {
  subs.add(f);
  return () => subs.delete(f);
}

/** Current theme colour for a Dark base hex (unknown colours pass through). */
export function tm(hex: string): string {
  const tok = BASE[hex.toLowerCase()];
  return tok ? cur[tok] : hex;
}

/** Re-render on every theme colour step (about 0.6s after a switch). Returns the live token map. */
export function useThemeColors(): Record<string, string> {
  useEffect(() => {
    start();
  }, []);
  useSyncExternalStore(subscribe, () => version, () => 0);
  return cur;
}

/** Additive glow only works on dark backgrounds; light themes use normal blending. */
export function blend(): THREE.Blending {
  return lightMode ? THREE.NormalBlending : THREE.AdditiveBlending;
}

/** True while a light theme is active. */
export function isLight(): boolean {
  return lightMode;
}
