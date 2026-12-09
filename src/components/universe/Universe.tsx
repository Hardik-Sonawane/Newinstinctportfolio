"use client";

import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { Text3D, useTexture } from "@react-three/drei";
import { PODS, MILESTONES, ITEMS, SKILLS, LANGS } from "./content";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { tm, isLight, useThemeColors, blend } from "@/lib/themeColors";
import { useLowPower, dprMax, isCoarse } from "../hooks";
import AdaptiveQuality from "../FrameLimiter";
import { flight, lookRig } from "./FlightStage";

/**
 * LAYERS 1 + 2: the universe and its content objects.
 *
 * One continuous scene: the camera rides a CatmullRom spline from deep space
 * inward to the Sun, driven only by scroll progress (FlightStage.flight).
 * Each stop planet sits beside the path and carries a portfolio section as
 * physical objects: skills on Uranus' ring, projects as Saturn's moons,
 * experience as Jupiter's moons, credentials as Mars' stones. The Sun is the
 * contact finale.
 *
 * Performance is engineered in, not bolted on: instanced asteroids/stones/
 * moons, one material per class, canvas-generated textures, no shadow maps,
 * frustum culling left on, tight fog + far plane, tiered element counts and
 * adaptive pixel ratio (FrameLimiter). ?perf=1 shows a live HUD.
 */

const GAP = 60;
const N = 7; // stops: 0 hero, 1..6 sections
const SUN_R = 8;
const SUN_POS = new THREE.Vector3(0, -0.5, 6 - (N - 1) * GAP - 60);
/** The one key light direction, shared by the lights and the haze shaders. */
const LIGHT_DIR = new THREE.Vector3(34, 10, 22).normalize();

/** Step 2: tap the active stop's planet and an asteroid breaks off it,
 *  crashes into the screen (flash + shake), then the info pops in. */
const crash = {
  pending: false, t0: -1, stop: -1, shownStop: -1,
  impacted: true, flashT: -1, shake: 0,
  from: new THREE.Vector3(),
};

/** Step 4: scrolling past either end of the journey lifts the camera off the
 *  path into deep space while the planets slide onto orbits around the Sun,
 *  so the whole solar system is visible from outside. k: 0 = on the path,
 *  1 = fully in the overview. */
const overview = { k: 0 };

/** Orbit radius per planet in the overview (solar order, compressed). */
const ORBIT_R: Record<string, number> = {
  Mercury: 16, Venus: 22, Earth: 28, Mars: 34, Jupiter: 44, Saturn: 54, Uranus: 64, Neptune: 74,
};

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17; s >>>= 0;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Smooth value noise on a wrapped grid: the base for cloud and surface detail. */
function valueNoise(seed: number, grid: number) {
  const r = rng(seed);
  const g = new Float32Array(grid * grid);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x: number, y: number) => g[(((y % grid) + grid) % grid) * grid + (((x % grid) + grid) % grid)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = u * grid, y = v * grid;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = smooth(x - x0), fy = smooth(y - y0);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  };
}

/** Multi-octave noise, 0..1. */
function fbm(seed: number, octaves = 4, grid = 5) {
  const ns = Array.from({ length: octaves }, (_, o) => valueNoise(seed + o * 71, grid * Math.pow(2, o)));
  return (u: number, v: number) => {
    let s = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < octaves; o++) {
      s += ns[o](u, v) * amp;
      tot += amp;
      amp *= 0.5;
    }
    return s / tot;
  };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeatX = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX) t.wrapS = THREE.RepeatWrapping;
  return t;
}

type Kind = "earth" | "saturn" | "gas" | "rock" | "ice" | "ringed";

