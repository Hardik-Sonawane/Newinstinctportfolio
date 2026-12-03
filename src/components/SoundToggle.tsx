"use client";

import { useEffect, useRef, useState } from "react";
import { soundOff, soundOn } from "@/lib/ambientAudio";

const KEY = "hs-sound";

/** Header sound button (same size as the photo and theme buttons). Off by default; starts only after a tap. */
export default function SoundToggle() {
  const [on, setOn] = useState(false);
  const [armed, setArmed] = useState(false); // remembered "on", waiting for the first gesture (browser rule)
  const started = useRef(false);

  useEffect(() => {
    let saved = false;
    try {
      saved = localStorage.getItem(KEY) === "on";
    } catch {}
    if (!saved) return;
    setOn(true);
    setArmed(true);
    const go = async () => {
      document.removeEventListener("pointerdown", go);
      document.removeEventListener("keydown", go);
      if (started.current) return;
      const ok = await soundOn();
      started.current = ok;
      setArmed(false);
      if (!ok) setOn(false);
    };
    document.addEventListener("pointerdown", go, { once: true });
    document.addEventListener("keydown", go, { once: true });
    return () => {
      document.removeEventListener("pointerdown", go);
      document.removeEventListener("keydown", go);
    };
  }, []);

  const toggle = async () => {
    if (on) {
      soundOff();
      started.current = false;
      setOn(false);
      setArmed(false);
      try {
        localStorage.setItem(KEY, "off");
      } catch {}
      return;
    }
    const ok = await soundOn();
    started.current = ok;
    setOn(ok);
    setArmed(false);
    try {
      localStorage.setItem(KEY, ok ? "on" : "off");
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      title={on ? "Sound on" : "Sound off"}
      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition hover:scale-105"
      style={{
        color: "var(--t-text)",
        background: "rgb(var(--t-bg-rgb) / 0.55)",
        borderColor: on ? "var(--t-a1)" : "rgb(var(--t-a1-rgb) / 0.4)",
        boxShadow: on ? "0 0 14px rgb(var(--t-a1-rgb) / 0.55), inset 0 0 8px rgb(var(--t-a1-rgb) / 0.25)" : "none",
        opacity: armed ? 0.85 : 1,
      }}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity="0.18" />
        {on ? (
          <>
            <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18 6.8a7.4 7.4 0 0 1 0 10.4" />
          </>
        ) : (
          <>
            <path d="M16 9.5l5 5" />
            <path d="M21 9.5l-5 5" />
          </>
        )}
      </svg>
    </button>
  );
}
