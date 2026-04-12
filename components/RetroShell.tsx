import React from 'react';
import { StyleSheet, View } from 'react-native';

interface RetroShellProps {
  children: React.ReactNode;
}

/**
 * Original retro handheld device frame — Game Boy / Tamagotchi inspired.
 * NOT a Pokedex copy. Red/dark red color scheme, chunky rounded borders,
 * pixel-style LED indicator dots, speaker grille lines at the bottom.
 */
export default function RetroShell({ children }: RetroShellProps) {
  return (
    <View style={styles.outerFrame}>
      {/* Top bezel with LED indicators */}
      <View style={styles.topBezel}>
        <View style={styles.ledRow}>
          <View style={[styles.led, styles.ledGreen]} />
          <View style={[styles.led, styles.ledAmber]} />
        </View>
      </View>

      {/* Screen area */}
      <View style={styles.screenBezel}>
        <View style={styles.screenInner}>
          {children}
        </View>
      </View>

      {/* Bottom bezel with speaker grille */}
      <View style={styles.bottomBezel}>
        <View style={styles.dPad}>
          <View style={styles.dPadH} />
          <View style={styles.dPadV} />
        </View>
        <View style={styles.speakerGrille}>
          {[0, 1, 2, 3, 4].map(i => (
            <View key={i} style={styles.speakerLine} />
          ))}
        </View>
      </View>
    </View>
  );
}

const SHELL_RED = '#C53030';
const SHELL_DARK = '#9B2C2C';
const SCREEN_BEZEL = '#2D3748';

const styles = StyleSheet.create({
  outerFrame: {
    flex: 1,
    backgroundColor: SHELL_RED,
    borderRadius: 24,
    margin: 12,
    overflow: 'hidden',
    // Subtle shadow for depth
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  topBezel: {
    paddingTop: 16,
    paddingBottom: 8,
    paddingHorizontal: 20,
    alignItems: 'flex-left' as any,
  },
  ledRow: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 4,
  },
  led: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: SHELL_DARK,
  },
  ledGreen: {
    backgroundColor: '#48BB78',
    shadowColor: '#48BB78',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  ledAmber: {
    backgroundColor: '#ECC94B',
    shadowColor: '#ECC94B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 3,
  },
  screenBezel: {
    flex: 1,
    marginHorizontal: 16,
    backgroundColor: SCREEN_BEZEL,
    borderRadius: 8,
    padding: 6,
  },
  screenInner: {
    flex: 1,
    backgroundColor: '#F7FAFC',
    borderRadius: 4,
    overflow: 'hidden',
  },
  bottomBezel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  // Decorative D-pad
  dPad: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dPadH: {
    position: 'absolute',
    width: 36,
    height: 12,
    backgroundColor: SHELL_DARK,
    borderRadius: 2,
  },
  dPadV: {
    position: 'absolute',
    width: 12,
    height: 36,
    backgroundColor: SHELL_DARK,
    borderRadius: 2,
  },
  speakerGrille: {
    gap: 3,
  },
  speakerLine: {
    width: 32,
    height: 2,
    backgroundColor: SHELL_DARK,
    borderRadius: 1,
  },
});
