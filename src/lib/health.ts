/** Tiny status channel: lets low-level storage code tell the UI that saving failed. */
let storageFailed = false;
const subs = new Set<() => void>();

export function reportStorage(ok: boolean) {
  if (storageFailed === !ok) return;
  storageFailed = !ok;
  subs.forEach((f) => f());
}
export const storageHasFailed = () => storageFailed;
export function subscribeHealth(f: () => void) {
  subs.add(f);
  return () => void subs.delete(f);
}
