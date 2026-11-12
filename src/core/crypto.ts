import crypto from 'node:crypto';

const OPENSSL_SALT_HEADER = Buffer.from('Salted__', 'utf8');
const PBKDF2_ITERATIONS = 10000;
const KEY_LEN = 32;
const IV_LEN = 16;

/**
 * Encrypts plaintext using OpenSSL-compatible AES-256-CBC + PBKDF2 (HMAC-SHA256).
 * Output is base64-encoded: "Salted__" (8 bytes) + salt (8 bytes) + ciphertext.
 */
export function encryptOpenSSL(plaintext: string, passphrase: string): string {
  if (!passphrase) {
    throw new Error('Passphrase cannot be empty for encryption.');
  }

  const salt = crypto.randomBytes(8);
  const derived = crypto.pbkdf2Sync(
    Buffer.from(passphrase, 'utf8'),
    salt,
    PBKDF2_ITERATIONS,
    KEY_LEN + IV_LEN,
    'sha256'
  );

  const key = derived.subarray(0, KEY_LEN);
  const iv = derived.subarray(KEY_LEN, KEY_LEN + IV_LEN);

  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);

  return Buffer.concat([OPENSSL_SALT_HEADER, salt, encrypted]).toString('base64');
}

/**
 * Decrypts OpenSSL-compatible base64 ciphertext with PBKDF2 (HMAC-SHA256).
 */
export function decryptOpenSSL(
  ciphertextB64: string,
  passphrase: string
): { ok: true; plaintext: string } | { ok: false; error: string } {
  try {
    const raw = Buffer.from(ciphertextB64.trim(), 'base64');
    if (raw.length < 16 || !raw.subarray(0, 8).equals(OPENSSL_SALT_HEADER)) {
      return { ok: false, error: 'Invalid OpenSSL payload header.' };
    }

    const salt = raw.subarray(8, 16);
    const encrypted = raw.subarray(16);

    const derived = crypto.pbkdf2Sync(
      Buffer.from(passphrase, 'utf8'),
      salt,
      PBKDF2_ITERATIONS,
      KEY_LEN + IV_LEN,
      'sha256'
    );

    const key = derived.subarray(0, KEY_LEN);
    const iv = derived.subarray(KEY_LEN, KEY_LEN + IV_LEN);

    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    return { ok: true, plaintext: decrypted };
  } catch {
    return { ok: false, error: 'Authentication failed. Invalid passcode.' };
  }
}
