import { useCallback, useEffect, useRef, useState } from "react";
import { getStored, setStored, STORAGE_KEYS } from "@/lib/storage";
import { watchlistLimit, type WatchedCoin } from "./api";

let writeQueue = Promise.resolve();

function parseWatchlist(raw: string | null): WatchedCoin[] {
  if (raw === null) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error("Invalid watchlist");
  const coins = new Map<string, WatchedCoin>();
  for (const coin of value) {
    if (coin && typeof coin.id === "string" && /^[a-z0-9][a-z0-9_-]{0,119}$/.test(coin.id)
      && typeof coin.name === "string" && typeof coin.symbol === "string"
      && (coin.position === "watching" || coin.position === "holding")) {
      coins.set(coin.id, { id: coin.id, name: coin.name, symbol: coin.symbol, position: coin.position });
    }
  }
  return Array.from(coins.values()).slice(0, watchlistLimit);
}

export function useWatchlist() {
  const [coins, setCoins] = useState<WatchedCoin[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const current = useRef<WatchedCoin[]>([]);

  useEffect(() => {
    let mounted = true;
    void writeQueue.then(() => getStored(STORAGE_KEYS.vonbell)).then(raw => {
      if (!mounted) return;
      const restored = parseWatchlist(raw);
      current.current = restored;
      setCoins(restored);
    }).catch(() => {
      if (mounted) setStorageError(true);
    }).finally(() => {
      if (mounted) setReady(true);
    });
    return () => { mounted = false; };
  }, []);

  const update = useCallback((change: (previous: WatchedCoin[]) => WatchedCoin[]) => {
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    setCoins(next);
    writeQueue = writeQueue.then(async () => {
      try {
        await setStored(STORAGE_KEYS.vonbell, JSON.stringify(next));
        if (current.current === next) setStorageError(false);
      } catch {
        if (current.current === next) setStorageError(true);
      }
    });
  }, []);

  return { coins, ready, update, storageError };
}
