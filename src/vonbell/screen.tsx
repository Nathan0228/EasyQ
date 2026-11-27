import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { AppIcon } from "@/components/app-icon";
import { AppText } from "@/components/app-text";
import { PortalScreen, TextLink } from "@/components/portal-ui";
import { AppButton, AppInput } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { saveNotifications, searchCoins, signalKey, VonBellError, watchlistLimit, type Coin, type Position, type Signal, type WatchedCoin } from "./api";
import { copy, explainCode } from "./copy";
import { useSignals } from "./use-signals";
import { useWatchlist } from "./use-watchlist";

type SearchResult = { query: string; coins?: Coin[]; error?: string };
const positions: Position[] = ["watching", "holding"];

export default function VonBellScreen() {
  const { language, colors } = useApp();
  const t = copy[language];
  const { coins, ready, update, storageError } = useWatchlist();
  const { checks, running, now, refresh } = useSignals(coins);
  const [input, setInput] = useState("");
  const [matches, setMatches] = useState<SearchResult>();
  const [attempt, setAttempt] = useState(0);
  const [removed, setRemoved] = useState<WatchedCoin>();
  const query = input.trim();
  const search = query.length >= 2 && matches?.query === query ? matches : undefined;
  const searching = query.length >= 2 && !search;

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchCoins(query, controller.signal).then(({ coins }) => {
        if (!controller.signal.aborted) setMatches({ query, coins });
      }).catch(error => {
        if (!controller.signal.aborted) setMatches({ query, error: error instanceof VonBellError ? error.message : "service_unavailable" });
      });
    }, 450);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, attempt]);

  function add(coin: Coin, position: Position) {
    update(previous => previous.length >= watchlistLimit || previous.some(item => item.id === coin.id)
      ? previous : [...previous, { ...coin, position }]);
  }

  function remove(coin: WatchedCoin) {
    update(previous => previous.filter(item => item.id !== coin.id));
    setRemoved(coin);
  }

  return (
    <PortalScreen>
      <View className="mb-5 self-start"><TextLink href="/tools" label={t.back} iconName="arrow" /></View>
      <View className="mb-7 gap-2 rounded-3xl border px-5 py-6 sm:px-7" style={{ backgroundColor: colors.surfaceSoft, borderColor: colors.border }}>
        <AppText accessibilityRole="header" className="text-[38px] font-bold leading-[46px] tracking-tight">VonBell</AppText>
        <AppText className="text-base leading-6" style={{ color: colors.secondary }}>{t.subtitle}</AppText>
      </View>

      <View className="mb-8 gap-3">
        <AppText accessibilityRole="header" className="text-xl font-semibold">{t.search}</AppText>
        <AppInput value={input} onChangeText={value => { setInput(value); if (value.trim() !== query) setMatches(undefined); }} accessibilityLabel={t.search}
          placeholder={t.placeholder} autoCapitalize="none" autoCorrect={false} maxLength={64} returnKeyType="search" />
        {searching && <View className="py-2"><ActivityIndicator accessibilityLabel={t.search} color={colors.accent} /></View>}
        {search?.error && <View className="flex-row flex-wrap items-center justify-between gap-2">
          <AppText accessibilityLiveRegion="polite" className="shrink text-sm leading-5" style={{ color: colors.danger }}>{explainCode(t, search.error, t.searchError)}</AppText>
          <AppButton compact label={t.retry} onPress={() => { setMatches(undefined); setAttempt(value => value + 1); }} />
        </View>}
        {search?.coins?.length === 0 && <AppText accessibilityLiveRegion="polite" className="text-sm" style={{ color: colors.secondary }}>{t.noMatches}</AppText>}
        {!!search?.coins?.length && <View className="overflow-hidden rounded-2xl border" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
          {search.coins.map((coin, index) => {
            const added = coins.some(item => item.id === coin.id);
            return <View key={coin.id} className="gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
              style={{ borderColor: colors.border, borderTopWidth: index ? 1 : 0 }}>
              <View className="min-w-0 flex-1"><CoinIdentity coin={coin} /></View>
              {added ? <AppText className="text-sm" style={{ color: colors.accent }}>{t.added}</AppText>
                : <View className="flex-row flex-wrap gap-2">
                  <AppButton compact label={t.addWatching} disabled={!ready || coins.length >= watchlistLimit} onPress={() => add(coin, "watching")} />
                  <AppButton compact variant="secondary" label={t.addHolding} disabled={!ready || coins.length >= watchlistLimit} onPress={() => add(coin, "holding")} />
                </View>}
            </View>;
          })}
        </View>}
        {coins.length >= watchlistLimit && <AppText className="text-sm" style={{ color: colors.secondary }}>{t.full}</AppText>}
      </View>

      <View className="gap-4">
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <AppText accessibilityRole="header" className="text-2xl font-semibold">{t.watchlist}</AppText>
          {!!coins.length && <AppButton compact label={running ? t.checking : t.refresh} iconName="refresh" disabled={running} onPress={refresh} />}
        </View>
        <AppText className="text-sm leading-5" style={{ color: colors.secondary }}>{t.explain}</AppText>
        {storageError && <AppText accessibilityLiveRegion="polite" className="text-sm leading-5" style={{ color: colors.danger }}>{t.storage}</AppText>}
        {removed && <View className="flex-row flex-wrap items-center justify-between gap-2">
          <AppText accessibilityLiveRegion="polite" className="shrink text-sm" style={{ color: colors.secondary }}>{t.removed} · {removed.symbol.toUpperCase()}</AppText>
          <AppButton compact label={t.undo} disabled={coins.length >= watchlistLimit} onPress={() => { add(removed, removed.position); setRemoved(undefined); }} />
        </View>}
        {!ready && <ActivityIndicator accessibilityLabel={t.watchlist} color={colors.accent} />}
        {ready && positions.map(position => {
          const group = coins.filter(coin => coin.position === position);
          return <View key={position} className="gap-2.5 rounded-2xl border p-3 sm:p-4" style={{ backgroundColor: colors.surfaceSoft, borderColor: colors.border }}>
            <AppText accessibilityRole="header" className="px-1 text-[15px] font-semibold">{t[position]} · {group.length}</AppText>
            {!group.length && <AppText className="px-1 pb-1 text-sm leading-5" style={{ color: colors.secondary }}>{position === "watching" ? t.noWatching : t.noHolding}</AppText>}
            {group.map(coin => {
              const check = checks[signalKey(coin)];
              return <SignalCard key={coin.id} coin={coin} result={check?.result} error={check?.error} now={now}
                onRemove={() => remove(coin)} onChange={() => update(previous => previous.map(item => item.id === coin.id
                  ? { ...item, position: position === "watching" ? "holding" : "watching" } : item))} />;
            })}
          </View>;
        })}
        <View className="flex-row flex-wrap items-center gap-x-2">
          <TextLink href="https://www.coingecko.com/en/api" label="Powered by CoinGecko" />
          <AppText className="text-xs" style={{ color: colors.secondary }}>· {t.source}</AppText>
        </View>
      </View>
      <BackgroundAlerts coins={coins} ready={ready} />
    </PortalScreen>
  );
}