/** Luminance-only surface; theme colour tints it, so all 12 themes keep working. */
function surface(kind: Kind, seed: number, size: number) {
  const w = size, h = size / 2;
  return canvasTex(w, h, (g) => {
    const r = rng(seed);
    g.fillStyle = "#777";
    g.fillRect(0, 0, w, h);
    if (kind === "gas" || kind === "saturn" || kind === "ringed") {
      // Latitude bands, then feathered edges and soft storms: real gas
      // giants are streaky, not hard-striped.
      for (let y = 0; y < h; ) {
        const hh = 1.5 + r() * (h / 15);
        const v = 92 + r() * 140;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, w, hh);
        y += hh;
      }
      g.globalAlpha = 0.3;
      for (let i = 0; i < 70; i++) {
        const yy = r() * h;
        const gr = g.createLinearGradient(0, yy - 5, 0, yy + 5);
        gr.addColorStop(0, "rgba(0,0,0,0)");
        gr.addColorStop(0.5, r() > 0.5 ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(0, yy - 5, w, 10);
      }
      g.globalAlpha = 1;
      // Storm ovals: wide, soft, low contrast.
      for (let i = 0; i < 9; i++) {
        const x = r() * w, y = h * 0.22 + r() * h * 0.56;
        const rx = 16 + r() * 46;
        const gr = g.createRadialGradient(x, y, 0, x, y, rx);
        gr.addColorStop(0, r() > 0.5 ? "rgba(255,255,255,0.38)" : "rgba(0,0,0,0.38)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.save();
        g.translate(x, y);
        g.scale(1, 0.3 + r() * 0.35);
        g.translate(-x, -y);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, rx, 0, 7);
        g.fill();
        g.restore();
      }
    } else if (kind === "earth") {
      // Ocean, then continents built from clustered blobs so they get
      // coastlines and interior variation instead of reading as dots.
      g.fillStyle = "#3a3f46";
      g.fillRect(0, 0, w, h);
      for (let c = 0; c < 7; c++) {
        const cx = r() * w, cy = h * 0.18 + r() * h * 0.64;
        const spread = 0.05 + r() * 0.09;
        for (let b = 0; b < 10; b++) {
          const v = 150 + r() * 70;
          g.globalAlpha = 0.45 + r() * 0.4;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.beginPath();
          g.ellipse(
            cx + (r() - 0.5) * w * spread * 2,
            cy + (r() - 0.5) * h * spread * 2,
            w * (0.01 + r() * 0.045),
            h * (0.02 + r() * 0.09),
            r() * 3, 0, 7,
          );
          g.fill();
        }
      }
      g.globalAlpha = 0.3;
      g.fillStyle = "#fff";
      for (let i = 0; i < 24; i++) {
        g.beginPath();
        g.ellipse(r() * w, h * 0.2 + r() * h * 0.6, w * 0.012, h * 0.03, r() * 3, 0, 7);
        g.fill();
      }
      // Polar caps fade in instead of ending on a hard line.
      g.globalAlpha = 1;
      const north = g.createLinearGradient(0, 0, 0, h * 0.13);
      north.addColorStop(0, "#f2f2f2");
      north.addColorStop(1, "rgba(242,242,242,0)");
      g.fillStyle = north;
      g.fillRect(0, 0, w, h * 0.13);
      const south = g.createLinearGradient(0, h, 0, h * 0.85);
      south.addColorStop(0, "#f2f2f2");
      south.addColorStop(1, "rgba(242,242,242,0)");
      g.fillStyle = south;
      g.fillRect(0, h * 0.85, w, h * 0.15);
    } else {
      for (let i = 0; i < 100; i++) {
        const v = 70 + r() * 120;
        g.globalAlpha = 0.35;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath();
        g.arc(r() * w, r() * h, 3 + r() * 22, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.6;
      for (let i = 0; i < 34; i++) {
        const x = r() * w, y = r() * h, rad = 2 + r() * 9;
        g.strokeStyle = "#222";
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, rad, 0, 7);
        g.stroke();
        g.strokeStyle = "#ddd";
        g.beginPath();
        g.arc(x + 1, y + 1, rad, 0.2, 2);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    // Baked fake lighting: bright upper-left, dark lower-right (source-atop keeps the map).
    g.globalCompositeOperation = "source-atop";
    const shade = g.createLinearGradient(0, 0, w, h);
    shade.addColorStop(0, "rgba(255,255,255,0.18)");
    shade.addColorStop(0.45, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.5)");
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";
  }, true);
}

function ringTex(seed: number) {
  return canvasTex(1024, 8, (g) => {
    const r = rng(seed);
    // Radial profile of a real ring system, inner (0) to outer (1): faint C
    // ring, bright banded B ring, the dark Cassini division, the A ring with
    // its thin Encke gap, then a soft outer fade.
    const bands: [number, number, number][] = [
      [0.0, 0.05, 0.0], [0.05, 0.19, 0.24], [0.19, 0.26, 0.44],
      [0.26, 0.52, 0.95], [0.52, 0.55, 0.6], [0.55, 0.58, 0.28],
      [0.58, 0.63, 0.05], [0.63, 0.72, 0.72], [0.72, 0.78, 0.5],
      [0.78, 0.8, 0.14], [0.8, 0.86, 0.66], [0.86, 0.87, 0.08],
      [0.87, 0.95, 0.56], [0.95, 1.0, 0.0],
    ];
    for (let x = 0; x < 1024; x++) {
      const u = x / 1023;
      let a = 0;
      for (const [a0, a1, av] of bands) if (u >= a0 && u < a1) a = av;
      // Thousands of thin ringlets, not a smooth disc.
      a *= 0.76 + 0.24 * Math.sin(u * 330 + Math.sin(u * 87) * 2.2);
      a *= 0.9 + r() * 0.2;
      a = Math.max(0, Math.min(1, a));
      g.fillStyle = `rgba(255,238,210,${a})`;
      g.fillRect(x, 0, 1, 8);
    }
  });
}

/** Grainy surface for every rock: breaks up the flat faceted look without
 *  adding a single draw call (one texture, shared by every rock material). */
function rockTex() {
  return canvasTex(256, 256, (g) => {
    const n = fbm(511, 4, 8);
    const rr = rng(3);
    const img = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const v = 212 + (n(x / 256, y / 256) - 0.5) * 96 + (rr() - 0.5) * 26;
        const i = (y * 256 + x) * 4;
        const c = Math.max(60, Math.min(255, v));
        img.data[i] = c;
        img.data[i + 1] = c;
        img.data[i + 2] = c;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, true);
}

/** Soft cloud sheet for Earth: fbm alpha with banded structure. */
function cloudTex(size: number) {
  const w = size, h = size / 2;
  return canvasTex(w, h, (g) => {
    const n = fbm(303, 5, 4);
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h;
        const band = Math.sin(v * Math.PI * 5 + n(u * 1.3, v * 2.1) * 3.4) * 0.11;
        const a = n(u * 2.4, v * 3.2) + band;
        const k = Math.max(0, Math.min(1, (a - 0.5) / 0.36));
        const i = (y * w + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = 255;
        img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(k * k * 230);
      }
    }
    g.putImageData(img, 0, 0);
  }, true);
}

function glowTex() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.3, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
}

function nebulaTex(seed: number) {
  return canvasTex(256, 256, (g) => {
    const r = rng(seed);
    for (let i = 0; i < 5; i++) {
      const x = 60 + r() * 136, y = 60 + r() * 136, rad = 60 + r() * 70;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(255,255,255,${0.10 + r() * 0.10})`);
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }
    // Radial mask so the sprite edge fades to zero (no visible square boundary).
    g.globalCompositeOperation = "destination-in";
    const mask = g.createRadialGradient(128, 128, 40, 128, 128, 128);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop(0.75, "rgba(0,0,0,0.55)");
    mask.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = mask;
    g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = "source-over";
  });
}

/** Lumpy faceted rock from one displaced icosahedron, with sun-side shading
 *  baked into vertex colours: real-looking rock for zero per-frame cost. */
function rockGeometry(detail = 2, seed = 7) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const p = geo.attributes.position;
  const r = rng(seed);
  const lump = Array.from({ length: 24 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 0.1 + r() * 0.35] as const);
  const v = new THREE.Vector3();
  const depth = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let d = 1;
    for (const [x, y, z, a] of lump) d += Math.max(0, v.x * x + v.y * y + v.z * z - 0.45) * a;
    v.multiplyScalar(d * (0.78 + 0.25 * Math.sin(v.x * 3 + v.y * 5)));
    p.setXYZ(i, v.x, v.y, v.z);
    depth[i] = d;
  }
  // Craters: real rock reads as rock because of pits, not only lumps. Carve
  // bowl dents with a small raised rim, then shade them in the vertex colours
  // below, so the detail costs nothing per frame.
  const craters = Array.from({ length: 10 }, () => ({
    dir: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(),
    rad: 0.12 + r() * 0.32,
    deep: 0.1 + r() * 0.2,
  }));
  const pit = new Float32Array(p.count);
  const q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const len = q.length();
    q.normalize();
    let dent = 0;
    for (const c of craters) {
      const d = Math.acos(THREE.MathUtils.clamp(q.dot(c.dir), -1, 1));
      if (d > c.rad * 1.45) continue;
      const k = d / c.rad;
      dent += k < 1 ? -c.deep * (1 - k * k) : c.deep * 0.3 * (1 - (k - 1) / 0.45);
    }
    q.multiplyScalar(len * (1 + dent));
    p.setXYZ(i, q.x, q.y, q.z);
    pit[i] = dent;
  }
  geo.computeVertexNormals();
  // Bake a one-sided sun shade (matching the key light) plus crevice
  // darkening into vertex colours, so flat materials still read as 3D rock.
  const nrm = geo.attributes.normal;
  const L = new THREE.Vector3(34, 10, 22).normalize();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const ndl = Math.max(0, nrm.getX(i) * L.x + nrm.getY(i) * L.y + nrm.getZ(i) * L.z);
    const shade = Math.max(0.05, Math.min(1.3,
      (0.3 + 0.7 * Math.pow(ndl, 0.9)) * (0.72 + 0.28 * Math.min(1.15, depth[i])) * (1 + pit[i] * 1.7)));
    col[i * 3] = shade; col[i * 3 + 1] = shade; col[i * 3 + 2] = shade;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

type Body = {
  stop?: number;
  prog?: number;
  kind: Kind | "sun";
  token: string;
  r: number;
  tilt: number;
  ring?: boolean;
  ringIn?: number;
  ringOut?: number;
  ringOpacity?: number;
  ringTint?: string;
  atmo?: number;
  clouds?: boolean;
  spin?: number;
  moons?: number;
  ringStones?: number;
  name: string;
};

const BODIES: Body[] = [
  { stop: 1, kind: "ice", token: "#7c5cff", r: 1.7, tilt: 0.3, atmo: 1.05, spin: 0.05, name: "Neptune" },
  { stop: 2, kind: "ringed", token: "#a35cff", r: 1.55, tilt: 1.15, ring: true, ringIn: 1.62, ringOut: 2.08, ringOpacity: 0.3, ringTint: "#8f9bb3", atmo: 1.05, spin: 0.04, name: "Uranus" },
  { stop: 3, kind: "saturn", token: "#e879f9", r: 1.5, tilt: 0.45, ring: true, ringIn: 1.4, ringOut: 2.5, ringTint: "#f4e8cd", atmo: 1.04, spin: 0.055, ringStones: 60, moons: 6, name: "Saturn" },
  { stop: 4, kind: "gas", token: "#c45cff", r: 2.6, tilt: 0.1, atmo: 1.05, spin: 0.07, moons: 7, name: "Jupiter" },
  { stop: 5, kind: "rock", token: "#c79bff", r: 0.85, tilt: 0.35, atmo: 1.02, spin: 0.05, moons: 7, name: "Mars" },
  { prog: 5.45, kind: "earth", token: "#7c9cff", r: 0.95, tilt: 0.4, atmo: 1.06, clouds: true, spin: 0.06, name: "Earth" },
  { prog: 5.68, kind: "rock", token: "#e8c79f", r: 0.7, tilt: 0.2, atmo: 1.09, spin: 0.02, name: "Venus" },
  { prog: 5.86, kind: "rock", token: "#b8b0a8", r: 0.45, tilt: 0.1, spin: 0.02, name: "Mercury" },
];

/** Real planet surface maps (Solar System Scope, CC BY 4.0, resized 1024x512).
 *  Streamed only for planets near the camera; distant planets keep the
 *  generated canvas textures. See public/CREDITS.md. */
const TEX_FILE: Record<string, string> = {
  Neptune: "1-neptune", Uranus: "2-uranus", Saturn: "3-saturn", Jupiter: "4-jupiter",
  Mars: "5-mars", Earth: "6-earth_daymap", Venus: "7-venus_surface", Mercury: "8-mercury", Sun: "9-sun",
};

const ATMO_VERT = `
varying vec3 vWN;
varying vec3 vWP;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vWN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const ATMO_FRAG = `
uniform vec3 uColor;
uniform vec3 uLight;
varying vec3 vWN;
varying vec3 vWP;
void main() {
  vec3 N = normalize(vWN);
  vec3 V = normalize(cameraPosition - vWP);
  float rim = pow(1.0 - abs(dot(N, V)), 2.6);
  float lit = max(0.0, dot(N, normalize(uLight)));
  // Haze hugs the limb and is brightest on the day side: a real atmosphere
  // instead of a uniform halo around the silhouette.
  gl_FragColor = vec4(uColor * (0.5 + 0.7 * lit), rim * (0.16 + 0.95 * lit));
}`;

/** Sun limb: a thin additive ring right at the edge of the disc. */
const LIMB_FRAG = `
uniform vec3 uColor;
uniform float uPower;
varying vec3 vWN;
varying vec3 vWP;
void main() {
  vec3 N = normalize(vWN);
  vec3 V = normalize(cameraPosition - vWP);
  gl_FragColor = vec4(uColor, pow(1.0 - abs(dot(N, V)), uPower));
}`;

/** Section title per stop (the Sun/contact is handled separately). */
const SECTION: Record<number, string> = { 1: "About", 2: "Skills", 3: "Projects", 4: "Experience", 5: "Credentials" };

function bodyPos(b: Body, i: number): THREE.Vector3 {
  if (b.stop != null) {
    const side = b.stop % 2 === 1 ? 1 : -1;
    return new THREE.Vector3(
      side * (2.6 + b.r * 0.9),
      ((b.stop % 3) - 1) * (1.5 + b.r * 0.4),
      6 - b.stop * GAP - 17
    );
  }
  const side = i % 2 === 0 ? 1 : -1;
  return new THREE.Vector3(side * 7.5, (i % 3) * 2.5 - 2, 6 - (b.prog ?? 5.5) * GAP);
}

/** The scroll-driven camera path: one smooth spline from deep space to the Sun. */
function useFlightCurve() {
  return useMemo(() => {
    const pts: THREE.Vector3[] = [new THREE.Vector3(0, 0.6, 14)];
    for (let i = 0; i < N; i++) {
      const side = i % 2 === 1 ? 1 : -1;
      pts.push(new THREE.Vector3(side * 1.5, ((i % 3) - 1) * 0.8 + 0.2, 6 - i * GAP));
    }
    pts.push(new THREE.Vector3(0.4, 0, SUN_POS.z + 60));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    curve.arcLengthDivisions = 400;
    return curve;
  }, []);
}

/** Live numbers for the ?perf=1 HUD. */
function PerfSampler({ tier }: { tier: number }) {
  const gl = useThree((s) => s.gl);
  const buf = useRef<number[]>([]);
  const acc = useRef({ t: 0, n: 0 });
  useFrame((st, dt) => {
    if (dt <= 0 || dt > 0.5) return;
    buf.current.push(dt * 1000);
    if (buf.current.length > 180) buf.current.shift();
    acc.current.t += dt;
    acc.current.n++;
    if (acc.current.t < 0.5) return;
    const arr = [...buf.current].sort((a, b) => a - b);
    const avg = acc.current.t / acc.current.n;
    (window as unknown as { __perfU?: object }).__perfU = {
      fps: 1 / avg,
      avg: avg * 1000,
      p95: arr[Math.floor(arr.length * 0.95)] ?? 0,
      dpr: st.viewport.dpr,
      calls: gl.info.render.calls,
      tris: gl.info.render.triangles,
      tier,
    };
    acc.current.t = 0;
    acc.current.n = 0;
  });
  return null;
}

function Scene({ tier }: { tier: number }) {
  useThemeColors();
  const texSize = [256, 384, 512][tier];
  const starCount = [1600, 2600, 4200][tier];
  const beltCount = [70, 120, 200][tier];
  const nebCount = [0, 1, 2][tier];
  const curve = useFlightCurve();
  const { camera, gl } = useThree();

  // Free-look input: horizontal drags (touch) or any mouse drag rotate the
  // camera; vertical touch stays page scroll (touch-action: pan-y). Gyro,
  // when enabled from FlightStage's MOTION LOOK button, sets the targets.
  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = "pan-y";
    const down = (e: PointerEvent) => {
      lookRig.dragging = true;
      lookRig.lx = e.clientX;
      lookRig.ly = e.clientY;
      lookRig.axis = e.pointerType === "mouse" ? "h" : null;
      lookRig.lastMove = performance.now();
    };
    const move = (e: PointerEvent) => {
      if (!lookRig.dragging) return;
      const dx = e.clientX - lookRig.lx;
      const dy = e.clientY - lookRig.ly;
      lookRig.lx = e.clientX;
      lookRig.ly = e.clientY;
      if (lookRig.axis === null && Math.abs(dx) + Math.abs(dy) > 6) {
        lookRig.axis = Math.abs(dx) >= Math.abs(dy) ? "h" : "v";
      }
      if (lookRig.axis !== "h") return;
      // Controlled look: gentle sensitivity, pitch limited to about 60 deg.
      // 0.0015 rad/px: his phone feedback (Dec 8) said 0.0024 still felt fast.
      const k = 0.0015;
      lookRig.tyaw -= dx * k;
      lookRig.tpitch = THREE.MathUtils.clamp(lookRig.tpitch - dy * k * 0.8, -1.05, 1.05);
      lookRig.lastMove = performance.now();
    };
    const up = () => {
      lookRig.dragging = false;
      lookRig.axis = null;
    };
    const ori = (e: DeviceOrientationEvent) => {
      if (e.alpha === null || e.beta === null) return;
      if (lookRig.gyro && lookRig.a0 === null) {
        lookRig.a0 = e.alpha;
        lookRig.b0 = e.beta;
      }
      lookRig.alpha = e.alpha;
      lookRig.beta = e.beta;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("deviceorientation", ori);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("deviceorientation", ori);
    };
  }, [gl]);

  const tex = useMemo(() => {
    const surf = {
      ice: surface("ice", 11, texSize),
      ringed: surface("ringed", 12, texSize),
      saturn: surface("saturn", 13, texSize),
      gas: surface("gas", 14, texSize),
      rock: surface("rock", 15, texSize),
      earth: surface("earth", 16, texSize),
    };
    return { surf, cloud: cloudTex(tier === 0 ? 128 : 256), rockTex: rockTex(), ring: ringTex(21), glow: glowTex(), neb: [nebulaTex(31), nebulaTex(32), nebulaTex(33), nebulaTex(34)], rock: rockGeometry(tier === 2 ? 2 : 1, 7), rock2: rockGeometry(tier === 2 ? 2 : 1, 23) };
  }, [texSize]);

  const positions = useMemo(() => BODIES.map((b, i) => bodyPos(b, i)), []);
  const orbitPos = useMemo(
    () =>
      BODIES.map((b, i) => {
        const r = ORBIT_R[b.name] ?? 40;
        const a = i * 2.399963 + 0.7;
        return new THREE.Vector3(SUN_POS.x + Math.cos(a) * r, SUN_POS.y + ((i % 3) - 1) * 2.2, SUN_POS.z + Math.sin(a) * r);
      }),
    [],
  );
  const ovPos = useMemo(() => new THREE.Vector3(), []);
  const planetRefs = useRef<(THREE.Group | null)[]>([]);
  const moonRefs = useRef<(THREE.Group | null)[]>([]);
  const sunRef = useRef<THREE.Group | null>(null);
  const heroRef = useRef<THREE.Group | null>(null);
  const spinRefs = useRef<(THREE.Group | null)[]>([]);
  const [active, setActive] = useState<{ stop: number; sub: number } | null>(null);
  const [ovMode, setOvMode] = useState(false);
  // Re-render when the crash state flips (placard visibility lives there).
  const [, setCrashTick] = useState(0);
  const triggerCrash = (stop: number, from: THREE.Vector3) => {
    crash.pending = true;
    crash.stop = stop;
    crash.impacted = false;
    crash.flashT = -1;
    crash.shownStop = -1;
    crash.from.copy(from);
    setCrashTick((x) => x + 1);
  };

  // Real surface maps, streamed for the planets near the active stop only.
  const [maps, setMaps] = useState<Record<string, THREE.Texture>>({});
  const loadedRef = useRef<Record<string, boolean>>({});
  const activeStop = active?.stop ?? -1;
  useEffect(() => {
    if (activeStop < -1 && !ovMode) return;
    // One stop of look-ahead: the real surface map is already decoded by the
    // time the planet is close enough to read, instead of popping in late.
    const near = activeStop < 0 ? 0 : activeStop;
    const wanted = BODIES.filter((b) => Math.abs((b.stop ?? b.prog ?? -9) - near) <= 1.9).map((b) => b.name);
    if (activeStop >= 5) wanted.push("Sun");
    if (ovMode) {
      BODIES.forEach((b) => wanted.push(b.name));
      wanted.push("Sun");
    }
    let dead = false;
    for (const n of wanted) {
      const file = TEX_FILE[n];
      if (!file || loadedRef.current[n]) continue;
      loadedRef.current[n] = true;
      new THREE.TextureLoader()
        .loadAsync(`/textures/${file}.jpg`)
        .then((t) => {
          // Always keep the load: scrolling past a stop must not drop it.
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          setMaps((m) => (m[n] ? m : { ...m, [n]: t }));
        })
        .catch(() => {
          delete loadedRef.current[n];
        });
    }
    return () => {
      dead = true;
    };
  }, [activeStop, ovMode]);
  const nebRefs = useRef<(THREE.Sprite | null)[]>([]);
  const starRefs = useRef<(THREE.Object3D | null)[]>([]);

  // Stars in 2 z-chunks so the far half can be culled when flying low.
  const starChunks = useMemo(() => {
    const r = rng(42);
    const mk = (n: number, zMax: number) => {
      const pos = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        pos[i * 3] = (r() - 0.5) * 320;
        pos[i * 3 + 1] = (r() - 0.5) * 200;
        pos[i * 3 + 2] = zMax - r() * 240;
        const w = 0.55 + r() * 0.45;
        c.setHSL(0.6 + r() * 0.12, 0.4, w);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      return { geo: g, zMax };
    };
    const half = Math.ceil(starCount / 2);
    return [mk(half, 20), mk(starCount - half, -220)];
  }, [starCount]);

  // A dense tilted band of faint stars. A uniform sprinkle is the main thing
  // that makes a starfield read as fake; real skies have a galactic band.
  const bandStars = useMemo(() => {
    const n = [0, 320, 760][tier];
    if (!n) return null;
    const r = rng(7);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const z = 20 - r() * 470;
      const x = (r() - 0.5) * 300;
      // Concentrated around a tilted line across the sky, not a flat stripe.
      const band = (r() + r() + r() + r() - 2) * 0.5;
      pos[i * 3] = x;
      pos[i * 3 + 1] = x * 0.26 + band * 26;
      pos[i * 3 + 2] = z;
      c.setHSL(0.55 + r() * 0.12, 0.22, 0.34 + r() * 0.4);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [tier]);

  // A few bright foreground stars with real glow, so the sky has depth.
  const brightStars = useMemo(() => {
    const n = [40, 70, 120][tier];
    const r = rng(77);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * 260;
      pos[i * 3 + 1] = (r() - 0.5) * 170;
      pos[i * 3 + 2] = 10 - r() * 430;
      c.setHSL(0.58 + r() * 0.1, 0.16 + r() * 0.3, 0.75 + r() * 0.25);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [tier]);

  // Belt in 3 z-chunks so distant parts can be distance-culled (fog hides the cut).
  const beltChunks = useMemo(() => {
    const r = rng(99);
    const chunks: { p: THREE.Vector3; s: number; rot: THREE.Euler; shade: number; zMax: number }[][] = [[], [], []];
    for (let i = 0; i < beltCount; i++) {
      const z = 16 - r() * 450;
      const a = r() * Math.PI * 2;
      const rad = 9 + r() * 12;
      // Leave the opening shot clear: no rocks near the hero.
      if (Math.abs(z - 5) < 30) continue;
      const zi = Math.min(2, Math.floor(((16 - z) / 450) * 3));
      chunks[zi].push({
        p: new THREE.Vector3(Math.cos(a) * rad, (r() - 0.5) * 14, z),
        s: 0.1 + r() * r() * 0.42,
        rot: new THREE.Euler(r() * 3, r() * 3, r() * 3),
        shade: 0.45 + r() * 0.55,
        zMax: 16 - (zi * 450) / 3,
      });
    }
    return chunks;
  }, [beltCount]);
  const beltRefs = useRef<(THREE.InstancedMesh | null)[]>([]);

  useEffect(() => {
    const tmp = new THREE.Object3D();
    const col = new THREE.Color();
    beltChunks.forEach((chunk, ci) => {
      // Alternate rocks between the two shapes, so no silhouette repeats.
      const halves: (THREE.InstancedMesh | null)[] = [beltRefs.current[ci * 2], beltRefs.current[ci * 2 + 1]];
      const ai = [0, 0];
      chunk.forEach((b, i) => {
        const h = i % 2;
        const m = halves[h];
        if (!m) return;
        tmp.position.copy(b.p);
        tmp.rotation.copy(b.rot);
        tmp.scale.setScalar(b.s);
        tmp.updateMatrix();
        m.setMatrixAt(ai[h], tmp.matrix);
        m.setColorAt(ai[h], col.setScalar(b.shade));
        ai[h]++;
      });
      halves.forEach((m) => {
        if (!m) return;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });
    });
  }, [beltChunks]);

  const cam = useRef({ s: 0, lastS: 0, v: 0 });
  const look = useMemo(() => new THREE.Vector3(), []);
  const sunLook = useMemo(() => new THREE.Vector3(SUN_POS.x + 13, SUN_POS.y - 6, SUN_POS.z), []);
  const sunGlowRef = useRef<THREE.Sprite | null>(null);
  const sunGlow2Ref = useRef<THREE.Sprite | null>(null);
  const sunMeshRef = useRef<THREE.Mesh | null>(null);
  const cloudRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05);
    const c = cam.current;
    const target = flight.p / (N - 1);
    c.s = THREE.MathUtils.damp(c.s, target, 2.0, dt);
    c.v = THREE.MathUtils.damp(c.v, (c.s - c.lastS) / Math.max(dt, 0.001), 4, dt);
    c.lastS = c.s;
    const u = THREE.MathUtils.clamp(c.s, 0, 1);
    const t = state.clock.elapsedTime;
    const { x: px, y: py } = state.pointer;
    const pos = curve.getPointAt(u);
    camera.position.set(
      pos.x + Math.sin(t * 0.37) * 0.5 + px * 0.5,
      pos.y + Math.cos(t * 0.29) * 0.35 + py * 0.3,
      pos.z
    );
    const ahead = curve.getPointAt(Math.min(1, u + 0.025));
    look.copy(ahead);
    // Final approach: aim just right of the Sun so it sits ~10 deg left of
    // center on every aspect ratio (inside narrow phone frames too).
    look.lerp(sunLook, THREE.MathUtils.smoothstep(u, 0.955, 1));
    look.x += px * 2.2;
    look.y += py * 1.4;
    // Step 4: past either end, blend off the spline to the system overview.
    const kT = THREE.MathUtils.clamp(Math.max(flight.p - (N - 1), -flight.p) / 0.55, 0, 1);
    overview.k += (kT - overview.k) * Math.min(1, dt * 3.2);
    const k2 = overview.k * overview.k * (3 - 2 * overview.k);
    if (k2 > 0.001) {
      // Mostly top-down so the whole system fits a tall phone frame.
      ovPos.set(SUN_POS.x, SUN_POS.y + 118, SUN_POS.z + 62);
      camera.position.lerp(ovPos, k2);
      look.lerp(SUN_POS, k2);
    }
    // The fog follows the view: close mist on the journey, deep space outside.
    const fog = state.scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = 16 + k2 * 220;
      fog.far = 100 + k2 * 760;
    }
    setOvMode((prev) => {
      const om = k2 > 0.5;
      return prev === om ? prev : om;
    });
    camera.lookAt(look);
    // Free-look offsets on top of the spline direction (drag and/or gyro).
    if (lookRig.gyro && !lookRig.dragging && lookRig.a0 !== null && lookRig.b0 !== null) {
      const da = ((lookRig.alpha - lookRig.a0 + 540) % 360) - 180;
      // Slightly less than 1:1 with the phone so it feels calm, not twitchy.
      lookRig.tyaw = -da * (Math.PI / 180) * 0.8;
      lookRig.tpitch = THREE.MathUtils.clamp((lookRig.beta - lookRig.b0) * (Math.PI / 180) * 0.6, -1.05, 1.05);
    }
    if (!lookRig.dragging && !lookRig.gyro && performance.now() - lookRig.lastMove > 1400) {
      lookRig.tyaw = THREE.MathUtils.damp(lookRig.tyaw, 0, 0.9, dt);
      lookRig.tpitch = THREE.MathUtils.damp(lookRig.tpitch, 0, 0.9, dt);
    }
    lookRig.yaw = THREE.MathUtils.damp(lookRig.yaw, lookRig.tyaw, 7, dt);
    lookRig.pitch = THREE.MathUtils.damp(lookRig.pitch, lookRig.tpitch, 7, dt);
    camera.rotateY(lookRig.yaw);
    camera.rotateX(lookRig.pitch);
    camera.rotation.z += Math.sin(t * 0.17) * 0.03 + THREE.MathUtils.clamp(c.v * 0.9, -0.1, 0.1);
    // Impact shake from a planet-tap crash.
    if (crash.shake > 0.002) {
      camera.position.x += (Math.sin(t * 91) + Math.sin(t * 47)) * 0.055 * crash.shake;
      camera.position.y += (Math.sin(t * 83) + Math.sin(t * 59)) * 0.045 * crash.shake;
      camera.rotation.z += Math.sin(t * 77) * 0.018 * crash.shake;
      crash.shake *= Math.pow(0.05, dt);
    }

    const cz = camera.position.z;
    for (let i = 0; i < BODIES.length; i++) {
      const g = planetRefs.current[i];
      if (!g) continue;
      g.position.lerpVectors(positions[i], orbitPos[i], k2);
      const sp2 = spinRefs.current[i];
      if (sp2) {
        sp2.rotation.y = t * (BODIES[i].spin ?? 0.05) + i;
        sp2.scale.setScalar(BODIES[i].r * (1 + k2 * 1.5));
      }
      const cl = cloudRefs.current[i];
      if (cl) cl.rotation.y = t * 0.018;
      g.visible = g.position.z - cz < 6 + k2 * 1000 && cz - g.position.z < 112 + k2 * 1000;
    }
    for (let i = 0; i < moonRefs.current.length; i++) {
      const g = moonRefs.current[i];
      if (g) {
        g.rotation.y = t * (0.05 + i * 0.013);
        g.visible = k2 < 0.5;
      }
    }
    if (sunRef.current) sunRef.current.visible = SUN_POS.z - cz < 14 + k2 * 1000 && cz - SUN_POS.z < 118 + k2 * 1000;
    // From far out the corona would wash the Sun to a white ball; fade it.
    // Slow surface churn and a breathing corona.
    if (sunMeshRef.current) sunMeshRef.current.rotation.y = t * 0.02;
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.7);
    if (sunGlowRef.current) (sunGlowRef.current.material as THREE.SpriteMaterial).opacity = (0.5 + pulse * 0.12) * (1 - k2 * 0.55);
    if (sunGlow2Ref.current) (sunGlow2Ref.current.material as THREE.SpriteMaterial).opacity = (0.18 + pulse * 0.06) * (1 - k2 * 0.55);
    // The hero lives at the journey start; hide it once flown well past.
    if (heroRef.current) heroRef.current.visible = cz > HERO_POS.z - 30;
    for (let i = 0; i < beltRefs.current.length; i++) {
      const m = beltRefs.current[i];
      const ch = beltChunks[i >> 1];
      if (m && ch) m.visible = k2 < 0.4 && ch.length > 0 && cz - ch[0].zMax < 118;
    }
    for (let i = 0; i < starRefs.current.length; i++) {
      const p = starRefs.current[i];
      if (p) p.visible = cz - starChunks[i].zMax < 115 + k2 * 1000;
    }
    for (let i = 0; i < nebRefs.current.length; i++) {
      const sp = nebRefs.current[i];
      if (sp) sp.visible = cz - sp.position.z < 130 && sp.position.z - cz < 20;
    }

    // Content activation: which stop is approached, which sub-object is focused.
    // React state changes only on transitions (a handful per journey).
    const p = flight.p;
    let a: { stop: number; sub: number } | null = null;
    for (let si = 1; si <= 6; si++) {
      if (Math.abs(p - si) < 0.5) {
        const cnt = [0, 1, 0, 6, 7, 7, 1][si];
        a = { stop: si, sub: cnt <= 1 ? 0 : Math.min(cnt - 1, Math.floor((p - si + 0.5) * cnt)) };
        break;
      }
    }
    setActive((prev) => (prev?.stop === a?.stop && prev?.sub === a?.sub ? prev : a));
  });

  const bg = tm("#030006");
  const surfByKind: Record<Kind, THREE.Texture> = tex.surf;

  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 16, 100]} />
      {/* One warm key from front-right-top: textured planets get a real
          day/night terminator. One faint cool fill keeps the night side
          readable. Flat (basic) materials ignore lights, so far planets
          and theme-tinted UI objects are untouched. */}
      <ambientLight intensity={0.3} />
      <directionalLight position={[34, 10, 22]} intensity={2.4} color="#fff1de" />
      <directionalLight position={[-20, -8, -16]} intensity={0.25} color="#9fb4ff" />
      {starChunks.map((ch, i) => (
        <points key={i} geometry={ch.geo} ref={(el) => { starRefs.current[i] = el; }}>
          <pointsMaterial
            size={0.3}
            map={tex.glow}
            vertexColors
            transparent
            depthWrite={false}
            blending={blend()}
            sizeAttenuation
            fog={false}
          />
        </points>
      ))}

      {bandStars && (
        <points geometry={bandStars} raycast={() => null}>
          <pointsMaterial size={0.26} map={tex.glow} vertexColors transparent depthWrite={false} blending={blend()} sizeAttenuation fog={false} />
        </points>
      )}
      <points geometry={brightStars} raycast={() => null}>
        <pointsMaterial size={0.7} map={tex.glow} vertexColors transparent depthWrite={false} blending={blend()} sizeAttenuation fog={false} />
      </points>
      {tex.neb.slice(0, nebCount).map((nt, i) => (
        <sprite key={i} ref={(el) => { nebRefs.current[i] = el; }} position={[i % 2 === 0 ? -26 : 24, (i % 3) * 8 - 6, -50 - i * 110]} scale={[60, 60, 1]}>
          <spriteMaterial map={nt} color={tm(i % 2 === 0 ? "#7c5cff" : "#c45cff")} transparent opacity={0.35} depthWrite={false} blending={blend()} fog={false} />
        </sprite>
      ))}

      {/* Faint galactic haze behind the band stars: depth without a skybox. */}
      {tier > 0 && [0, 1].map((i) => (
        <sprite key={`mw${i}`} position={[i ? -40 : 50, i ? -30 : 40, i ? -330 : -150]} scale={[340, 110, 1]} raycast={() => null}>
          <spriteMaterial map={tex.neb[i]} color={tm("#b4c0d6")} transparent opacity={0.17} rotation={i ? -0.42 : 0.36} depthWrite={false} blending={blend()} fog={false} />
        </sprite>
      ))}

      {beltChunks.map((chunk, ci) => (
        <group key={ci}>
          <instancedMesh ref={(el) => { beltRefs.current[ci * 2] = el; }} args={[tex.rock, undefined, Math.ceil(chunk.length / 2)]}>
            <meshBasicMaterial map={tex.rockTex} color={tm("#aab6cc")} vertexColors />
          </instancedMesh>
          <instancedMesh ref={(el) => { beltRefs.current[ci * 2 + 1] = el; }} args={[tex.rock2, undefined, Math.floor(chunk.length / 2)]}>
            <meshBasicMaterial color={tm("#aab6cc")} vertexColors />
          </instancedMesh>
        </group>
      ))}

      {BODIES.map((b, i) => (
        <group
          key={b.name}
          ref={(el) => { planetRefs.current[i] = el; }}
          onClick={(e) => {
            if (b.stop == null || e.delta > 8) return;
            if (Math.abs(flight.p - b.stop) >= 0.5) return;
            e.stopPropagation();
            triggerCrash(b.stop, positions[i]);
          }}
        >
          <group scale={b.r} ref={(el) => { spinRefs.current[i] = el; }}>
            <mesh rotation={[0, 0, b.tilt]}>
              <sphereGeometry args={[1, tier === 0 ? 32 : 48, tier === 0 ? 22 : 32]} />
              {maps[b.name] ? (
                <meshStandardMaterial map={maps[b.name]} bumpMap={b.kind === "rock" ? maps[b.name] : undefined} bumpScale={0.5} roughness={0.95} metalness={0} />
              ) : (
                <meshBasicMaterial map={surfByKind[b.kind as Kind]} color={new THREE.Color(tm(b.token)).multiplyScalar(0.62)} />
              )}
            </mesh>
            {b.clouds && (
              <mesh ref={(el) => { cloudRefs.current[i] = el; }} scale={1.014} rotation={[0, 0, b.tilt]}>
                <sphereGeometry args={[1, 32, 20]} />
                <meshStandardMaterial map={tex.cloud} transparent opacity={0.95} roughness={1} metalness={0} depthWrite={false} />
              </mesh>
            )}
            {b.atmo != null && (
              <mesh scale={b.atmo} key={`atmo-${tm(b.token)}`}>
                <sphereGeometry args={[1, 24, 16]} />
                <shaderMaterial
                  args={[{
                    uniforms: { uColor: { value: new THREE.Color(tm(b.token)) }, uLight: { value: LIGHT_DIR } },
                    vertexShader: ATMO_VERT,
                    fragmentShader: ATMO_FRAG,
                    transparent: true,
                    blending: blend(),
                    depthWrite: false,
                    side: THREE.BackSide,
                  }]}
                />
              </mesh>
            )}
            {b.ring && (
              <mesh rotation={[Math.PI / 2 + b.tilt * 0.6, 0, b.tilt * 0.4]}>
                <ringGeometry args={[b.ringIn ?? 1.45, b.ringOut ?? 2.45, 128]} onUpdate={(g) => {
                  const rin = b.ringIn ?? 1.45;
                  const rout = b.ringOut ?? 2.45;
                  const pos = g.attributes.position as THREE.BufferAttribute;
                  const uv = g.attributes.uv as THREE.BufferAttribute;
                  for (let k = 0; k < pos.count; k++) {
                    const d = Math.hypot(pos.getX(k), pos.getY(k));
                    uv.setXY(k, (d - rin) / (rout - rin), 0.5);
                  }
                }} />
                <meshBasicMaterial map={tex.ring} color={new THREE.Color(tm(b.ringTint ?? "#d9b8ff")).multiplyScalar(1.15)} transparent opacity={b.ringOpacity ?? 1} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            )}
          </group>
          {b.ringStones != null && !ovMode && <RingStones tex={tex.rock} grain={tex.rockTex} count={b.ringStones} radius={b.r * 2.1} tilt={b.tilt} />}
          {/* The section title sits ON the planet, not in empty space. */}
          {b.stop != null && SECTION[b.stop] && !ovMode && (
            <Label kick={`// 0${b.stop} · ${b.name}${active?.stop === b.stop && crash.shownStop !== b.stop ? " · tap to open" : ""}`} title={SECTION[b.stop]} position={[0, b.r + 1.2, 0]} scale={0.55 + b.r * 0.2} />
          )}
          {/* Uranus: skill names set into its ring, orbiting with it. */}
          {b.stop === 2 && (
            <group ref={(el) => { moonRefs.current[i] = el; }} rotation={[Math.PI / 2 + b.tilt * 0.6, 0, b.tilt * 0.4]}>
              {SKILLS.map((sk, k) => {
                const a = (k / SKILLS.length) * Math.PI * 2;
                const rad = b.r * 1.98;
                return <Label key={sk} kick="" title={sk} position={[Math.cos(a) * rad, 0, Math.sin(a) * rad]} scale={0.34} />;
              })}
            </group>
          )}
          {/* Content moons: projects on Saturn, milestones on Jupiter, credentials on Mars. */}
          {b.moons != null && (
            <group ref={(el) => { moonRefs.current[i] = el; }}>
              {Array.from({ length: b.moons }, (_, m) => {
                const orb = b.r + 1.6 + m * 0.85;
                const a = (m / b.moons!) * Math.PI * 2;
                const ms = b.stop === 3 ? 0.44 : 0.22 + (m % 3) * 0.09;
                const title = b.stop === 3 ? PODS[m]?.title : b.stop === 4 ? MILESTONES[m]?.title : b.stop === 5 ? ITEMS[m]?.title : undefined;
                return (
                  <group key={m} position={[Math.cos(a) * orb, Math.sin(a * 2.3) * 0.5, Math.sin(a) * orb]}>
                    <mesh geometry={tex.rock} scale={ms}>
                      <meshBasicMaterial map={tex.rockTex} color={new THREE.Color(tm("#c9a2ff")).multiplyScalar(0.5)} vertexColors />
                    </mesh>
                    {title && <Label kick="" title={title} position={[0, ms + 1.1, 0]} scale={0.34} />}

                  </group>
                );
              })}
            </group>
          )}
          {/* World placard: the active item's details as a textured plane in
              the scene itself, beside its planet (never a screen overlay). */}
          {b.stop === 3 && active?.stop === 3 && crash.shownStop === 3 && PODS[active.sub] && (
            <InfoPlacard
              spot={placardSpot(b.r, b.stop, positions[i].x)}
              kick={`// project ${active.sub + 1} / ${PODS.length} · ${PODS[active.sub].tag}`}
              title={PODS[active.sub].title}
              lines={[PODS[active.sub].bullets[0], PODS[active.sub].stack.join(" · ")]}
              foot={[PODS[active.sub].github ? "github ↗" : "", PODS[active.sub].live ? "live ↗" : ""].filter(Boolean).join("     ")}
            />
          )}
          {b.stop === 4 && active?.stop === 4 && crash.shownStop === 4 && MILESTONES[active.sub] && (
            <InfoPlacard
              spot={placardSpot(b.r, b.stop, positions[i].x)}
              kick={`// ${MILESTONES[active.sub].when}`}
              title={MILESTONES[active.sub].title}
              lines={[MILESTONES[active.sub].place, MILESTONES[active.sub].note]}
            />
          )}
          {b.stop === 5 && active?.stop === 5 && crash.shownStop === 5 && ITEMS[active.sub] && (
            <InfoPlacard
              spot={placardSpot(b.r, b.stop, positions[i].x)}
              kick={`// ${ITEMS[active.sub].group}`}
              title={ITEMS[active.sub].title}
              lines={[ITEMS[active.sub].by]}
            />
          )}
          {b.stop === 2 && active?.stop === 2 && crash.shownStop === 2 && (
            <InfoPlacard
              spot={placardSpot(b.r, b.stop, positions[i].x)}
              kick="// 02 · Uranus · Skills"
              title="What I work with"
              lines={[SKILLS.join(" · ")]}
            />
          )}
          {b.stop === 1 && active?.stop === 1 && crash.shownStop === 1 && (
            <InfoPlacard
              spot={placardSpot(b.r, b.stop, positions[i].x)}
              kick="// Neptune · About"
              title="Hardik Sonawane"
              lines={[
                "AI/ML engineer and data scientist. I build AI that sees, learns and moves: computer vision, deep learning and full-stack products around them.",
                "7+ projects · 8+ hackathons · 15+ technologies",
                LANGS.join(" · "),
              ]}
            />
          )}
        </group>
      ))}

      {/* The Sun: warm core + soft corona, theme-tinted */}
      <group
        position={SUN_POS}
        ref={sunRef}
        onClick={(e) => {
          if (e.delta > 8 || Math.abs(flight.p - 6) >= 0.5) return;
          e.stopPropagation();
          triggerCrash(6, SUN_POS);
        }}
      >
        {!ovMode && <Label kick={`// 06 · The Sun${active?.stop === 6 && crash.shownStop !== 6 ? " · tap to open" : ""}`} title="Contact" position={[0, SUN_R + 2.6, 0]} scale={1.2} />}
        {active?.stop === 6 && crash.shownStop === 6 && (
          <InfoPlacard
            spot={[16, 0.6, 1.5]}
            scale={2.2}
            kick="// open a channel"
            title="The Sun answers every frequency"
            lines={["Internships and junior roles in AI/ML, Computer Vision and Data Science."]}
            foot="sonawanehardik080@gmail.com  ·  github.com/Hardik-Sonawane  ·  linkedin.com/in/hardik-so"
          />
        )}
        <OrbitGuides />
        {/* Corona: a wide faint shell plus a tighter warm one, then a bright
            limb ring, which is what makes a star read as a star. */}
        <sprite ref={sunGlow2Ref} renderOrder={-1} scale={[SUN_R * 9.5, SUN_R * 9.5, 1]} raycast={() => null}>
          <spriteMaterial map={tex.glow} color={tm("#ff9d4d")} transparent opacity={0.16} blending={blend()} depthWrite={false} />
        </sprite>
        <sprite ref={sunGlowRef} renderOrder={-1} scale={[SUN_R * 4.6, SUN_R * 4.6, 1]} raycast={() => null}>
          <spriteMaterial map={tex.glow} color={tm("#ffc27a")} transparent opacity={0.42} blending={blend()} depthWrite={false} />
        </sprite>
        <mesh ref={sunMeshRef}>
          <sphereGeometry args={[SUN_R, tier === 0 ? 32 : 48, tier === 0 ? 22 : 32]} />
          {maps.Sun ? (
            <meshBasicMaterial map={maps.Sun} color={new THREE.Color(1.34, 1.18, 0.94)} toneMapped={false} />
          ) : (
            <meshBasicMaterial color={new THREE.Color(tm("#ff8f3c")).multiplyScalar(0.85)} toneMapped={false} />
          )}
        </mesh>
        <mesh scale={1.03}>
          <sphereGeometry args={[SUN_R, 40, 26]} />
          <shaderMaterial
            args={[{
              uniforms: { uColor: { value: new THREE.Color("#ffd9a0") }, uPower: { value: 2.4 } },
              vertexShader: ATMO_VERT,
              fragmentShader: LIMB_FRAG,
              transparent: true,
              blending: blend(),
              depthWrite: false,
              side: THREE.BackSide,
            }]}
          />
        </mesh>
      </group>

      {/* The journey opens here: the hero, in the world. */}
      <group ref={(el) => { heroRef.current = el; }}>
        <HeroWorld />
      </group>

      <CrashRock geo={tex.rock} glow={tex.glow} onImpact={() => setCrashTick((x) => x + 1)} />

      <PerfSampler tier={tier} />
    </>
  );
}

