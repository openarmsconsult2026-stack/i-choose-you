// Pokemon-inspired but original color palette
const primary = '#E53E3E'; // Red (card collecting energy)
const primaryDark = '#C53030';
const accent = '#ECC94B'; // Gold (rare card vibes)
const accentDark = '#D69E2E';

const tintColorLight = primary;
const tintColorDark = accent;

export default {
  primary,
  primaryDark,
  accent,
  accentDark,
  light: {
    text: '#1A202C',
    textSecondary: '#718096',
    background: '#F7FAFC',
    card: '#FFFFFF',
    tint: tintColorLight,
    tabIconDefault: '#A0AEC0',
    tabIconSelected: tintColorLight,
    border: '#E2E8F0',
    success: '#38A169',
    danger: '#E53E3E',
  },
  dark: {
    text: '#F7FAFC',
    textSecondary: '#A0AEC0',
    background: '#1A202C',
    card: '#2D3748',
    tint: tintColorDark,
    tabIconDefault: '#718096',
    tabIconSelected: tintColorDark,
    border: '#4A5568',
    success: '#68D391',
    danger: '#FC8181',
  },
};
