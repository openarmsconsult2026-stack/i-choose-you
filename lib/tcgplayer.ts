import { PriceData } from '@/types/card';

const SEARCH_BASE = 'https://mp-search-api.tcgplayer.com/v1/search/request';

function searchUrl(query: string): string {
  return `${SEARCH_BASE}?q=${encodeURIComponent(query)}&isList=false&mpfev=2952`;
}

interface TCGPlayerResult {
  productName: string;
  setName: string;
  customAttributes: { number?: string };
  marketPrice: number | null;
  lowestPrice: number | null;
}

/**
 * Fetch prices from TCGPlayer's search API for cards missing prices.
 * Discovers TCGPlayer's set name format, then fetches prices per card with set filter.
 */
export async function fetchTCGPlayerPrices(
  cards: { name: string; setName: string; number: string }[],
): Promise<Map<string, PriceData>> {
  const priceMap = new Map<string, PriceData>();
  if (cards.length === 0) return priceMap;

  // Group by set
  const bySet = new Map<string, typeof cards>();
  for (const card of cards) {
    const existing = bySet.get(card.setName) ?? [];
    existing.push(card);
    bySet.set(card.setName, existing);
  }

  for (const [setName, setCards] of bySet) {
    try {
      // Probe: search first card name to discover TCGPlayer's set name (e.g. "ME03: Perfect Order")
      const probeRes = await fetch(
        searchUrl(setCards[0].name),
        {
          method: 'POST',
          headers: { 'accept': 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify({
            algorithm: 'sales_exp_fields_boosting',
            from: 0,
            size: 10,
            filters: { term: { productLineName: ['pokemon'] }, range: {}, match: {} },
          }),
        },
      );
      if (!probeRes.ok) continue;

      const probeData = await probeRes.json();
      const probeResults: TCGPlayerResult[] = probeData.results?.[0]?.results ?? [];
      const tcgSetName = probeResults.find(
        r => r.setName?.toLowerCase().includes(setName.toLowerCase()),
      )?.setName;
      if (!tcgSetName) continue;

      // Fetch prices per card name with set filter (bulk empty-query can fail for newer sets)
      const uniqueNames = [...new Set(setCards.map(c => c.name))];
      const allResults: TCGPlayerResult[] = [];

      await Promise.all(
        uniqueNames.map(async (cardName) => {
          try {
            const url = searchUrl(cardName);
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'accept': 'application/json', 'content-type': 'application/json' },
              body: JSON.stringify({
                algorithm: 'sales_exp_fields_boosting',
                from: 0,
                size: 10,
                filters: { term: { productLineName: ['pokemon'], setName: [tcgSetName] }, range: {}, match: {} },
              }),
            });
            if (!res.ok) return;
            const data = await res.json();
            const results: TCGPlayerResult[] = data.results?.[0]?.results ?? [];
            allResults.push(...results);
          } catch {
            // skip failed individual lookups
          }
        }),
      );

      for (const r of allResults) {
        const tcgNum = r.customAttributes?.number ?? '';
        const numMatch = tcgNum.match(/^(\d+)/);
        if (!numMatch) continue;
        const resultNum = numMatch[1].replace(/^0+/, '');

        for (const card of setCards) {
          const cardNum = card.number.replace(/^0+/, '');
          if (resultNum === cardNum && r.marketPrice != null) {
            const key = `${card.setName}|${card.number}`;
            if (!priceMap.has(key)) {
              priceMap.set(key, {
                market: r.marketPrice,
                low: r.lowestPrice,
                mid: null,
                high: null,
                directLow: null,
              });
            }
          }
        }
      }
    } catch {
      // silently skip failed sets
    }
  }

  return priceMap;
}
