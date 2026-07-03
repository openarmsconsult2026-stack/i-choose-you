import { readAsStringAsync } from 'expo-file-system';
import { supabase, isSupabaseConfigured } from './supabase';

/**
 * Identify a Pokemon card from a photo using Google Gemini Vision.
 * The Gemini key lives server-side in the `identify-card` Supabase Edge
 * Function — it is never shipped in the app bundle. Returns the card name
 * for searching the TCG API, or null if not identifiable.
 */
export async function identifyCard(photoUri: string): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured — cannot identify card');
    return null;
  }

  try {
    const base64 = await readAsStringAsync(photoUri, {
      encoding: 'base64',
    });

    const { data, error } = await supabase.functions.invoke('identify-card', {
      body: { image: base64 },
    });

    if (error) {
      console.error('Card recognition error:', error);
      return null;
    }

    const card = (data as { card?: string | null } | null)?.card ?? null;
    if (!card || card.length === 0) {
      return null;
    }
    return card;
  } catch (error) {
    console.error('Card recognition error:', error);
    return null;
  }
}
