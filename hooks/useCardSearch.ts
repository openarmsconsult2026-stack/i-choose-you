import { useState, useCallback, useRef } from 'react';
import { PokemonCard } from '@/types/card';
import { searchCards, searchByRarity } from '@/lib/api';
import { cacheCard } from '@/lib/price-cache';

const PAGE_SIZE = 40;

export function useCardSearch() {
  const [results, setResults] = useState<PokemonCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [activeRarity, setActiveRarity] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pageRef = useRef(1);
  const queryRef = useRef('');

  const search = useCallback((query: string) => {
    setActiveRarity(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim().length < 2) {
      setResults([]);
      setTotalCount(0);
      setError(null);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      pageRef.current = 1;
      queryRef.current = query.trim();
      setLoading(true);
      setError(null);

      try {
        const { cards, totalCount } = await searchCards(queryRef.current, 1, PAGE_SIZE);
        setResults(cards);
        setTotalCount(totalCount);
        for (const card of cards) cacheCard(card);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError('Failed to search. Check your connection.');
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);
  }, []);

  const browseRarity = useCallback(async (rarity: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setActiveRarity(rarity);
    pageRef.current = 1;
    queryRef.current = '';
    setLoading(true);
    setError(null);

    try {
      const { cards, totalCount } = await searchByRarity(rarity, 1, PAGE_SIZE);
      setResults(cards);
      setTotalCount(totalCount);
      for (const card of cards) cacheCard(card);
    } catch (err) {
      setError('Failed to load cards. Check your connection.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMore || loading) return;
    if (results.length >= totalCount) return;

    const nextPage = pageRef.current + 1;
    setLoadingMore(true);

    try {
      const { cards } = activeRarity
        ? await searchByRarity(activeRarity, nextPage, PAGE_SIZE)
        : await searchCards(queryRef.current, nextPage, PAGE_SIZE);

      pageRef.current = nextPage;
      setResults(prev => [...prev, ...cards]);
      for (const card of cards) cacheCard(card);
    } catch {
      // silently fail on load-more
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, loading, results.length, totalCount, activeRarity]);

  const clear = useCallback(() => {
    setResults([]);
    setTotalCount(0);
    setError(null);
    setActiveRarity(null);
    pageRef.current = 1;
    queryRef.current = '';
  }, []);

  return { results, loading, loadingMore, error, totalCount, activeRarity, search, browseRarity, loadMore, clear };
}
