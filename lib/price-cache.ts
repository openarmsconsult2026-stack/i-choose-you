import AsyncStorage from '@react-native-async-storage/async-storage';
import { PokemonCard } from '@/types/card';

const CACHE_PREFIX = 'price_cache_';
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

interface CacheEntry {
  card: PokemonCard;
  timestamp: number;
}

export async function getCachedCard(id: string): Promise<PokemonCard | null> {
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${id}`);
    if (!raw) return null;

    const entry: CacheEntry = JSON.parse(raw);
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      return null; // Expired
    }
    return entry.card;
  } catch {
    return null;
  }
}

export async function cacheCard(card: PokemonCard): Promise<void> {
  try {
    const entry: CacheEntry = { card, timestamp: Date.now() };
    await AsyncStorage.setItem(`${CACHE_PREFIX}${card.id}`, JSON.stringify(entry));
  } catch {
    // Silently fail — cache is best-effort
  }
}

export async function getCacheTimestamp(): Promise<string | null> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(k => k.startsWith(CACHE_PREFIX));
    if (cacheKeys.length === 0) return null;

    const raw = await AsyncStorage.getItem(cacheKeys[0]);
    if (!raw) return null;

    const entry: CacheEntry = JSON.parse(raw);
    return new Date(entry.timestamp).toLocaleString();
  } catch {
    return null;
  }
}
