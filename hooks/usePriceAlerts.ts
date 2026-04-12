import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface PriceAlert {
  id: string;
  cardId: string;
  cardName: string | null;
  thresholdPct: number;
  direction: 'up' | 'down' | 'both';
  enabled: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export function usePriceAlerts() {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAlerts = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await supabase
        .from('price_alerts')
        .select('*')
        .order('created_at', { ascending: false });

      setAlerts(
        (data ?? []).map((r) => ({
          id: r.id,
          cardId: r.card_id,
          cardName: r.card_name,
          thresholdPct: r.threshold_pct,
          direction: r.direction,
          enabled: r.enabled,
          lastTriggeredAt: r.last_triggered_at,
          createdAt: r.created_at,
        }))
      );
    } catch {
      // Silently fail — alerts will be empty
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const createAlert = async (
    cardId: string,
    cardName: string,
    thresholdPct: number = 10,
    direction: 'up' | 'down' | 'both' = 'both'
  ) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return { error: 'Not authenticated' };

    const { error } = await supabase.from('price_alerts').upsert(
      {
        user_id: session.user.id,
        card_id: cardId,
        card_name: cardName,
        threshold_pct: thresholdPct,
        direction,
        enabled: true,
      },
      { onConflict: 'user_id,card_id' }
    );

    if (!error) await loadAlerts();
    return { error: error?.message ?? null };
  };

  const deleteAlert = async (alertId: string) => {
    await supabase.from('price_alerts').delete().eq('id', alertId);
    await loadAlerts();
  };

  const toggleAlert = async (alertId: string, enabled: boolean) => {
    await supabase
      .from('price_alerts')
      .update({ enabled })
      .eq('id', alertId);
    await loadAlerts();
  };

  const getAlertForCard = (cardId: string) =>
    alerts.find((a) => a.cardId === cardId) ?? null;

  return {
    alerts,
    loading,
    createAlert,
    deleteAlert,
    toggleAlert,
    getAlertForCard,
  };
}
