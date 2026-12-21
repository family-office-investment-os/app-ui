import { useState } from "react";
import { FileSearch, CheckCircle2 } from "lucide-react";
import type { VaultState } from "../types/models";
import {
  extractResearchSignalsWithBYOK,
  type ResearchSignalExtraction,
} from "../lib/statementParser";

interface ResearchInboxProps {
  vault: VaultState;
  onApplySignals: (signals: {
    earnings_revisions_trend?: "POSITIVE" | "FLAT" | "NEGATIVE";
    institutional_positioning?: "CROWDED" | "NEUTRAL" | "WASHED_OUT";
    central_bank_tone?: "HAWKISH" | "SHIFTING" | "DOVISH";
  }) => void;
  onNotify: (msg: string) => void;
  onError: (err: string) => void;
}

export function ResearchInbox({
  vault,
  onApplySignals,
  onNotify,
  onError,
}: ResearchInboxProps) {
  const [transcript, setTranscript] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [result, setResult] = useState<ResearchSignalExtraction | null>(null);

  async function handleExtract() {
    if (!transcript.trim()) {
      onError("Paste a research note, earnings call, or macro transcript first.");
      return;
    }
    setExtracting(true);
    try {
      const extracted = await extractResearchSignalsWithBYOK(
        transcript,
        vault.byok_settings.provider,
        vault.byok_settings.api_key,
      );
      setResult(extracted);
      onNotify("Research signals extracted. Review and confirm before applying.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Research extraction failed.");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-royal">
            BYOK Research Inbox (Spec 004 v1.1 — Human-Confirmed Signal Suggestions)
          </h3>
          <p className="text-slate-500">
            Paste macro transcripts or institutional notes to extract thesis summaries and suggested
            context updates for your Gatekeeper controls.
          </p>
        </div>
        <button
          type="button"
          disabled={extracting}
          onClick={handleExtract}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-royal text-white font-semibold disabled:opacity-50"
        >
          <FileSearch className="w-3.5 h-3.5" />
          {extracting ? "Extracting..." : "Extract Research Signals"}
        </button>
      </div>

      <textarea
        rows={4}
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Paste earnings transcript, central bank minutes, or macro research notes here..."
        className="w-full border border-slate-300 rounded p-2.5"
      />

      {result && (
        <div className="p-4 rounded bg-slate-50 border border-slate-200 space-y-3">
          <div>
            <div className="font-semibold text-royal">Thesis Summary</div>
            <p className="text-slate-700 mt-1">{result.summary}</p>
          </div>

          {result.key_risks.length > 0 && (
            <div>
              <div className="font-semibold text-royal">Key Risks</div>
              <ul className="list-disc pl-5 text-slate-700 mt-1 space-y-0.5">
                {result.key_risks.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap gap-2">
              {result.suggested_signals.earnings_revisions_trend && (
                <span className="px-2 py-1 rounded bg-white border border-slate-300">
                  Earnings: <strong>{result.suggested_signals.earnings_revisions_trend}</strong>
                </span>
              )}
              {result.suggested_signals.institutional_positioning && (
                <span className="px-2 py-1 rounded bg-white border border-slate-300">
                  Positioning:{" "}
                  <strong>{result.suggested_signals.institutional_positioning}</strong>
                </span>
              )}
              {result.suggested_signals.central_bank_tone && (
                <span className="px-2 py-1 rounded bg-white border border-slate-300">
                  Central Bank: <strong>{result.suggested_signals.central_bank_tone}</strong>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onApplySignals(result.suggested_signals);
                onNotify("Confirmed signals applied to Deployment Gatekeeper.");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-700 text-white font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Apply Confirmed Signals
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
