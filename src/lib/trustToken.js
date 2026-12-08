// Trust-page share tokens are the only credential on the public /trust/<token> page,
// so they come from the cryptographic generator and must stay long enough to resist guessing.
export const MIN_TRUST_TOKEN_LENGTH = 16;

export function newTrustToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `ts_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}