/** Canvas-texture text label: small kick line over a bold title, theme tinted. */
function labelTex(kick: string, title: string) {
  return canvasTex(640, 160, (g) => {
    g.clearRect(0, 0, 640, 160);
    g.textBaseline = "top";
    if (kick) {
      // Letter-spaced mono kicker over a hairline rule: an instrument label
      // that matches the rest of the HUD instead of loose small text.
      g.font = "600 21px ui-monospace, SFMono-Regular, monospace";
      g.fillStyle = tm("#b4c0d6");
      let x = 4;
      for (const ch of kick.toUpperCase().slice(0, 44)) {
        g.fillText(ch, x, 8);
        x += g.measureText(ch).width + 2.4;
      }
      g.globalAlpha = 0.45;
      g.fillRect(4, 40, Math.min(604, x - 4), 1);
      g.globalAlpha = 1;
    }
    let fs = 52;
    g.font = `800 ${fs}px system-ui, -apple-system, sans-serif`;
    while (g.measureText(title).width > 624 && fs > 26) {
      fs -= 4;
      g.font = `800 ${fs}px system-ui, -apple-system, sans-serif`;
    }
    g.fillStyle = tm("#f1e8ff");
    g.fillText(title, 0, 58);
  });
}

/** A billboarded text sprite that belongs to a celestial object. */
function Label({ kick, title, position, scale = 1 }: { kick: string; title: string; position: [number, number, number]; scale?: number }) {
  const ink = tm("#f1e8ff");
  const tex = useMemo(() => labelTex(kick, title), [kick, title, ink]);
  const w = 5.2 * scale;
  return (
    <sprite position={position} scale={[w, w * 0.25, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} />
    </sprite>
  );
}

/** Typography for the anchored detail panels (borderless, haloed, no cards). */
/** Word-wrap helper for placard text. */
function wrapLine(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(" ");
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (cur && g.measureText(t).width > max) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}

/** The active item's detail card drawn to a canvas texture: a world object. */
function placardTex(kick: string, title: string, lines: string[], foot: string) {
  return canvasTex(1024, 576, (g) => {
    g.clearRect(0, 0, 1024, 576);
    // Deep gradient panel, hairline border, bright corner ticks: reads as a
    // precision instrument panel instead of a flat grey card.
    const panel = () => {
      g.beginPath();
      g.roundRect(6, 6, 1012, 564, 24);
    };
    panel();
    const fill = g.createLinearGradient(0, 0, 0, 576);
    fill.addColorStop(0, tm("#090314"));
    fill.addColorStop(1, tm("#030006"));
    g.globalAlpha = 0.9;
    g.fillStyle = fill;
    g.fill();
    g.globalAlpha = 0.34;
    g.lineWidth = 2;
    g.strokeStyle = tm("#a35cff");
    panel();
    g.stroke();
    g.globalAlpha = 1;
    g.lineWidth = 4;
    const corners: [number, number, number, number][] = [[34, 34, 1, 1], [990, 34, -1, 1], [34, 542, 1, -1], [990, 542, -1, -1]];
    for (const [x, y, sx, sy] of corners) {
      g.beginPath();
      g.moveTo(x + sx * 44, y);
      g.lineTo(x, y);
      g.lineTo(x, y + sy * 44);
      g.stroke();
    }
    g.textBaseline = "top";
    g.font = "600 24px ui-monospace, SFMono-Regular, monospace";
    g.fillStyle = tm("#a35cff");
    let kx = 40;
    for (const ch of kick.toUpperCase().slice(0, 60)) {
      g.fillText(ch, kx, 40);
      kx += g.measureText(ch).width + 2.6;
    }
    g.globalAlpha = 0.4;
    g.fillRect(40, 78, Math.min(760, kx - 40), 1);
    g.globalAlpha = 1;
    let fs = 56;
    g.font = `800 ${fs}px system-ui, -apple-system, sans-serif`;
    while (g.measureText(title).width > 930 && fs > 30) {
      fs -= 4;
      g.font = `800 ${fs}px system-ui, -apple-system, sans-serif`;
    }
    g.fillStyle = tm("#f1e8ff");
    g.fillText(title, 40, 96);
    g.font = "400 29px system-ui, -apple-system, sans-serif";
    // Body copy follows the text token, not the muted one: on the six light
    // themes a muted grey panel plus muted grey text was too faint to read.
    g.globalAlpha = 0.84;
    g.fillStyle = tm("#f1e8ff");
    let y = 186;
    for (const line of lines) {
      for (const w of wrapLine(g, line, 930)) {
        if (y > 452) break;
        g.fillText(w, 40, y);
        y += 42;
      }
      y += 12;
    }
    g.globalAlpha = 1;
    if (foot) {
      g.globalAlpha = 0.35;
      g.fillStyle = tm("#a35cff");
      g.fillRect(40, 498, 944, 1);
      g.globalAlpha = 1;
      g.font = "600 24px ui-monospace, SFMono-Regular, monospace";
      g.fillStyle = tm("#a35cff");
      g.fillText(foot.slice(0, 70), 40, 514);
    }
  });
}

/** A placard plane floating beside its planet; part of the 3D world. */
function Placard({ at, kick, title, lines, foot = "", scale = 1 }: { at: [number, number, number]; kick: string; title: string; lines: string[]; foot?: string; scale?: number }) {
  const t = useMemo(
    () => placardTex(kick, title, lines, foot),
    // tm() values in the deps redraw the texture when the theme changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kick, title, lines.join("|"), foot, tm("#030006"), tm("#090314"), tm("#f1e8ff"), tm("#b4c0d6"), tm("#a35cff")],
  );
  useEffect(() => () => t.dispose(), [t]);
  const ref = useRef<THREE.Mesh>(null);
  const popT0 = useRef(-1);
  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    if (popT0.current < 0) popT0.current = state.clock.elapsedTime;
    const k = Math.min(1, (state.clock.elapsedTime - popT0.current) / 0.45);
    if (k < 1) {
      const e = 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
      m.scale.setScalar(scale * (0.5 + 0.5 * e));
    } else {
      m.scale.setScalar(scale);
    }
  });
  return (
    <mesh ref={ref} position={at} scale={scale}>
      <planeGeometry args={[5.4, 3.04]} />
      <meshBasicMaterial map={t} transparent depthWrite={false} />
    </mesh>
  );
}

