import { PokemonCard, PriceData, TRACKED_RARITIES } from '@/types/card';
import { fetchTCGPlayerPrices } from '@/lib/tcgplayer';

const BASE_URL = 'https://api.pokemontcg.io/v2';

interface ApiCard {
  id: string;
  name: string;
  supertype: string;
  hp?: string;
  types?: string[];
  set: {
    id: string;
    name: string;
  };
  number: string;
  rarity?: string;
  images: {
    small: string;
    large: string;
  };
  tcgplayer?: {
    url?: string;
    prices?: Record<string, {
      low?: number | null;
      mid?: number | null;
      high?: number | null;
      market?: number | null;
      directLow?: number | null;
    }>;
  };
}

interface ApiResponse {
  data: ApiCard[];
  totalCount: number;
  page: number;
  pageSize: number;
}

function extractPrices(tcgplayer?: ApiCard['tcgplayer']): PriceData | null {
  if (!tcgplayer?.prices) return null;

  // TCGPlayer prices come in sub-types like "holofoil", "reverseHolofoil", "normal"
  // Pick the first available price set
  const priceKeys = Object.keys(tcgplayer.prices);
  if (priceKeys.length === 0) return null;

  // Prefer holofoil > reverseHolofoil > normal > first available
  const preferred = ['holofoil', 'reverseHolofoil', 'normal'];
  const key = preferred.find(k => priceKeys.includes(k)) ?? priceKeys[0];
  const p = tcgplayer.prices[key];

  return {
    low: p.low ?? null,
    mid: p.mid ?? null,
    high: p.high ?? null,
    market: p.market ?? null,
    directLow: p.directLow ?? null,
  };
}

function mapCard(card: ApiCard): PokemonCard {
  return {
    id: card.id,
    name: card.name,
    setId: card.set.id,
    setName: card.set.name,
    number: card.number,
    rarity: card.rarity ?? null,
    supertype: card.supertype,
    hp: card.hp ?? null,
    types: card.types ?? [],
    imageSmall: card.images.small,
    imageLarge: card.images.large,
    tcgplayerUrl: card.tcgplayer?.url ?? null,
    prices: extractPrices(card.tcgplayer),
  };
}

/**
 * Backfill prices from TCGPlayer for cards missing prices from the Pokemon TCG API.
 */
async function backfillPrices(cards: PokemonCard[]): Promise<PokemonCard[]> {
  const missing = cards.filter(c => !c.prices?.market);
  if (missing.length === 0) return cards;

  const priceMap = await fetchTCGPlayerPrices(
    missing.map(c => ({ name: c.name, setName: c.setName, number: c.number })),
  );

  if (priceMap.size === 0) return cards;

  return cards.map(c => {
    if (c.prices?.market) return c;
    const key = `${c.setName}|${c.number}`;
    const tcgPrice = priceMap.get(key);
    return tcgPrice ? { ...c, prices: tcgPrice } : c;
  });
}

// Build rarity filter query string
function rarityQuery(): string {
  return TRACKED_RARITIES.map(r => `rarity:"${r}"`).join(' OR ');
}

/**
 * Search cards by name, filtered to high-end rarities only.
 */
export async function searchCards(
  query: string,
  page = 1,
  pageSize = 20,
): Promise<{ cards: PokemonCard[]; totalCount: number }> {
  const q = `name:"${query}*" (${rarityQuery()})`;
  const url = `${BASE_URL}/cards?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}&orderBy=-set.releaseDate`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Pokemon TCG API error: ${res.status}`);
  }

  const data: ApiResponse = await res.json();
  const cards = await backfillPrices(data.data.map(mapCard));
  return { cards, totalCount: data.totalCount };
}

/**
 * Get a single card by ID with full details.
 */
export async function getCard(id: string): Promise<PokemonCard> {
  const url = `${BASE_URL}/cards/${encodeURIComponent(id)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Pokemon TCG API error: ${res.status}`);
  }

  const data: { data: ApiCard } = await res.json();
  return mapCard(data.data);
}

/**
 * Browse high-end cards from a specific set.
 */
export async function getSetCards(
  setId: string,
  page = 1,
  pageSize = 50,
): Promise<{ cards: PokemonCard[]; totalCount: number }> {
  const q = `set.id:${setId} (${rarityQuery()})`;
  const url = `${BASE_URL}/cards?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}&orderBy=number`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Pokemon TCG API error: ${res.status}`);
  }

  const data: ApiResponse = await res.json();
  const cards = await backfillPrices(data.data.map(mapCard));
  return { cards, totalCount: data.totalCount };
}

/**
 * Get trending high-value cards (sorted by most recent sets).
 */
export async function getTrendingCards(
  pageSize = 20,
): Promise<PokemonCard[]> {
  const q = rarityQuery();
  const url = `${BASE_URL}/cards?q=${encodeURIComponent(q)}&pageSize=${pageSize}&orderBy=-set.releaseDate`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Pokemon TCG API error: ${res.status}`);
  }

  const data: ApiResponse = await res.json();
  return backfillPrices(data.data.map(mapCard));
}

/**
 * Search cards filtered to a specific rarity.
 */
export async function searchByRarity(
  rarity: string,
  page = 1,
  pageSize = 20,
): Promise<{ cards: PokemonCard[]; totalCount: number }> {
  const q = `rarity:"${rarity}"`;
  const url = `${BASE_URL}/cards?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}&orderBy=-set.releaseDate`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Pokemon TCG API error: ${res.status}`);
  }

  const data: ApiResponse = await res.json();
  const cards = await backfillPrices(data.data.map(mapCard));
  return { cards, totalCount: data.totalCount };
}
