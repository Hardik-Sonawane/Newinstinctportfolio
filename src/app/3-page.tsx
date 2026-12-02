import dynamic from "next/dynamic";
import Hero from "@/components/Hero";

const NeuralCore = dynamic(() => import("@/components/NeuralCore"));

export default function Home() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#05070f]">
      <div className="absolute inset-0">
        <NeuralCore />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#05070f_100%)]" />
      <Hero />
    </main>
  );
}
