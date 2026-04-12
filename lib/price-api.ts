import { supabase, isSupabaseConfigured } from './supabase';

export interface PriceMover {
  cardId: string;
  cardName: string;
  imageSmall: string;
  currentPrice: number;
  previousPrice: number;
  changePct: number;
}

/**
 * Get biggest price movers from the last N days.
 * Compares latest price_history entry with N days ago.
 */
export async function getPriceMovers(
  days: number = 7,
  limit: number = 10
): Promise<PriceMover[]> {
  if (!isSupabaseConfigured()) return [];

  const today = new Date().toISOString().split('T')[0];
  const past = new Date();
  past.setDate(past.getDate() - days);
  const pastDate = past.toISOString().split('T')[0];

  // Get latest prices
  const { data: latest } = await supabase
    .from('price_history')
    .select('card_id, market_price')
    .eq('recorded_at', today);

  // Get past prices
  const { data: previous } = await supabase
    .from('price_history')
    .select('card_id, market_price')
    .eq('recorded_at', pastDate);

  if (!latest || !previous) return [];

  const prevMap = new Map(
    previous.map((r) => [r.card_id, r.market_price])
  );

  const movers: PriceMover[] = [];
  for (const row of latest) {
    const prev = prevMap.get(row.card_id);
    if (prev && prev > 0 && row.market_price) {
      const changePct = ((row.market_price - prev) / prev) * 100;
      if (Math.abs(changePct) >= 1) {
        movers.push({
          cardId: row.card_id,
          cardName: '',
          imageSmall: '',
          currentPrice: row.market_price,
          previousPrice: prev,
          changePct,
        });
      }
    }
  }

  // Enrich with card names from collection_items
  if (movers.length > 0) {
    const cardIds = movers.map((m) => m.cardId);
    const { data: cards } = await supabase
      .from('collection_items')
      .select('card_id, card_data')
      .in('card_id', cardIds);

    const cardMap = new Map(
      (cards ?? []).map((c) => [c.card_id, c.card_data as any])
    );

    for (const mover of movers) {
      const card = cardMap.get(mover.cardId);
      if (card) {
        mover.cardName = card.name ?? mover.cardId;
        mover.imageSmall = card.imageSmall ?? '';
      }
    }
  }

  // Sort by absolute change descending
  movers.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  return movers.slice(0, limit);
}
