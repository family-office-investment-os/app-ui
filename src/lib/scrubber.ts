import type { Account, Entity, Holding, UserConfig, VaultState } from "../types/models";

export interface SanitizedLedgerPayload {
  user_config: UserConfig;
  entities: Entity[];
  accounts: Account[];
  holdings: Holding[];
}

/**
 * Zero-PII Outbound Scrubber (Spec 001 §4 & Spec 002 §5.4).
 * Strips all real entity names, account names, institution labels,
 * estate_checklist fields, and BYOK keys before any network request leaves the browser.
 */
export function buildZeroPiiPayload(state: VaultState): SanitizedLedgerPayload {
  const entityAliasMap = new Map<string, string>();
  const sanitizedEntities: Entity[] = state.entities.map((e, idx) => {
    const alias = `Entity_${idx + 1}`;
    entityAliasMap.set(e.entity_id, alias);
    return {
      entity_id: e.entity_id,
      label: alias,
      entity_type: e.entity_type,
      jurisdiction_code: e.jurisdiction_code,
    };
  });

  const sanitizedAccounts: Account[] = state.accounts.map((a, idx) => ({
    account_id: a.account_id,
    entity_id: a.entity_id,
    label: `Account_${idx + 1}`,
    tax_primitive: a.tax_primitive,
    institution_label: `Custodian_${idx + 1}`,
  }));

  return {
    user_config: state.user_config,
    entities: sanitizedEntities,
    accounts: sanitizedAccounts,
    holdings: state.holdings,
  };
}