/** Placard anchor: beside the planet on wide screens; on narrow screens
 *  below it, pulled toward the camera path so it stays inside the frame. */
function placardSpot(r: number, stop: number, worldX = 0): [number, number, number] {
  if (typeof window !== "undefined" && window.innerWidth < 640) return [-worldX * 0.62, -(r + 3.0), 1.2];
  return [(stop % 2 === 1 ? 1 : -1) * (r + 3.8), 0.8, 0];
}

/** Saturn's ring of project stones: one instanced mesh. */
function RingStones({ tex, grain, count, radius, tilt }: { tex: THREE.BufferGeometry; grain: THREE.Texture; count: number; radius: number; tilt: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const stones = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + r() * 0.08;
      const rad = radius * (1.05 + r() * 0.55);
      return { p: new THREE.Vector3(Math.cos(a) * rad, (r() - 0.5) * 0.22, Math.sin(a) * rad), s: 0.05 + r() * 0.1, rot: new THREE.Euler(r() * 3, r() * 3, r() * 3) };
    });
  }, [count, radius]);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const tmp = new THREE.Object3D();
    const col = new THREE.Color();
    stones.forEach((s, i) => {
      tmp.position.copy(s.p);
      tmp.rotation.copy(s.rot);
      tmp.scale.setScalar(s.s);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
      m.setColorAt(i, col.setScalar(0.5 + ((i * 37) % 50) / 100));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [stones]);
  return (
    <instancedMesh ref={ref} args={[tex, undefined, stones.length]} rotation={[tilt * 0.6, 0, tilt * 0.4]}>
      <meshBasicMaterial map={grain} color="#a49cae" vertexColors />
    </instancedMesh>
  );
}

