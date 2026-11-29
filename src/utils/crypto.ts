/**
 * MCybTech CAL — Local Secret Encryption Utilities
 *
 * Provides AES-GCM 256-bit encryption for sensitive loot entries (credentials):
 * - Key derivation via PBKDF2 (100,000 iterations, SHA-256)
 * - Random 96-bit IV generation per encryption operation
 * - Local storage serialization in binary base64 format
 */

// Derive an AES-GCM key using PBKDF2 with SHA-256
async function deriveKey(masterSecret: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(masterSecret),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// Convert bytes to base64
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

// Convert base64 to bytes
function base64ToBytes(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Legacy v1 static salt — kept ONLY for decrypting old enc:v1: ciphertexts
const LEGACY_STATIC_SALT = new Uint8Array([77, 67, 121, 98, 84, 101, 99, 104, 86, 97, 117, 108, 116, 50, 48, 50]);

/**
 * Encrypts a sensitive string using AES-GCM 256-bit.
 * v2 format: enc:v2:<salt_base64>:<iv_base64>:<ciphertext_base64>
 *
 * Each encryption generates a unique random salt (16 bytes) and IV (12 bytes),
 * ensuring every ciphertext derives a different key — even for the same user.
 */
export async function encryptSecret(plainText: string, userKeySeed: string): Promise<string> {
  if (!plainText || plainText.startsWith('enc:v1:') || plainText.startsWith('enc:v2:')) {
    return plainText; // Already encrypted or empty
  }

  try {
    if (!window.crypto || !window.crypto.subtle) {
      return plainText;
    }

    // SECURITY: Random salt per encryption — unique derived key every time
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(userKeySeed, salt);
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for AES-GCM
    const enc = new TextEncoder();
    const encoded = enc.encode(plainText);

    const ciphertextBuffer = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv as unknown as BufferSource,
      },
      key,
      encoded as unknown as BufferSource
    );

    const ciphertextBytes = new Uint8Array(ciphertextBuffer);
    const saltBase64 = bytesToBase64(salt);
    const ivBase64 = bytesToBase64(iv);
    const cipherBase64 = bytesToBase64(ciphertextBytes);

    return `enc:v2:${saltBase64}:${ivBase64}:${cipherBase64}`;
  } catch {
    return plainText;
  }
}

/**
 * Decrypts an AES-GCM encrypted string.
 * Supports both v1 (legacy static salt) and v2 (per-encryption random salt).
 */
export async function decryptSecret(cipherText: string, userKeySeed: string): Promise<string> {
  if (!cipherText) return cipherText;

  try {
    if (!window.crypto || !window.crypto.subtle) {
      return cipherText;
    }

    // ── v2 format: enc:v2:<salt>:<iv>:<cipher> ──
    if (cipherText.startsWith('enc:v2:')) {
      const parts = cipherText.split(':');
      if (parts.length !== 5) return cipherText;

      const salt = base64ToBytes(parts[2]);
      const iv = base64ToBytes(parts[3]);
      const ciphertext = base64ToBytes(parts[4]);

      const key = await deriveKey(userKeySeed, salt);
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        key,
        ciphertext as unknown as BufferSource
      );

      return new TextDecoder().decode(decryptedBuffer);
    }

    // ── v1 legacy format: enc:v1:<iv>:<cipher> (static salt) ──
    if (cipherText.startsWith('enc:v1:')) {
      const parts = cipherText.split(':');
      if (parts.length !== 4) return cipherText;

      const iv = base64ToBytes(parts[2]);
      const ciphertext = base64ToBytes(parts[3]);

      const key = await deriveKey(userKeySeed, LEGACY_STATIC_SALT);
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        key,
        ciphertext as unknown as BufferSource
      );

      return new TextDecoder().decode(decryptedBuffer);
    }

    // Not encrypted (plain text)
    return cipherText;
  } catch {
    return cipherText;
  }
}
