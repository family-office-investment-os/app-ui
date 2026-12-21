import { describe, expect, it } from "vitest";
import { parseBrokerageCsv, scrubRawStatementText } from "./statementParser";

describe("Spec 004 §2: Client-Side PII Pre-Scrubber & CSV Parser", () => {
  it("strips emails, tax IDs, account numbers, postal codes, and phone numbers locally", () => {
    const raw = `
      Account Number: 8821-994021
      Holder Email: founder@example.com
      SIN: 123-456-789
      Postal: V6B 1A1
      Phone: (604) 555-0199
      Holding: VFV, 100 units @ $120.50
    `;

    const scrubbed = scrubRawStatementText(raw);
    expect(scrubbed).not.toContain("8821-994021");
    expect(scrubbed).not.toContain("founder@example.com");
    expect(scrubbed).not.toContain("123-456-789");
    expect(scrubbed).not.toContain("V6B 1A1");
    expect(scrubbed).not.toContain("604");
    expect(scrubbed).toContain("VFV, 100 units @ $120.50");
  });

  it("parses standard multi-currency brokerage CSV rows into human-verifiable drafts", () => {
    const csv = [
      "Ticker,Asset Name,Currency,Units,Cost Basis,Current Price,MER,Yield",
      "XEQT,Core Global Equity,CAD,250,$28.50,$34.20,0.20%,1.80%",
      "SGOV,US Treasury 0-3M,USD,100,100.10,100.25,0.09%,4.50%",
    ].join("\n");

    const drafts = parseBrokerageCsv(csv);
    expect(drafts).toHaveLength(2);
    expect(drafts[0]).toMatchObject({
      ticker: "XEQT",
      native_currency: "CAD",
      units: 250,
      unit_cost_basis: 28.5,
      current_price: 34.2,
      annual_mer_pct: 0.2,
      annual_yield_pct: 1.8,
      asset_jurisdiction: "CA",
    });
    expect(drafts[1]?.ticker).toBe("SGOV");
    expect(drafts[1]?.native_currency).toBe("USD");
  });
});
