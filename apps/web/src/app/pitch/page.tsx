import { PitchWorkspace } from "@/components/pitch/PitchWorkspace";

export default function PitchPage() {
  return (
    <main className="min-h-screen bg-white">
      <div className="border-b border-gray-100 bg-gradient-to-b from-gray-900 to-gray-800 px-8 py-16 text-white">
        <p className="text-sm uppercase tracking-widest text-emerald-300">
          Investor mode
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">
          Snowball AI
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-gray-200">
          Hybrid RWA yield on Arc Testnet - USYC base yield plus Morpho
          leverage, bridged with Circle CCTP V2.
        </p>
      </div>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <PitchWorkspace />
      </div>
    </main>
  );
}