/* ---------- The hero, inside the world (step 1B) ---------- */
/** Where the opening name floats: on the camera's initial view axis. */
const HERO_POS = new THREE.Vector3(-1.7, -0.35, 5);
const HERO_FONT = "/fonts/droid_sans_bold.typeface.json";
const HERO_ROLES = ["AI/ML Engineer", "Deep Learning Engineer", "Computer Vision Engineer"];

/** One extruded line of the hero name, theme tinted like the old Name3D. */
function HeroLine({ txt }: { txt: string }) {
  const light = isLight();
  const face = light ? tm("#a35cff") : tm("#c79bff");
  const side = light ? tm("#7c3aed") : tm("#a35cff");
  return (
    <Text3D font={HERO_FONT} size={1} height={0.16} curveSegments={6} bevelEnabled bevelSize={0.008} bevelThickness={0.015} bevelSegments={1} letterSpacing={0.04}>
      {txt}
      <meshStandardMaterial attach="material-0" color={face} emissive={face} emissiveIntensity={0.45} metalness={0.05} roughness={0.42} />
      <meshStandardMaterial attach="material-1" color={side} metalness={0.1} roughness={0.5} />
    </Text3D>
  );
}

/** The name as real lettering in space. Rendered twice, back to back, so it
 *  still reads correctly when you look back at it after flying past. */
