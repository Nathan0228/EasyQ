import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { apiConfigured, blogAPI, cachedTools } from "@/lib/blog-api";
import type { ToolDirectory } from "@/types/tool";

const localDirectory: ToolDirectory = { tools: [], hiddenInternalTools: [] };

export function useToolDirectory() {
  const [directory, setDirectory] = useState(() => apiConfigured ? cachedTools() : localDirectory);
  const [error, setError] = useState(false);
  const currentRequest = useRef(0);

  const load = useCallback(async (refresh = false) => {
    if (!apiConfigured) return;
    const id = ++currentRequest.current;
    // Admin mutations clear the cache. Read it again when returning to the directory.
    if (!refresh) setDirectory(cachedTools());
    setError(false);
    try {
      const result = await blogAPI.tools(refresh);
      if (id === currentRequest.current) setDirectory(result);
    } catch {
      if (id === currentRequest.current) setError(true);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { currentRequest.current++; };
  }, [load]));

  return { directory, error, retry: () => void load(true) };
}
