import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import {
  CollectionItem,
  CardCondition,
  PokemonCard,
  CONDITION_MULTIPLIERS,
} from '@/types/card';
import { fetchTCGPlayerPrices } from '@/lib/tcgplayer';

const COLLECTION_KEY = 'collection_items';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getConditionPrice(
  marketPrice: number | null | undefined,
  condition: CardCondition,
): number {
  if (marketPrice == null) return 0;
  return marketPrice * CONDITION_MULTIPLIERS[condition];
}

export function useCollection() {
  const [items, setItemsRaw] = useState<CollectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const userId = useRef<string | null>(null);
  const itemsRef = useRef<CollectionItem[]>([]);

  // Keep ref in sync with state
  function setItems(val: CollectionItem[] | ((prev: CollectionItem[]) => CollectionItem[])) {
    if (typeof val === 'function') {
      setItemsRaw(prev => {
        const next = val(prev);
        itemsRef.current = next;
        return next;
      });
    } else {
      itemsRef.current = val;
      setItemsRaw(val);
    }
  }

  // Check auth state and load accordingly
  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      userId.current = session?.user?.id ?? null;

      if (userId.current) {
        await loadFromCloud();
      } else {
        await loadFromLocal();
      }
      setLoading(false);
    }
    init().then(() => {
      // Best-effort price refresh for items missing prices
      refreshPrices(itemsRef.current);
    });

    // Listen for auth changes to trigger sync
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const newUserId = session?.user?.id ?? null;
        const previousUserId = userId.current;
        userId.current = newUserId;

        if (event === 'SIGNED_IN' && newUserId && !previousUserId) {
          // First sign-in: merge local items to cloud
          await syncLocalToCloud(newUserId);
        } else if (event === 'SIGNED_OUT') {
          // On sign out, keep local cache but clear userId
          userId.current = null;
        }
      },
    );

    return () => subscription.unsubscribe();
  }, []);

  // Load from AsyncStorage (offline / not authenticated)
  async function loadFromLocal() {
    try {
      const raw = await AsyncStorage.getItem(COLLECTION_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }

  // Backfill prices for collection items missing market price
  async function refreshPrices(currentItems: CollectionItem[]) {
    const missing = currentItems.filter(i => !i.card.prices?.market);
    if (missing.length === 0) return;

    try {
      const priceMap = await fetchTCGPlayerPrices(
        missing.map(i => ({ name: i.card.name, setName: i.card.setName, number: i.card.number })),
      );
      if (priceMap.size === 0) return;

      const updated = currentItems.map(item => {
        if (item.card.prices?.market) return item;
        const key = `${item.card.setName}|${item.card.number}`;
        const prices = priceMap.get(key);
        if (!prices) return item;
        return { ...item, card: { ...item.card, prices } };
      });

      setItems(updated);
      await AsyncStorage.setItem(COLLECTION_KEY, JSON.stringify(updated));

      // Update cloud card_data if authenticated
      if (userId.current) {
        for (const item of updated) {
          const original = currentItems.find(i => i.id === item.id);
          if (original && !original.card.prices?.market && item.card.prices?.market) {
            await supabase
              .from('collection_items')
              .update({ card_data: item.card, updated_at: new Date().toISOString() })
              .eq('id', item.id);
          }
        }
      }
    } catch {
      // price refresh is best-effort
    }
  }

  // Load from Supabase
  async function loadFromCloud() {
    try {
      const { data, error } = await supabase
        .from('collection_items')
        .select('*')
        .order('date_added', { ascending: false });

      if (error) {
        // Fallback to local if cloud fails
        await loadFromLocal();
        return;
      }

      const mapped: CollectionItem[] = (data ?? []).map(row => ({
        id: row.id,
        cardId: row.card_id,
        card: row.card_data as PokemonCard,
        quantity: row.quantity,
        condition: row.condition as CardCondition,
        purchasePrice: row.purchase_price,
        dateAdded: row.date_added,
      }));

      setItems(mapped);
      // Also cache locally for offline access
      await AsyncStorage.setItem(COLLECTION_KEY, JSON.stringify(mapped));
    } catch {
      await loadFromLocal();
    }
  }

  // Sync local collection to cloud on first login
  async function syncLocalToCloud(uid: string) {
    setSyncing(true);
    try {
      const raw = await AsyncStorage.getItem(COLLECTION_KEY);
      const localItems: CollectionItem[] = raw ? JSON.parse(raw) : [];

      if (localItems.length === 0) {
        // No local items, just load from cloud
        await loadFromCloud();
        setSyncing(false);
        return;
      }

      // Check what's already in cloud
      const { data: cloudData } = await supabase
        .from('collection_items')
        .select('card_id, condition')
        .eq('user_id', uid);

      const cloudSet = new Set(
        (cloudData ?? []).map(r => `${r.card_id}:${r.condition}`),
      );

      // Upload local items that aren't in cloud yet
      const toUpload = localItems.filter(
        item => !cloudSet.has(`${item.cardId}:${item.condition}`),
      );

      if (toUpload.length > 0) {
        const rows = toUpload.map(item => ({
          user_id: uid,
          card_id: item.cardId,
          card_data: item.card,
          quantity: item.quantity,
          condition: item.condition,
          purchase_price: item.purchasePrice,
          date_added: item.dateAdded,
        }));

        await supabase.from('collection_items').insert(rows);
      }

      // Now reload everything from cloud (source of truth)
      await loadFromCloud();
    } catch {
      // If sync fails, keep local data
      await loadFromLocal();
    } finally {
      setSyncing(false);
    }
  }

  // Persist to both local and cloud
  const persist = useCallback(async (updated: CollectionItem[]) => {
    setItems(updated);
    await AsyncStorage.setItem(COLLECTION_KEY, JSON.stringify(updated));
  }, []);

  const addCard = useCallback(
    async (
      card: PokemonCard,
      condition: CardCondition = 'near_mint',
      quantity = 1,
      purchasePrice: number | null = null,
    ) => {
      // Check if same card + condition already exists
      const existing = items.find(
        i => i.cardId === card.id && i.condition === condition,
      );

      if (existing) {
        const newQty = existing.quantity + quantity;

        if (userId.current) {
          await supabase
            .from('collection_items')
            .update({ quantity: newQty, updated_at: new Date().toISOString() })
            .eq('id', existing.id);
        }

        const updated = items.map(i =>
          i.id === existing.id ? { ...i, quantity: newQty } : i,
        );
        await persist(updated);
      } else {
        let newId = generateId();

        if (userId.current) {
          const { data } = await supabase
            .from('collection_items')
            .insert({
              user_id: userId.current,
              card_id: card.id,
              card_data: card,
              quantity,
              condition,
              purchase_price: purchasePrice,
              date_added: new Date().toISOString(),
            })
            .select('id')
            .single();

          if (data) newId = data.id;
        }

        const newItem: CollectionItem = {
          id: newId,
          cardId: card.id,
          card,
          quantity,
          condition,
          purchasePrice,
          dateAdded: new Date().toISOString(),
        };
        await persist([newItem, ...items]);
      }
    },
    [items, persist],
  );

  const removeCard = useCallback(
    async (itemId: string) => {
      if (userId.current) {
        await supabase.from('collection_items').delete().eq('id', itemId);
      }
      const updated = items.filter(i => i.id !== itemId);
      await persist(updated);
    },
    [items, persist],
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (quantity <= 0) {
        return removeCard(itemId);
      }
      if (userId.current) {
        await supabase
          .from('collection_items')
          .update({ quantity, updated_at: new Date().toISOString() })
          .eq('id', itemId);
      }
      const updated = items.map(i =>
        i.id === itemId ? { ...i, quantity } : i,
      );
      await persist(updated);
    },
    [items, persist, removeCard],
  );

  const updateCondition = useCallback(
    async (itemId: string, condition: CardCondition) => {
      if (userId.current) {
        await supabase
          .from('collection_items')
          .update({ condition, updated_at: new Date().toISOString() })
          .eq('id', itemId);
      }
      const updated = items.map(i =>
        i.id === itemId ? { ...i, condition } : i,
      );
      await persist(updated);
    },
    [items, persist],
  );

  const isInCollection = useCallback(
    (cardId: string) => items.some(i => i.cardId === cardId),
    [items],
  );

  const getItemForCard = useCallback(
    (cardId: string) => items.find(i => i.cardId === cardId) ?? null,
    [items],
  );

  // Computed stats
  const totalValue = items.reduce((sum, item) => {
    const price = getConditionPrice(item.card.prices?.market, item.condition);
    return sum + price * item.quantity;
  }, 0);

  const totalCards = items.reduce((sum, item) => sum + item.quantity, 0);

  const mostValuable =
    items.length > 0
      ? items.reduce((best, item) => {
          const bestPrice = getConditionPrice(best.card.prices?.market, best.condition);
          const itemPrice = getConditionPrice(item.card.prices?.market, item.condition);
          return itemPrice > bestPrice ? item : best;
        })
      : null;

  return {
    items,
    loading,
    syncing,
    totalValue,
    totalCards,
    mostValuable,
    addCard,
    removeCard,
    updateQuantity,
    updateCondition,
    isInCollection,
    getItemForCard,
  };
}