function HeroName() {
  useThemeColors();
  const spin = useRef<THREE.Group>(null);
  const fit = useRef<THREE.Group>(null);
  const lineRefs = useRef<(THREE.Group | null)[]>([]);
  const frontRefs = useRef<(THREE.Group | null)[]>([]);
  const backRefs = useRef<(THREE.Group | null)[]>([]);
  const { viewport } = useThree();
  const frames = useRef(0);
  const lines = ["HARDIK", "SONAWANE"];
  const aspectKey = viewport.aspect.toFixed(2);
  const lastKey = useRef("");
  if (aspectKey !== lastKey.current) {
    lastKey.current = aspectKey;
    frames.current = 0;
  }

  useFrame((state) => {
    const g = spin.current;
    if (!g) return;
    const f = fit.current;
    // Centre each line and fit the lettering to the opening frame once the
    // font geometry is measurable (first frames after the font loads).
    if (f && frames.current < 90) {
      frames.current++;
      f.scale.setScalar(1);
      g.updateMatrixWorld(true);
      let ok = lineRefs.current.length === lines.length;
      const gap = 1.35;
      lineRefs.current.forEach((lg, i) => {
        const fr = frontRefs.current[i];
        const br = backRefs.current[i];
        if (!lg || !fr || !br) { ok = false; return; }
        fr.position.set(0, 0, 0);
        br.position.set(0, 0, 0);
        lg.position.set(0, 0, 0);
        lg.updateMatrixWorld(true);
        const fb = new THREE.Box3().setFromObject(fr);
        if (fb.isEmpty()) { ok = false; return; }
        const c = fb.getCenter(new THREE.Vector3());
        fr.position.set(-c.x, -c.y, 0);
        br.position.set(-c.x, -c.y, 0);
        lg.position.set(0, (lines.length - 1) * gap * 0.5 - i * gap, 0);
      });
      f.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(f);
      const w = box.max.x - box.min.x;
      if (ok && w > 0.5) {
        // Fit to the opening frame: 84% of the visible width at the hero's
        // depth from the start camera (9.4 units, fov 55), capped on desktop.
        const vpW = 2 * 9.4 * Math.tan((55 * Math.PI) / 360) * viewport.aspect;
        f.scale.setScalar(Math.min(6.4, vpW * 0.84) / w);
        frames.current = 90;
      }
    }
    const t = state.clock.elapsedTime;
    g.position.y = Math.sin(t * 0.7) * 0.08;
    g.rotation.y = Math.sin(t * 0.23) * 0.05;
    // Show only the copy facing the camera: front before you pass it, the
    // rotated back copy once you have flown by and look back.
    const front = state.camera.position.z > HERO_POS.z;
    for (let i = 0; i < frontRefs.current.length; i++) {
      const fr = frontRefs.current[i];
      const br = backRefs.current[i];
      if (fr) fr.visible = front;
      if (br) br.visible = !front;
    }
  });

  return (
    <group ref={spin}>
      <group ref={fit}>
        {lines.map((txt, i) => (
          <group key={txt} ref={(el) => { lineRefs.current[i] = el; }}>
            <group ref={(el) => { frontRefs.current[i] = el; }}>
              <HeroLine txt={txt} />
            </group>
            <group rotation={[0, Math.PI, 0]}>
              <group ref={(el) => { backRefs.current[i] = el; }}>
                <HeroLine txt={txt} />
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

/** His photo as a world object: a portrait disc above the name. */
function HeroAvatar() {
  const tex = useTexture("/1-profile.jpg");
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    // Crop to the face, matching the old round avatar's framing.
    tex.repeat.set(0.34, 0.34);
    tex.offset.set(0.33, 0.64);
    tex.needsUpdate = true;
  }, [tex]);
  return (
    <group position={[0, 2.85, 0]}>
      <mesh>
        <circleGeometry args={[0.92, 48]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <ringGeometry args={[0.95, 1.05, 48]} />
        <meshBasicMaterial color={tm("#a35cff")} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Welcome placard beside the name; the role line cycles like the old typing. */
function HeroPlacard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % HERO_ROLES.length), 2400);
    return () => clearInterval(id);
  }, []);
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  const at: [number, number, number] = narrow ? [0.4, -1.55, 1.6] : [5.2, -0.6, 0];
  return (
    <Placard
      at={at}
      scale={narrow ? 0.55 : 0.8}
      kick="// welcome to the neural verse"
      title={`> ${HERO_ROLES[i]}_`}
      lines={["I build AI that sees, learns and moves.", "Scroll to fly the solar system - drag to look around"]}
    />
  );
}

/** The opening of the journey: name, photo and welcome, all in space. */
function HeroWorld() {
  return (
    <group position={[HERO_POS.x, HERO_POS.y, HERO_POS.z]}>
      <Suspense fallback={null}>
        <HeroName />
        <HeroAvatar />
      </Suspense>
      <HeroPlacard />
    </group>
  );
}

/** On phones the info placard anchors below the view with a weighted, damped
 *  follow, so it always lands fully inside the narrow frame. It still lives
 *  in the world (WebGL), just carried by the camera instead of the planet. */
function MobileAnchor({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const init = useRef(false);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, dt) => {
    const m = g.current;
    if (!m) return;
    state.camera.getWorldDirection(dir);
    target.copy(state.camera.position).addScaledVector(dir, 8);
    target.y -= 2.6;
    if (!init.current) {
      init.current = true;
      m.position.copy(target);
      m.quaternion.copy(state.camera.quaternion);
      return;
    }
    m.position.x = THREE.MathUtils.damp(m.position.x, target.x, 5, dt);
    m.position.y = THREE.MathUtils.damp(m.position.y, target.y, 5, dt);
    m.position.z = THREE.MathUtils.damp(m.position.z, target.z, 5, dt);
    m.quaternion.slerp(state.camera.quaternion, 1 - Math.exp(-5 * dt));
  });
  return <group ref={g}>{children}</group>;
}