function CoinIdentity({ coin }: { coin: Coin }) {
  const { colors } = useApp();
  return <View className="gap-0.5">
    <AppText numberOfLines={1} className="text-base font-semibold">{coin.name}</AppText>
    <AppText numberOfLines={1} className="text-xs" style={{ color: colors.secondary }}>{coin.symbol.toUpperCase()} · {coin.id}</AppText>
  </View>;
}

function SignalCard({ coin, result, error, now, onChange, onRemove }: {
  coin: WatchedCoin;
  result?: Signal;
  error?: string;
  now: number;
  onChange: () => void;
  onRemove: () => void;
}) {
  const { colors, language } = useApp();
  const t = copy[language];
  const data = result?.indicators;
  const fresh = data && now - data.asOf <= 2 * 60 * 60_000;
  const signal = data && !fresh ? "unavailable" : result?.signal;
  const status = signal ? t[signal] : error ? t.unavailable : t.checking;
  const detail = data && !fresh ? t.insufficient_data
    : explainCode(t, result?.reason ?? error, error ? t.service_unavailable : "");
  const color = signal === "buy" ? colors.accent : signal === "sell" ? colors.danger : colors.secondary;
  const locale = language === "zh" ? "zh-HK" : "en";
  return <View className="gap-3 rounded-xl border p-3 sm:p-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
    <View className="flex-row items-center gap-2">
      <View className="min-w-0 flex-1"><CoinIdentity coin={coin} /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t.remove} ${coin.name}`} onPress={onRemove}
        className="ui-pressable h-11 w-11 items-center justify-center rounded-xl">
        <AppIcon name="close" size={17} color={colors.secondary} />
      </Pressable>
    </View>
    {fresh && <View className="flex-row flex-wrap items-baseline gap-x-3 gap-y-1">
      <AppText className="text-xl font-bold">${new Intl.NumberFormat(locale, { maximumSignificantDigits: 7 }).format(data.price)}</AppText>
      <AppText className="text-sm" style={{ color: data.change24h >= 0 ? colors.accent : colors.danger }}>
        24h {new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 2 }).format(data.change24h / 100)}
      </AppText>
    </View>}
    <View accessibilityLiveRegion="polite" className="gap-1">
      <AppText className="text-[15px] font-semibold" style={{ color }}>{status}</AppText>
      {!!detail && <AppText className="text-sm leading-5" style={{ color: colors.secondary }}>{detail}</AppText>}
      {fresh && <AppText className="text-xs" style={{ color: colors.secondary }}>{t.dataTime} · {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(data.asOf)}</AppText>}
    </View>
    <View className="self-start"><AppButton compact variant="secondary" label={coin.position === "watching" ? t.markHeld : t.markUnheld} onPress={onChange} /></View>
  </View>;
}

function BackgroundAlerts({ coins, ready }: { coins: WatchedCoin[]; ready: boolean }) {
  const { colors, language } = useApp();
  const t = copy[language];
  const [expanded, setExpanded] = useState(false);
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string>();
  const [error, setError] = useState<string>();
  const snapshot = (list: WatchedCoin[]) => list.map(signalKey).sort().join("|");

  async function save(list: WatchedCoin[]) {
    setSaving(true);
    setError(undefined);
    try {
      await saveNotifications(list, code.trim());
      setSaved(snapshot(list));
      setCode("");
    } catch (error) {
      setError(error instanceof VonBellError ? error.message : "sync_error");
    } finally {
      setSaving(false);
    }
  }

  return <View className="mt-8 gap-3 rounded-2xl border p-4" style={{ borderColor: colors.border }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
      className="ui-pressable min-h-11 flex-row items-center justify-between gap-2">
      <AppText className="shrink text-base font-semibold">{t.alerts}</AppText>
      <AppIcon name={expanded ? "close" : "plus"} size={18} color={colors.accent} />
    </Pressable>
    {expanded && <View className="gap-3">
      <AppText className="text-sm leading-5" style={{ color: colors.secondary }}>{t.alertsHint}</AppText>
      <AppInput placeholder={t.code} accessibilityLabel={t.code} secureTextEntry value={code} onChangeText={setCode}
        autoCapitalize="none" autoCorrect={false} maxLength={256} editable={!saving} />
      <View className="flex-row flex-wrap gap-2">
        <AppButton compact label={saving ? t.syncing : t.sync} disabled={saving || !code.trim() || !coins.length} onPress={() => void save(coins)} />
        <AppButton compact variant="secondary" label={t.stop} disabled={!ready || saving || !code.trim()} onPress={() => void save([])} />
      </View>
      {error ? <AppText accessibilityLiveRegion="polite" className="text-sm" style={{ color: colors.danger }}>{explainCode(t, error, t.sync_error)}</AppText>
        : saved !== undefined && <AppText accessibilityLiveRegion="polite" className="text-sm" style={{ color: colors.secondary }}>
          {!saved ? t.stopped : saved === snapshot(coins) ? `${t.synced} · ${coins.length}` : t.syncAgain}
        </AppText>}
    </View>}
  </View>;
}
