import { Platform } from "react-native";
import { siteOrigin } from "@/lib/page-metadata.mjs";

export type Coin = { id: string; symbol: string; name: string };
export type Position = "watching" | "holding";
export type WatchedCoin = Coin & { position: Position };
export type Signal = {
  id: string;
  position: Position;
  signal: "buy" | "sell" | "watch" | "unavailable";
  reason: string;
  indicators: { asOf: number; price: number; change24h: number; change6h: number; volumeRatio: number | null } | null;
};

export const watchlistLimit = 10;
export const signalKey = (coin: WatchedCoin) => `${coin.id}:${coin.position}`;

const override = process.env.EXPO_PUBLIC_VONBELL_API_URL?.trim().replace(/\/$/, "");
const apiRoot = `${override || (Platform.OS === "web" && !__DEV__ ? "" : siteOrigin)}/api/vonbell`;

export class VonBellError extends Error {}

async function request<T>(path: string, options: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiRoot}${path}`, options);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new VonBellError("service_unavailable");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new VonBellError(typeof result?.error === "string" ? result.error : "service_unavailable");
  }
  return result as T;
}

export function searchCoins(query: string, signal: AbortSignal) {
  return request<{ coins: Coin[] }>(`/search?q=${encodeURIComponent(query)}`, { signal });
}

export function checkCoin(coin: WatchedCoin, signal: AbortSignal) {
  return request<Signal>(`/signal?id=${encodeURIComponent(coin.id)}&position=${coin.position}`, { signal });
}

export function saveNotifications(coins: WatchedCoin[], code: string) {
  return request<{ count: number }>("/notifications", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${code}` },
    body: JSON.stringify({ coins: coins.map(({ id, position }) => ({ id, position })) }),
  });
}
