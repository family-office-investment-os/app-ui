import type {
  AllWeatherQuadrant,
  AssetClass,
  Holding,
  MacroSleeve,
} from "../types/models";

export interface ExtractedHoldingDraft {
  ticker: string;
  asset_name: string;
  isin?: string;
  native_currency: string;
  units: number;
  unit_cost_basis: number;
  current_price: number;
  annual_mer_pct: number;
  annual_yield_pct: number;
  asset_class: AssetClass;
  macro_sleeve: MacroSleeve;
  all_weather_quadrant: AllWeatherQuadrant;
  asset_jurisdiction: string;
}

export interface ResearchSignalExtraction {
  summary: string;
  key_risks: string[];
  suggested_signals: {
    earnings_revisions_trend?: "POSITIVE" | "FLAT" | "NEGATIVE";
    institutional_positioning?: "CROWDED" | "NEUTRAL" | "WASHED_OUT";
    central_bank_tone?: "HAWKISH" | "SHIFTING" | "DOVISH";
    cross_asset_panic_1sigma?: boolean;
  };
}

/**
 * Client-Side PII Pre-Scrubber (Spec 004 §2).
 * Strips account numbers, tax IDs (SSN/SIN), emails, phone numbers, and postal codes
 * locally in the browser BEFORE any text is sent to a user's BYOK LLM endpoint.
 */
export function scrubRawStatementText(raw: string): string {
  return raw
    // Emails
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    // SSN / SIN patterns (e.g., 123-45-6789 or 123-456-789)
    .replace(/\b\d{3}[-\s]?\d{2,3}[-\s]?\d{3,4}\b/g, "[REDACTED_TAX_ID]")
    // Account / Routing numbers labeled explicitly
    .replace(
      /(account\s*(?:#|no\.?|number)?\s*[:#-]?\s*)[A-Z0-9-]{4,20}/gi,
      "$1[REDACTED_ACCOUNT]",
    )
    // Canadian postal codes (e.g., V6B 1A1)
    .replace(/\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/gi, "[REDACTED_POSTAL]")
    // Phone numbers
    .replace(
      /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g,
      "[REDACTED_PHONE]",
    );
}

/**
 * Deterministic CSV Statement Parser (works 100% offline with $0 API calls).
 * Expected header columns (flexible aliases): ticker/symbol, name/asset, currency, units/qty, cost/cost_basis, price, mer, yield.
 */
export function parseBrokerageCsv(csvText: string): ExtractedHoldingDraft[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0]!
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ""));

  const findCol = (aliases: string[]): number =>
    headers.findIndex((h) => aliases.some((a) => h.includes(a)));

  const colTicker = findCol(["ticker", "symbol"]);
  const colName = findCol(["asset", "name", "description"]);
  const colCurrency = findCol(["currency", "ccy"]);
  const colUnits = findCol(["units", "qty", "quantity", "shares"]);
  const colCost = findCol(["cost", "basis", "avg"]);
  const colPrice = findCol(["price", "close", "last"]);
  const colMer = findCol(["mer", "expense"]);
  const colYield = findCol(["yield", "div"]);

  const drafts: ExtractedHoldingDraft[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!
      .split(",")
      .map((c) => c.trim().replace(/^"|"$/g, ""));

    const ticker = (colTicker >= 0 ? cols[colTicker] : "") || `ASSET_${i}`;
    const assetName = (colName >= 0 ? cols[colName] : "") || ticker;
    const rawCcy = (colCurrency >= 0 ? cols[colCurrency] : "USD") || "USD";
    const ccy = /^[A-Z]{3}$/i.test(rawCcy) ? rawCcy.toUpperCase() : "USD";
    const parseNum = (idx: number, fallback: number): number => {
      if (idx < 0 || !cols[idx]) return fallback;
      const cleaned = cols[idx]!.replace(/[$,%]/g, "");
      const n = Number(cleaned);
      return Number.isFinite(n) && n >= 0 ? n : fallback;
    };

    const units = parseNum(colUnits, 0);
    const cost = parseNum(colCost, 0);
    const price = parseNum(colPrice, cost);
    const mer = parseNum(colMer, 0.2);
    const yld = parseNum(colYield, 0);

    if (units <= 0 && price <= 0) continue;

    drafts.push({
      ticker: ticker.toUpperCase(),
      asset_name: assetName,
      native_currency: ccy,
      units,
      unit_cost_basis: cost,
      current_price: price,
      annual_mer_pct: mer,
      annual_yield_pct: yld,
      asset_class: "ETF",
      macro_sleeve: "Physical_Infrastructure",
      all_weather_quadrant: "Rising_Inflation",
      asset_jurisdiction: ccy === "CAD" ? "CA" : ccy === "EUR" ? "IE" : "US",
    });
  }

  return drafts;
}

