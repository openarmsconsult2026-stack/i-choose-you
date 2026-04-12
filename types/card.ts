export interface PokemonCard {
  id: string;
  name: string;
  setId: string;
  setName: string;
  number: string;
  rarity: string | null;
  supertype: string;
  hp: string | null;
  types: string[];
  imageSmall: string;
  imageLarge: string;
  tcgplayerUrl: string | null;
  prices: PriceData | null;
}

export interface PriceData {
  low: number | null;
  mid: number | null;
  high: number | null;
  market: number | null;
  directLow: number | null;
}

export interface CollectionItem {
  id: string;
  cardId: string;
  card: PokemonCard;
  quantity: number;
  condition: CardCondition;
  purchasePrice: number | null;
  dateAdded: string;
}

export type CardCondition =
  | 'mint'
  | 'near_mint'
  | 'lightly_played'
  | 'moderately_played'
  | 'heavily_played'
  | 'damaged';

export const CONDITION_LABELS: Record<CardCondition, string> = {
  mint: 'Mint',
  near_mint: 'Near Mint',
  lightly_played: 'Lightly Played',
  moderately_played: 'Moderately Played',
  heavily_played: 'Heavily Played',
  damaged: 'Damaged',
};

// Condition multipliers relative to market price
export const CONDITION_MULTIPLIERS: Record<CardCondition, number> = {
  mint: 1.1,
  near_mint: 1.0,
  lightly_played: 0.85,
  moderately_played: 0.7,
  heavily_played: 0.5,
  damaged: 0.3,
};

// High-end rarities we track
export const TRACKED_RARITIES = [
  'Illustration Rare',
  'Special Illustration Rare',
  'Art Rare',
  'Secret Rare',
  'Ultra Rare',
  'Hyper Rare',
  'Trainer Gallery Rare Holo',
] as const;
