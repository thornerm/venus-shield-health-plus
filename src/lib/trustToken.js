// Trust-page share tokens are the only credential on the public /trust/<token> page, so they
// always come from the cryptographic generator and must match this format to be accepted.
export const TRUST_TOKEN_PATTERN = /^ts_[0-9a-f]{32}$/;

export function newTrustToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `ts_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function isTrustToken(value) {
  return typeof value === 'string' && TRUST_TOKEN_PATTERN.test(value.trim().toLowerCase());
}