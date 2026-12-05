"use client";

import { useEffect, useState } from "react";

type Nav = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

function detectLowPower() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Nav;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (nav.connection?.saveData) return true;
  if ((nav.hardwareConcurrency || 8) <= 4) return true;
  if (nav.deviceMemory && nav.deviceMemory <= 4) return true;
  return false;
}

/**
 * True on devices that should get the light version of the page:
 * reduced motion, data saver, few CPU cores or little RAM.
 * Starts false so server and client render match; detected after mount.
 */
export function useLowPower() {
  const [low, setLow] = useState(false);
  useEffect(() => {
    setLow(detectLowPower());
  }, []);
  return low;
}

/** True while the window is short (landscape phones etc.). */
export function useShortScreen(maxHeight = 680) {
  const [short, setShort] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-height: ${maxHeight}px)`);
    const on = () => setShort(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [maxHeight]);
  return short;
}

/** True on touch-first devices (phones, tablets). Safe to call during render of client-only canvases. */
export function isCoarse() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/** Sharpest pixel ratio worth rendering at: the device's own, up to `cap`. */
export function dprMax(cap: number) {
  return typeof window === "undefined" ? cap : Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
}
