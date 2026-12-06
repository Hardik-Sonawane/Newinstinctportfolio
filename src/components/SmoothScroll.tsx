"use client";

import { useEffect } from "react";

/**
 * Inertia-style smooth scrolling for mouse wheel and trackpad (desktop). Touch keeps native scrolling,
 * so phones, the sticky fly-through sections and the Skills drag lock behave exactly as before.
 * Off with prefers-reduced-motion. If anything fails, the page just scrolls natively.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let lenis: { destroy: () => void } | null = null;
    let cancelled = false;
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    (async () => {
      try {
        const { default: Lenis } = await import("lenis");
        if (cancelled) return;
        html.style.scrollBehavior = "auto";
        lenis = new Lenis({
          lerp: 0.085,
          wheelMultiplier: 0.95,
          smoothWheel: true,
          syncTouch: false,
          autoRaf: true,
          anchors: false,
          // when the Skills 3D galaxy is in "explore" mode its wheel zoom owns the wheel
          prevent: (node: Element) => {
            if (!(node instanceof HTMLCanvasElement)) return false;
            const sk = node.closest("#skills");
            if (!sk) return false;
            return Array.from(sk.querySelectorAll("button")).some((b) => /^Done/.test(b.textContent || ""));
          },
        });
      } catch {
        html.style.scrollBehavior = prevBehavior;
      }
    })();
    return () => {
      cancelled = true;
      lenis?.destroy();
      html.style.scrollBehavior = prevBehavior;
    };
  }, []);
  return null;
}
