import dynamic from "next/dynamic";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Skills from "@/components/Skills";
import Projects from "@/components/Projects";
import Experience from "@/components/Experience";
import Contact from "@/components/Contact";
import Credentials from "@/components/Credentials";
import Nav from "@/components/Nav";
import NeuronCursor from "@/components/NeuronCursor";
import SunsetScroll from "@/components/SunsetScroll";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollFly, { Fly } from "@/components/ScrollFly";

const NeuralCore = dynamic(() => import("@/components/SpaceJourney"));

export default function Home() {
  return (
    <main className="relative w-full bg-[color:var(--t-bg)]">
      <a
        href="#about"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cyan-400 focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-[color:var(--t-on)]"
      >
        Skip to content
      </a>
      <div className="fixed inset-0 z-0" aria-hidden="true">
        <NeuralCore />
      </div>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--t-bg)_100%)]" />
      <SunsetScroll />
      <NeuronCursor />
      <SmoothScroll />
      <ScrollFly />
      <Nav />
      <div id="top" className="relative z-10">
        <Hero />
        <Fly><About /></Fly>
        <Skills />
        <Fly><Projects /></Fly>
        <Experience />
        <Credentials />
        <Contact />
      </div>
    </main>
  );
}
