import { describe, expect, it } from "vitest";
import { createSheet06DemoVault } from "./demoData";
import { decryptVaultState, encryptVaultState } from "./vault";
import { buildZeroPiiPayload } from "./scrubber";

describe("Spec 002 Criteria 2: AES-GCM Vault Encryption & Restoration", () => {
  it("encrypts and restores 100% of Entities, Accounts, Holdings, Snapshots, and Config", async () => {
    const original = createSheet06DemoVault();
    original.estate_checklist.beneficiary_designations_reviewed = true;

    const encrypted = await encryptVaultState(original, "CorrectHorseBatteryStaple!");
    expect(encrypted.version).toBe("1.0");
    expect(encrypted.crypto.cipher).toBe("AES-GCM");
    expect(encrypted.crypto.kdf_params.iterations).toBeGreaterThanOrEqual(100_000);
    expect(encrypted.ciphertext).not.toContain("SAMPLE_INFRA");

    const restored = await decryptVaultState(encrypted, "CorrectHorseBatteryStaple!");
    expect(restored).toEqual(original);
  });

  it("rejects decryption with the wrong passphrase", async () => {
    const original = createSheet06DemoVault();
    const encrypted = await encryptVaultState(original, "RightPassphrase123");
    await expect(
      decryptVaultState(encrypted, "WrongPassphrase999"),
    ).rejects.toThrow();
  });
});

describe("Spec 001 §4: Zero-PII Outbound Scrubber", () => {
  it("strips real entity labels, institution names, estate checklist, and BYOK keys", () => {
    const vault = createSheet06DemoVault();
    vault.entities[0]!.label = "Real Family Trust";
    vault.accounts[0]!.institution_label = "Private Swiss Bank";
    vault.byok_settings.api_key = "AIzaSySecretKeyDoNotLeak";
    vault.estate_checklist.crypto_split_custody_metadata.push({
      scheme_type: "Shamir",
      custodian_locations: ["Safe A - Vancouver"],
      raw_seed_phrase_stored: false,
    });

    const sanitized = buildZeroPiiPayload(vault);
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain("Real Family Trust");
    expect(serialized).not.toContain("Private Swiss Bank");
    expect(serialized).not.toContain("AIzaSySecretKeyDoNotLeak");
    expect(serialized).not.toContain("Safe A - Vancouver");
    expect(serialized).not.toContain("crypto_split_custody_metadata");
    expect(sanitized.entities[0]?.label).toBe("Entity_1");
    expect(sanitized.accounts[0]?.institution_label).toBe("Custodian_1");
  });
});
