import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { checkCoin, signalKey, VonBellError, type Signal, type WatchedCoin } from "./api";

type Check = { result?: Signal; error?: string; checkedAt: number };
const interval = 15 * 60_000;

export function useSignals(coins: WatchedCoin[]) {
  const [checks, setChecks] = useState<Record<string, Check>>({});
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState(Date.now);
  const latest = useRef<Record<string, Check>>({});
  const refresh = useRef<(() => void) | null>(null);

  useFocusEffect(useCallback(() => {
    let controller: AbortController | undefined;
    const activeKeys = new Set(coins.map(signalKey));
    latest.current = Object.fromEntries(Object.entries(latest.current).filter(([key]) => activeKeys.has(key)));

    async function scan(force = false) {
      if (controller || (AppState.currentState && AppState.currentState !== "active")) return;
      const startedAt = Date.now();
      setNow(startedAt);
      const due = coins.filter(coin => force || startedAt - (latest.current[signalKey(coin)]?.checkedAt ?? 0) >= interval);
      if (!due.length) {
        setChecks(latest.current);
        setRunning(false);
        return;
      }

      controller = new AbortController();
      const { signal } = controller;
      setChecks(latest.current);
      setRunning(true);
      let next = 0;
      async function checkNext() {
        while (!signal.aborted && next < due.length) {
          const coin = due[next++];
          const key = signalKey(coin);
          let check: Check;
          try {
            const result = await checkCoin(coin, signal);
            check = { result, checkedAt: Date.now() };
          } catch (error) {
            check = { error: error instanceof VonBellError ? error.message : "service_unavailable", checkedAt: Date.now() };
          }
          if (signal.aborted) return;
          latest.current = { ...latest.current, [key]: check };
          setChecks(latest.current);
          setNow(check.checkedAt);
        }
      }
      await Promise.all(Array.from({ length: Math.min(due.length, 3) }, checkNext));
      if (signal.aborted) return;
      controller = undefined;
      setRunning(false);
    }

    const timer = setInterval(() => void scan(), interval);
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") {
        void scan();
      } else {
        controller?.abort();
        controller = undefined;
        setRunning(false);
      }
    });
    refresh.current = () => void scan(true);
    void scan();
    return () => {
      refresh.current = null;
      clearInterval(timer);
      subscription.remove();
      controller?.abort();
    };
  }, [coins]));

  return { checks, running, now, refresh: () => refresh.current?.() };
}
