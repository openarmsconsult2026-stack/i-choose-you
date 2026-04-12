import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CollectionItem, PokemonCard, CardCondition, CONDITION_MULTIPLIERS } from '@/types/card';

export interface FriendProfile {
  id: string;
  username: string | null;
  displayName: string | null;
  friendCode: string;
}

export interface Friendship {
  id: string;
  friendId: string;
  friend: FriendProfile;
  status: 'pending' | 'accepted' | 'rejected';
  isIncoming: boolean;
  createdAt: string;
}

export interface FriendCollection {
  items: CollectionItem[];
  totalValue: number;
  totalCards: number;
}

function getConditionPrice(market: number | null | undefined, condition: CardCondition): number {
  if (market == null) return 0;
  return market * CONDITION_MULTIPLIERS[condition];
}

export function useFriends() {
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [myFriendCode, setMyFriendCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const userId = useRef<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      userId.current = session?.user?.id ?? null;
      if (userId.current) {
        await Promise.all([loadFriendCode(), loadFriendships()]);
      }
      setLoading(false);
    }
    init();

    // Realtime subscription for friend requests
    const channel = supabase
      .channel('friendships')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friendships',
        },
        () => {
          // Reload on any friendship change
          if (userId.current) loadFriendships();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadFriendCode() {
    if (!userId.current) return;
    const { data } = await supabase
      .from('profiles')
      .select('friend_code')
      .eq('id', userId.current)
      .single();

    if (data?.friend_code) {
      setMyFriendCode(data.friend_code);
    } else {
      // Generate one if missing
      const code = generateFriendCode();
      await supabase
        .from('profiles')
        .update({ friend_code: code })
        .eq('id', userId.current);
      setMyFriendCode(code);
    }
  }

  async function loadFriendships() {
    if (!userId.current) return;
    const uid = userId.current;

    const { data, error } = await supabase
      .from('friendships')
      .select(`
        id,
        requester_id,
        addressee_id,
        status,
        created_at,
        requester:profiles!friendships_requester_id_fkey(id, username, display_name, friend_code),
        addressee:profiles!friendships_addressee_id_fkey(id, username, display_name, friend_code)
      `)
      .or(`requester_id.eq.${uid},addressee_id.eq.${uid}`);

    if (error || !data) return;

    const all: Friendship[] = data.map((row: any) => {
      const isIncoming = row.addressee_id === uid;
      const friendProfile = isIncoming ? row.requester : row.addressee;
      return {
        id: row.id,
        friendId: isIncoming ? row.requester_id : row.addressee_id,
        friend: {
          id: friendProfile.id,
          username: friendProfile.username,
          displayName: friendProfile.display_name,
          friendCode: friendProfile.friend_code,
        },
        status: row.status,
        isIncoming,
        createdAt: row.created_at,
      };
    });

    setFriends(all.filter(f => f.status === 'accepted'));
    setPendingRequests(all.filter(f => f.status === 'pending'));
  }

  const sendRequest = useCallback(async (friendCode: string): Promise<{ error?: string }> => {
    if (!userId.current) return { error: 'Not signed in' };

    const code = friendCode.trim().toUpperCase();
    if (code === myFriendCode) return { error: 'That\'s your own code!' };

    // Look up the friend by code
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('friend_code', code)
      .single();

    if (!profile) return { error: 'Friend code not found' };

    // Check if friendship already exists
    const { data: existing } = await supabase
      .from('friendships')
      .select('id, status')
      .or(
        `and(requester_id.eq.${userId.current},addressee_id.eq.${profile.id}),and(requester_id.eq.${profile.id},addressee_id.eq.${userId.current})`,
      );

    if (existing && existing.length > 0) {
      const f = existing[0];
      if (f.status === 'accepted') return { error: 'Already friends!' };
      if (f.status === 'pending') return { error: 'Request already pending' };
    }

    const { error } = await supabase.from('friendships').insert({
      requester_id: userId.current,
      addressee_id: profile.id,
    });

    if (error) return { error: 'Failed to send request' };

    await loadFriendships();
    return {};
  }, [myFriendCode]);

  const acceptRequest = useCallback(async (friendshipId: string) => {
    await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId);
    await loadFriendships();
  }, []);

  const rejectRequest = useCallback(async (friendshipId: string) => {
    await supabase
      .from('friendships')
      .update({ status: 'rejected' })
      .eq('id', friendshipId);
    await loadFriendships();
  }, []);

  const removeFriend = useCallback(async (friendshipId: string) => {
    await supabase.from('friendships').delete().eq('id', friendshipId);
    await loadFriendships();
  }, []);

  const getFriendCollection = useCallback(async (friendUserId: string): Promise<FriendCollection> => {
    const { data } = await supabase
      .from('collection_items')
      .select('*')
      .eq('user_id', friendUserId)
      .order('date_added', { ascending: false });

    const items: CollectionItem[] = (data ?? []).map((row: any) => ({
      id: row.id,
      cardId: row.card_id,
      card: row.card_data as PokemonCard,
      quantity: row.quantity,
      condition: row.condition as CardCondition,
      purchasePrice: row.purchase_price,
      dateAdded: row.date_added,
    }));

    const totalValue = items.reduce((sum, item) => {
      return sum + getConditionPrice(item.card.prices?.market, item.condition) * item.quantity;
    }, 0);

    const totalCards = items.reduce((sum, item) => sum + item.quantity, 0);

    return { items, totalValue, totalCards };
  }, []);

  return {
    friends,
    pendingRequests,
    myFriendCode,
    loading,
    sendRequest,
    acceptRequest,
    rejectRequest,
    removeFriend,
    getFriendCollection,
  };
}

function generateFriendCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No 0/O/1/I confusion
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
