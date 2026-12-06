import dynamic from "next/dynamic";
import Nav from "@/components/Nav";
import NeuronCursor from "@/components/NeuronCursor";
import SunsetScroll from "@/components/SunsetScroll";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollFly from "@/components/ScrollFly";

const SpaceJourney = dynamic(() => import("@/components/SpaceJourney"));
const SpaceFlight = dynamic(() => import("@/components/SpaceFlight"));

export default function Home() {
  return (
    <main className="relative w-full bg-[color:var(--t-bg)]">
      <a
        href="#about"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cyan-400 focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-[color:var(--t-on)]"
      >
        Skip to content
      </a>
      <div className="fixed inset-0 z-[2]" aria-hidden="true">
        <SpaceJourney />
      </div>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--t-bg)_100%)]" />
      <SunsetScroll />
      <NeuronCursor />
      <SmoothScroll />
      <ScrollFly />
      <Nav />
      <SpaceFlight />
    </main>
  );
}