function cleanJsonBlock(text: string): unknown {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

async function callUserBYOK(
  provider: "gemini" | "openai" | "anthropic",
  apiKey: string,
  systemPrompt: string,
  userContent: string,
): Promise<string> {
  if (!apiKey || apiKey.trim().length < 10) {
    throw new Error(
      "Enter your personal BYOK API key in Config & Vault first (zero server key fallback).",
    );
  }

  if (provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim(),
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userContent }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      },
    );
    if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  }

  if (provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.1,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content ?? "";
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey.trim(),
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: 2048,
      temperature: 0.1,
      system: systemPrompt,
      messages: [{ role: "user", content: userContent }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API returned HTTP ${res.status}`);
  const data = (await res.json()) as {
    content?: { text?: string }[];
  };
  return data.content?.[0]?.text ?? "";
}

/**
 * BYOK Universal Statement Parser (Spec 004 §2).
 * Always scrubs PII locally via scrubRawStatementText() before calling the user's LLM.
 */
export async function parseStatementWithBYOK(
  rawText: string,
  provider: "gemini" | "openai" | "anthropic",
  apiKey: string,
): Promise<ExtractedHoldingDraft[]> {
  const scrubbed = scrubRawStatementText(rawText);
  const systemPrompt = `Extract financial holdings from the scrubbed statement text. Return ONLY a JSON array of objects with fields:
ticker (string), asset_name (string), native_currency (3-letter ISO like USD, CAD, EUR), units (number), unit_cost_basis (number), current_price (number), annual_mer_pct (number, default 0.2), annual_yield_pct (number, default 0).`;

  const rawResp = await callUserBYOK(provider, apiKey, systemPrompt, scrubbed);
  const parsed = cleanJsonBlock(rawResp);
  if (!Array.isArray(parsed)) {
    throw new Error("BYOK parser did not return a JSON array of holdings.");
  }

  return parsed.map((row: Record<string, unknown>, idx: number) => ({
    ticker: String(row.ticker ?? `ASSET_${idx + 1}`).toUpperCase(),
    asset_name: String(row.asset_name ?? row.ticker ?? `Asset ${idx + 1}`),
    native_currency: /^[A-Z]{3}$/i.test(String(row.native_currency ?? "USD"))
      ? String(row.native_currency).toUpperCase()
      : "USD",
    units: Math.max(0, Number(row.units ?? 0) || 0),
    unit_cost_basis: Math.max(0, Number(row.unit_cost_basis ?? 0) || 0),
    current_price: Math.max(0, Number(row.current_price ?? 0) || 0),
    annual_mer_pct: Math.max(0, Number(row.annual_mer_pct ?? 0.2) || 0),
    annual_yield_pct: Math.max(0, Number(row.annual_yield_pct ?? 0) || 0),
    asset_class: "ETF",
    macro_sleeve: "Physical_Infrastructure",
    all_weather_quadrant: "Rising_Inflation",
    asset_jurisdiction: "US",
  }));
}

/**
 * BYOK Research Inbox Extractor (Spec 004 v1.1 Layer 1).
 * Suggests human-confirmed macro context updates without auto-applying them.
 */
export async function extractResearchSignalsWithBYOK(
  transcriptText: string,
  provider: "gemini" | "openai" | "anthropic",
  apiKey: string,
): Promise<ResearchSignalExtraction> {
  const scrubbed = scrubRawStatementText(transcriptText);
  const systemPrompt = `Analyze the pasted market research or macro transcript and return ONLY a JSON object with this exact shape:
{
  "summary": "2-3 sentence institutional thesis summary",
  "key_risks": ["risk 1", "risk 2"],
  "suggested_signals": {
    "earnings_revisions_trend": "POSITIVE" | "FLAT" | "NEGATIVE",
    "institutional_positioning": "CROWDED" | "NEUTRAL" | "WASHED_OUT",
    "central_bank_tone": "HAWKISH" | "SHIFTING" | "DOVISH",
    "cross_asset_panic_1sigma": true | false
  }
}`;

  const rawResp = await callUserBYOK(provider, apiKey, systemPrompt, scrubbed);
  const parsed = cleanJsonBlock(rawResp) as ResearchSignalExtraction;
  if (!parsed || typeof parsed.summary !== "string") {
    throw new Error("BYOK research extractor returned invalid JSON.");
  }
  return parsed;
}

export function draftToHolding(
  draft: ExtractedHoldingDraft,
  accountId: string,
  fxRateToBase = 1.0,
): Holding {
  return {
    holding_id: globalThis.crypto.randomUUID(),
    account_id: accountId,
    ticker: draft.ticker,
    asset_name: draft.asset_name,
    asset_class: draft.asset_class,
    macro_sleeve: draft.macro_sleeve,
    all_weather_quadrant: draft.all_weather_quadrant,
    native_currency: draft.native_currency,
    units: draft.units,
    unit_cost_basis: draft.unit_cost_basis,
    current_price: draft.current_price,
    entry_fx_rate_to_base: fxRateToBase,
    current_fx_rate_to_base: fxRateToBase,
    annual_mer_pct: draft.annual_mer_pct,
    annual_yield_pct: draft.annual_yield_pct,
    asset_jurisdiction: draft.asset_jurisdiction,
    provenance: "Manual",
    last_updated: new Date().toISOString(),
  };
}
