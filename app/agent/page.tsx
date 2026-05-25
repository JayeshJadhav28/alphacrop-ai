import AgentPanel from "@/components/dashboard/AgentPanel";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Agent · AlphaCrop AI",
  description: "Agentic AI crop advisor — weather, soil, mandi & ML predictions in one pipeline",
};

export default function AgentPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">
              🧠 AI Agent
            </h1>
            <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />
              AGENTIC
            </span>
          </div>
          <p className="text-sm text-gray-500">
            5 specialized AI agents · Weather + Soil + Mandi + ML + Advisory pipeline
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <AgentPanel />
      </div>
    </div>
  );
}
