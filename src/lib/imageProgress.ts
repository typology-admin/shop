/** Parse `copy:itemId` keys from the lazy load/render bands. */
export function itemIdsFromNearKeys(keys: Iterable<string>): Set<string> {
  const ids = new Set<string>();
  for (const key of keys) {
    const colon = key.indexOf(':');
    const id = colon >= 0 ? key.slice(colon + 1) : key;
    if (id) ids.add(id);
  }
  return ids;
}

/** True once every id has reported loaded or failed (`id in settled`). */
export function initialBandSettled(
  ids: ReadonlySet<string>,
  settled: Record<string, boolean>,
): boolean {
  if (ids.size === 0) return false;
  for (const id of ids) {
    if (!(id in settled)) return false;
  }
  return true;
}

/** Empty band (mid-jump): don't keep "Loading images…" up forever. */
export const INITIAL_LOAD_EMPTY_MS = 800;
/** Wait for the landing jump to settle before freezing the visible set. */
export const INITIAL_LOAD_SNAPSHOT_MS = 180;
/** Brief pause after the last visible image settles so paint can catch up. */
export const INITIAL_LOAD_SETTLE_MS = 200;
/** Hung request fallback — hide even if a decode never finishes. */
export const INITIAL_LOAD_STALL_MS = 8000;