/** Section placards: beside the planet on wide screens; camera-carried below
 *  the view on narrow ones. */
function InfoPlacard({ spot, kick, title, lines, foot, scale = 1 }: { spot: [number, number, number]; kick: string; title: string; lines: string[]; foot?: string; scale?: number }) {
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  const scene = useThree((s) => s.scene);
  if (narrow) {
    // Portal out of the planet group: MobileAnchor sets world coordinates,
    // so it must live at the scene root, not under a planet's transform.
    return createPortal(
      <MobileAnchor>
        <Placard at={[0, 0, 0]} scale={0.62} kick={kick} title={title} lines={lines} foot={foot} />
      </MobileAnchor>,
      scene,
    );
  }
  return <Placard at={spot} scale={scale} kick={kick} title={title} lines={lines} foot={foot} />;
}

/** Thin orbit rings around the Sun, visible only in the deep-space overview.
 *  1px line loops: they never thin out with distance the way a mesh would. */
function OrbitGuides() {
  const refs = useRef<(THREE.LineLoop | null)[]>([]);
  const geos = useMemo(
    () =>
      Object.values(ORBIT_R).map((r) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 128; i++) {
          const a = (i / 128) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        }
        return new THREE.BufferGeometry().setFromPoints(pts);
      }),
    [],
  );
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  useFrame(() => {
    refs.current.forEach((m) => {
      if (!m) return;
      m.visible = overview.k > 0.02;
      (m.material as THREE.LineBasicMaterial).opacity = overview.k * 0.7;
    });
  });
  // Rendered inside the Sun group, which is already at SUN_POS: origin here.
  return (
    <group>
      {geos.map((g, i) => (
        <lineLoop key={i} geometry={g} ref={(el) => { refs.current[i] = el; }} raycast={() => null}>
          <lineBasicMaterial color={tm("#c0d4f8")} transparent opacity={0} depthWrite={false} blending={blend()} />
        </lineLoop>
      ))}
    </group>
  );
}

