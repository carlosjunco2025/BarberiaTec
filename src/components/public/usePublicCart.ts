"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getPublicCartSnapshot,
  getServerCartSnapshot,
  subscribeToPublicCart,
} from "@/lib/public-cart";

export function usePublicCart(slug: string) {
  const subscribe = useCallback((onChange: () => void) => subscribeToPublicCart(slug, onChange), [slug]);
  const getSnapshot = useCallback(() => getPublicCartSnapshot(slug), [slug]);
  return useSyncExternalStore(subscribe, getSnapshot, getServerCartSnapshot);
}
