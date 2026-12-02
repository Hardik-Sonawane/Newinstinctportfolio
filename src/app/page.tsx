import dynamic from "next/dynamic";

const NeuralCore = dynamic(() => import("@/components/NeuralCore"));

export default function Home() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#05070f]">
      <div className="absolute inset-0">
        <NeuralCore />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-12 text-center text-cyan-200">
        <h1 className="text-4xl font-bold tracking-widest">THE NEURAL VERSE</h1>
        <p className="mt-2 text-sm opacity-70">Step 1: project setup. More coming soon.</p>
      </div>
    </main>
  );
}
