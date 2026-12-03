/** Procedural space ambience and UI sounds (WebAudio only, no audio files, no licensing). */

const CLICKABLE = "a, button, [role='button'], summary, [data-clickable]";
const PENTA = [659.25, 783.99, 880, 987.77, 1174.66, 1318.51, 1567.98];

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let master: GainNode | null = null;
let ui: GainNode | null = null;
let on = false;
let shimmerTimer = 0;
let third: OscillatorNode | null = null;
let lightMode = false;
let lastTick = 0;
let wired = false;
let lastHover: Element | null = null;

function isLight() {
  return getComputedStyle(document.documentElement).getPropertyValue("--t-light-mode").trim() === "1";
}

function build(): Ctx {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const c = new AC();
  master = c.createGain();
  master.gain.value = 0;
  const comp = c.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(c.destination);

  // drone: soft stacked fifths through a slowly breathing low-pass
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 520;
  lp.Q.value = 0.7;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.045;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 240;
  lfo.connect(lfoGain);
  lfoGain.connect(lp.frequency);
  lfo.start();
  const droneGain = c.createGain();
  droneGain.gain.value = 0.2;
  lp.connect(droneGain);
  droneGain.connect(master);
  lightMode = isLight();
  const notes: [number, OscillatorType, number][] = [
    [55, "sine", 0.9],
    [82.41, "triangle", 0.45],
    [110, "sine", 0.6],
    [lightMode ? 138.59 : 130.81, "triangle", 0.3],
    [164.81, "sine", 0.35],
    [220.6, "sine", 0.12],
  ];
  notes.forEach(([f, type, g], i) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = (i % 2 ? 1 : -1) * (3 + i);
    const og = c.createGain();
    og.gain.value = g;
    o.connect(og);
    og.connect(lp);
    o.start();
    if (i === 3) third = o;
  });

  // airy noise bed
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 700;
  bp.Q.value = 0.5;
  const nl = c.createOscillator();
  nl.frequency.value = 0.07;
  const nlg = c.createGain();
  nlg.gain.value = 350;
  nl.connect(nlg);
  nlg.connect(bp.frequency);
  nl.start();
  const ng = c.createGain();
  ng.gain.value = 0.018;
  src.connect(bp);
  bp.connect(ng);
  ng.connect(master);
  src.start();

  // UI bus with a little echo
  ui = c.createGain();
  ui.gain.value = 1;
  const delay = c.createDelay(1);
  delay.delayTime.value = 0.28;
  const fb = c.createGain();
  fb.gain.value = 0.35;
  const dl = c.createBiquadFilter();
  dl.type = "lowpass";
  dl.frequency.value = 2600;
  ui.connect(master);
  ui.connect(delay);
  delay.connect(dl);
  dl.connect(fb);
  fb.connect(delay);
  dl.connect(master);
  return c;
}

function ping(freq: number, dur: number, vol: number, glideTo?: number) {
  if (!ctx || !ui || !on) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur * 0.6);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(ui);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function scheduleShimmer() {
  clearTimeout(shimmerTimer);
  shimmerTimer = window.setTimeout(() => {
    if (!on) return;
    const f = PENTA[Math.floor(Math.random() * PENTA.length)] * (lightMode ? 1 : 0.5);
    ping(f, 3.2, 0.035);
    scheduleShimmer();
  }, 5000 + Math.random() * 7000);
}

function onThemeChange() {
  if (!ctx || !third) return;
  const l = isLight();
  if (l === lightMode) return;
  lightMode = l;
  third.frequency.setTargetAtTime(l ? 138.59 : 130.81, ctx.currentTime, 0.8);
}

function wire() {
  if (wired) return;
  wired = true;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!on) return;
      if ((e.target as Element | null)?.closest?.(CLICKABLE)) ping(620, 0.16, 0.07, 980);
    },
    { passive: true },
  );
  if (fine) {
    document.addEventListener(
      "pointerover",
      (e) => {
        if (!on) return;
        const el = (e.target as Element | null)?.closest?.(CLICKABLE) ?? null;
        if (el && el !== lastHover) {
          const now = performance.now();
          if (now - lastTick > 70) {
            lastTick = now;
            ping(1480, 0.07, 0.016);
          }
        }
        lastHover = el;
      },
      { passive: true },
    );
  }
  window.addEventListener("themechange", onThemeChange);
  new MutationObserver(onThemeChange).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (on) ctx.resume();
  });
}

/** Must be called from a user gesture the first time. */
export async function soundOn() {
  try {
    if (!ctx) ctx = build();
    wire();
    on = true;
    await ctx.resume();
    master!.gain.cancelScheduledValues(ctx.currentTime);
    master!.gain.setTargetAtTime(0.26, ctx.currentTime, 0.7);
    scheduleShimmer();
    ping(523.25, 0.5, 0.05, 784);
    return true;
  } catch {
    on = false;
    return false;
  }
}

export function soundOff() {
  on = false;
  clearTimeout(shimmerTimer);
  if (!ctx || !master) return;
  const c = ctx;
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setTargetAtTime(0, c.currentTime, 0.15);
  window.setTimeout(() => {
    if (!on) c.suspend();
  }, 900);
}