/** The asteroid that answers a planet tap: breaks off the planet, flies into
 *  the screen, flashes, shakes the camera; then the info placard pops in. */
function CrashRock({ geo, glow, onImpact }: { geo: THREE.BufferGeometry; glow: THREE.Texture; onImpact: () => void }) {
  const rock = useRef<THREE.Mesh>(null);
  const flash = useRef<THREE.Sprite>(null);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (crash.pending) {
      crash.pending = false;
      crash.t0 = t;
    }
    const r = rock.current;
    if (r) {
      if (crash.t0 >= 0 && !crash.impacted) {
        const k = Math.min(1, (t - crash.t0) / 0.7);
        const e = k * k * (3 - 2 * k);
        state.camera.getWorldDirection(dir);
        target.copy(state.camera.position).addScaledVector(dir, 1.35);
        r.position.lerpVectors(crash.from, target, e);
        r.scale.setScalar(0.3 + e * 1.3);
        r.rotation.x += 0.22;
        r.rotation.y += 0.3;
        r.visible = true;
        if (k >= 1) {
          crash.impacted = true;
          crash.shake = 1;
          crash.flashT = t;
          crash.shownStop = crash.stop;
          r.visible = false;
          onImpact();
        }
      } else {
        r.visible = false;
      }
    }
    const sp = flash.current;
    if (sp) {
      if (crash.flashT >= 0) {
        const ft = t - crash.flashT;
        if (ft < 0.55) {
          state.camera.getWorldDirection(dir);
          sp.position.copy(state.camera.position).addScaledVector(dir, 1.2);
          sp.scale.setScalar(2.5 + ft * 9);
          (sp.material as THREE.SpriteMaterial).opacity = 0.85 * (1 - ft / 0.55);
          sp.visible = true;
        } else {
          sp.visible = false;
          crash.flashT = -1;
        }
      } else {
        sp.visible = false;
      }
    }
  });
  return (
    <>
      <mesh ref={rock} geometry={geo} visible={false}>
        <meshBasicMaterial color={tm("#c9b8e8")} vertexColors />
      </mesh>
      <sprite ref={flash} visible={false}>
        <spriteMaterial map={glow} color={tm("#d9c8ff")} transparent opacity={0} depthWrite={false} blending={blend()} fog={false} />
      </sprite>
    </>
  );
}

export default function Universe() {
  const low = useLowPower();
  const [forced, setForced] = useState(false);
  const [tierOverride, setTierOverride] = useState<number | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setForced(q.get("space") === "full");
    const t = q.get("tier");
    if (t === "0" || t === "1" || t === "2") setTierOverride(+t);
  }, []);
  const tier = tierOverride ?? (low && !forced ? 0 : isCoarse() ? 1 : 2);
  const dprCap = [1.25, 1.5, 1.75][tier];

  return (
    <Canvas
      camera={{ position: [0, 0.6, 14], fov: 55, near: 0.1, far: 220 }}
      dpr={[1, dprMax(dprCap)]}
      gl={{ antialias: tier > 0, powerPreference: "high-performance" }}
    >
      <Scene tier={tier} />
      <AdaptiveQuality max={dprMax(dprCap)} min={tier === 2 ? 1 : 0.8} />
    </Canvas>
  );
}
