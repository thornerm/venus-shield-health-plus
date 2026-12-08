import { useEffect } from 'react';
import { isNativeApp } from '@/lib/nativeApp';

// Marks the document as the native shell and follows the system colour scheme.
// Does nothing in a browser, so the website keeps its light theme.
export default function NativeRuntime() {
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    const root = document.documentElement;
    root.classList.add('native-app');

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => root.classList.toggle('dark', media.matches);
    apply();
    media.addEventListener('change', apply);

    return () => {
      media.removeEventListener('change', apply);
      root.classList.remove('native-app', 'dark');
    };
  }, []);

  return null;
}