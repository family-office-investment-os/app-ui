import React, { useState } from "react";
import { Lock, Plus, Shield, Trash2 } from "lucide-react";
import type { LocalEstateChecklist } from "../types/models";

interface EstateVaultPanelProps {
  checklist: LocalEstateChecklist;
  onChange: (next: LocalEstateChecklist) => void;
}

export function EstateVaultPanel({ checklist, onChange }: EstateVaultPanelProps) {
  const [assetId, setAssetId] = useState("");
  const [appraisalDate, setAppraisalDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");

  const [schemeType, setSchemeType] = useState<
    "Shamir" | "MultiSig" | "Passphrase_Split"
  >("MultiSig");
  const [locationsText, setLocationsText] = useState("");

  function addValuation(e: React.FormEvent) {
    e.preventDefault();
    if (!assetId.trim()) return;
    onChange({
      ...checklist,
      alternative_asset_valuations: [
        ...checklist.alternative_asset_valuations,
        {
          asset_id: assetId.trim(),
          appraisal_date: appraisalDate,
          appraiser_notes: notes.trim(),
        },
      ],
    });
    setAssetId("");
    setNotes("");
  }

  function addCustodyScheme(e: React.FormEvent) {
    e.preventDefault();
    const locations = locationsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (locations.length === 0) return;

    onChange({
      ...checklist,
      crypto_split_custody_metadata: [
        ...checklist.crypto_split_custody_metadata,
        {
          scheme_type: schemeType,
          custodian_locations: locations,
          raw_seed_phrase_stored: false,
        },
      ],
    });
    setLocationsText("");
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="p-4 rounded-lg bg-royal text-white flex items-center gap-3">
        <Lock className="w-5 h-5 text-gold shrink-0" />
        <div>
          <div className="font-semibold text-sm">
            100% Local-Only Estate &amp; Governance Vault (Zero Network Transmission)
          </div>
          <p className="text-slate-300">
            This tab is stripped by the Zero-PII scrubber and NEVER sent to core-engine or any AI
            provider. Stored solely in your encrypted browser vault &amp; .vault.json backup.
          </p>
        </div>
      </div>

      {/* Governance Checkboxes */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-royal">
          Annual Governance &amp; Succession Checklist
        </h3>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={checklist.beneficiary_designations_reviewed}
            onChange={(e) =>
              onChange({
                ...checklist,
                beneficiary_designations_reviewed: e.target.checked,
              })
            }
          />
          <span>
            Registered account beneficiary &amp; successor-holder designations audited this year
          </span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={checklist.corporate_minutes_up_to_date}
            onChange={(e) =>
              onChange({
                ...checklist,
                corporate_minutes_up_to_date: e.target.checked,
              })
            }
          />
          <span>
            Corporate minute book, annual resolutions, and dual-will isolation up to date
          </span>
        </label>
      </div>

      {/* Alternative Asset FMV Log */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-royal">
          Alternative &amp; LPP Asset Appraisal Log
        </h3>
        <form onSubmit={addValuation} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            placeholder="Asset Label (e.g., Real Estate / Collectible)"
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
          <input
            type="date"
            value={appraisalDate}
            onChange={(e) => setAppraisalDate(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
          <input
            placeholder="Appraiser / FMV Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-royal text-white font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Log
          </button>
        </form>

        {checklist.alternative_asset_valuations.length > 0 && (
          <ul className="divide-y divide-slate-100 border border-slate-200 rounded">
            {checklist.alternative_asset_valuations.map((v, idx) => (
              <li key={idx} className="px-3 py-2 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-royal">{v.asset_id}</span>{" "}
                  <span className="text-slate-400">({v.appraisal_date})</span> —{" "}
                  <span className="text-slate-700">{v.appraiser_notes}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...checklist,
                      alternative_asset_valuations:
                        checklist.alternative_asset_valuations.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Split-Custody Crypto Metadata (NEVER stores seed phrases) */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-royal flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-gold" /> Split-Custody Recovery Metadata
          </h3>
          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[11px]">
            raw_seed_phrase_stored: false
          </span>
        </div>
        <p className="text-slate-500">
          Record ONLY physical custodian locations and recovery scheme types. Never enter raw seed
          phrases or private keys anywhere in this application.
        </p>

        <form onSubmit={addCustodyScheme} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <select
            value={schemeType}
            onChange={(e) =>
              setSchemeType(
                e.target.value as "Shamir" | "MultiSig" | "Passphrase_Split",
              )
            }
            className="border border-slate-300 rounded px-2.5 py-1.5"
          >
            <option value="MultiSig">MultiSig</option>
            <option value="Shamir">Shamir</option>
            <option value="Passphrase_Split">Passphrase_Split</option>
          </select>
          <input
            placeholder="Locations (comma-separated, e.g., Safe A, Bank Vault B)"
            value={locationsText}
            onChange={(e) => setLocationsText(e.target.value)}
            className="sm:col-span-2 border border-slate-300 rounded px-2.5 py-1.5"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-royal text-white font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Metadata
          </button>
        </form>

        {checklist.crypto_split_custody_metadata.length > 0 && (
          <ul className="divide-y divide-slate-100 border border-slate-200 rounded">
            {checklist.crypto_split_custody_metadata.map((c, idx) => (
              <li key={idx} className="px-3 py-2 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-royal">{c.scheme_type}</span>:{" "}
                  {c.custodian_locations.join(" · ")}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...checklist,
                      crypto_split_custody_metadata:
                        checklist.crypto_split_custody_metadata.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
