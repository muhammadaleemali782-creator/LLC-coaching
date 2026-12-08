export const isNativeAndroidApp = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return Boolean(
      (window as any).Capacitor?.isNativePlatform?.() ||
      window.location.protocol === 'file:' ||
      params.get('nativeApp') === '1' ||
      (typeof navigator !== 'undefined' && /LCCNativeApp/i.test(navigator.userAgent))
    );
  } catch {
    return false;
  }
};
