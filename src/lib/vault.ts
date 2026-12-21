import type { VaultState } from "../types/models";

const PBKDF2_ITERATIONS = 100_000;
const DB_NAME = "family-office-os-vault";
const STORE_NAME = "encrypted_state";
const RECORD_KEY = "primary_vault";

export interface EncryptedVaultFile {
  version: "1.0";
  crypto: {
    cipher: "AES-GCM";
    key_length: 256;
    kdf: "PBKDF2";
    kdf_params: {
      iterations: number;
      hash: "SHA-256";
      salt: string;
    };
    iv: string;
  };
  ciphertext: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypts the entire local VaultState into Spec 002 §5.3 .vault.json format.
 */
export async function encryptVaultState(
  state: VaultState,
  passphrase: string,
): Promise<EncryptedVaultFile> {
  if (!passphrase || passphrase.length < 8) {
    throw new Error("Vault passphrase must be at least 8 characters.");
  }

  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt, PBKDF2_ITERATIONS);

  const plaintext = new TextEncoder().encode(JSON.stringify(state));
  const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    plaintext,
  );

  return {
    version: "1.0",
    crypto: {
      cipher: "AES-GCM",
      key_length: 256,
      kdf: "PBKDF2",
      kdf_params: {
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
        salt: bytesToBase64(salt),
      },
      iv: bytesToBase64(iv),
    },
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

/**
 * Decrypts a Spec 002 §5.3 .vault.json payload back into VaultState.
 */
export async function decryptVaultState(
  vaultFile: EncryptedVaultFile,
  passphrase: string,
): Promise<VaultState> {
  if (
    vaultFile.version !== "1.0" ||
    vaultFile.crypto.cipher !== "AES-GCM" ||
    vaultFile.crypto.kdf !== "PBKDF2"
  ) {
    throw new Error("Unsupported encrypted vault format.");
  }

  const salt = base64ToBytes(vaultFile.crypto.kdf_params.salt);
  const iv = base64ToBytes(vaultFile.crypto.iv);
  const ciphertext = base64ToBytes(vaultFile.ciphertext);

  const key = await deriveAesKey(
    passphrase,
    salt,
    vaultFile.crypto.kdf_params.iterations,
  );

  const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    ciphertext as BufferSource,
  );

  const jsonText = new TextDecoder().decode(decryptedBuffer);
  return JSON.parse(jsonText) as VaultState;
}

// --- IndexedDB Persistence (Browser Only) ---

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveEncryptedVaultToIDB(
  vaultFile: EncryptedVaultFile,
): Promise<void> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(vaultFile, RECORD_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadEncryptedVaultFromIDB(): Promise<EncryptedVaultFile | null> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
    req.onsuccess = () => resolve((req.result as EncryptedVaultFile) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function wipeVaultIDB(): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
