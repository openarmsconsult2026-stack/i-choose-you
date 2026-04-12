import { useState, useEffect } from 'react';

export interface PricePoint {
  date: string;
  market: number | null;
  low: number | null;
  mid: number | null;
  high: number | null;
}

/**
 * Fetch price history for a card from Supabase.
 * Returns empty array if Supabase is not configured or no data exists.
 */
export function usePriceHistory(cardId: string, days: number = 30) {
  const [data, setData] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        // Import supabase lazily to avoid circular deps
        const { supabase, isSupabaseConfigured } = await import('@/lib/supabase');
        if (!isSupabaseConfigured()) {
          setData([]);
          setLoading(false);
          return;
        }

        const since = new Date();
        since.setDate(since.getDate() - days);

        const { data: rows } = await supabase
          .from('price_history')
          .select('recorded_at, market_price, low_price, mid_price, high_price')
          .eq('card_id', cardId)
          .gte('recorded_at', since.toISOString().split('T')[0])
          .order('recorded_at', { ascending: true });

        setData(
          (rows ?? []).map((r) => ({
            date: r.recorded_at,
            market: r.market_price,
            low: r.low_price,
            mid: r.mid_price,
            high: r.high_price,
          }))
        );
      } catch {
        setData([]);
      } finally {
        setLoading(false);
      }
    }
    if (cardId) load();
  }, [cardId, days]);

  return { data, loading };
}
