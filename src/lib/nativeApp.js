// True only inside the native store app (iOS/Android WebView). Links drop the
// launch flag, so it is read once at load and combined with the bridge object,
// which is checked on every call.
const launchFlag = (() => {
  try {
    return new URLSearchParams(window.location.search).get('base44_native') === '1';
  } catch (_e) {
    return false;
  }
})();

export function isNativeApp() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.base44App) || launchFlag;
}