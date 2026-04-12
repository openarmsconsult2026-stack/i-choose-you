import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';

interface MentorGreetingProps {
  onComplete: () => void;
}

/**
 * Original 8-bit pixel mentor character with letter-by-letter text animation.
 * Uses Press Start 2P font. Tap anywhere to skip animation.
 * Our own character — NOT Professor Oak or any Nintendo IP.
 */
export default function MentorGreeting({ onComplete }: MentorGreetingProps) {
  const { t } = useTranslation();
  const fullText = t('welcome.greeting');
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const indexRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      indexRef.current += 1;
      if (indexRef.current >= fullText.length) {
        setDisplayedText(fullText);
        setIsComplete(true);
        if (intervalRef.current) clearInterval(intervalRef.current);
      } else {
        setDisplayedText(fullText.slice(0, indexRef.current));
      }
    }, 45);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fullText]);

  const handleTap = () => {
    if (!isComplete) {
      // Skip to full text
      if (intervalRef.current) clearInterval(intervalRef.current);
      setDisplayedText(fullText);
      setIsComplete(true);
    } else {
      onComplete();
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handleTap} activeOpacity={1}>
      {/* Pixel art mentor character (built with Views) */}
      <View style={styles.characterContainer}>
        <PixelMentor />
      </View>

      {/* Speech bubble */}
      <View style={styles.speechBubble}>
        <View style={styles.bubbleArrow} />
        <Text style={styles.speechText}>{displayedText}</Text>
        {!isComplete && <Text style={styles.cursor}>_</Text>}
      </View>

      {/* Tap hint */}
      {isComplete && (
        <Text style={styles.tapHint}>{t('welcome.tapToContinue')}</Text>
      )}
    </TouchableOpacity>
  );
}

/**
 * Simple pixel art mentor — a friendly guide character built from colored Views.
 * Original design: round head, glasses, lab coat, warm smile.
 */
function PixelMentor() {
  const P = 6; // pixel size
  // Color palette
  const SKIN = '#FBBF24';
  const HAIR = '#92400E';
  const COAT = '#F7FAFC';
  const GLASSES = '#1A202C';
  const MOUTH = '#E53E3E';
  const SHIRT = '#E53E3E';

  // 12x16 pixel grid (col, row, color)
  const pixels: [number, number, string][] = [
    // Hair (top)
    [4,0,HAIR],[5,0,HAIR],[6,0,HAIR],[7,0,HAIR],
    [3,1,HAIR],[4,1,HAIR],[5,1,HAIR],[6,1,HAIR],[7,1,HAIR],[8,1,HAIR],
    [3,2,HAIR],[4,2,HAIR],[5,2,HAIR],[6,2,HAIR],[7,2,HAIR],[8,2,HAIR],
    // Face
    [3,3,SKIN],[4,3,SKIN],[5,3,SKIN],[6,3,SKIN],[7,3,SKIN],[8,3,SKIN],
    [3,4,SKIN],[4,4,GLASSES],[5,4,SKIN],[6,4,SKIN],[7,4,GLASSES],[8,4,SKIN],
    [3,5,SKIN],[4,5,GLASSES],[5,5,SKIN],[6,5,SKIN],[7,5,GLASSES],[8,5,SKIN],
    [3,6,SKIN],[4,6,SKIN],[5,6,SKIN],[6,6,SKIN],[7,6,SKIN],[8,6,SKIN],
    [4,7,SKIN],[5,7,MOUTH],[6,7,MOUTH],[7,7,SKIN],
    // Neck
    [5,8,SKIN],[6,8,SKIN],
    // Coat + shirt
    [2,9,COAT],[3,9,COAT],[4,9,COAT],[5,9,SHIRT],[6,9,SHIRT],[7,9,COAT],[8,9,COAT],[9,9,COAT],
    [1,10,COAT],[2,10,COAT],[3,10,COAT],[4,10,COAT],[5,10,SHIRT],[6,10,SHIRT],[7,10,COAT],[8,10,COAT],[9,10,COAT],[10,10,COAT],
    [1,11,COAT],[2,11,COAT],[3,11,COAT],[4,11,COAT],[5,11,SHIRT],[6,11,SHIRT],[7,11,COAT],[8,11,COAT],[9,11,COAT],[10,11,COAT],
    [1,12,COAT],[2,12,COAT],[3,12,COAT],[4,12,COAT],[5,12,COAT],[6,12,COAT],[7,12,COAT],[8,12,COAT],[9,12,COAT],[10,12,COAT],
    // Arms
    [0,10,SKIN],[11,10,SKIN],
    [0,11,SKIN],[11,11,SKIN],
  ];

  return (
    <View style={{ width: 12 * P, height: 13 * P }}>
      {pixels.map(([x, y, color], i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: x * P,
            top: y * P,
            width: P,
            height: P,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    backgroundColor: '#F7FAFC',
  },
  characterContainer: {
    marginBottom: 24,
    // Pixel art should be crisp, scale up 3x
    transform: [{ scale: 3 }],
  },
  speechBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2D3748',
    padding: 16,
    marginTop: 24,
    maxWidth: 280,
    minHeight: 80,
    position: 'relative',
  },
  bubbleArrow: {
    position: 'absolute',
    top: -10,
    left: '50%' as any,
    marginLeft: -8,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#2D3748',
  },
  speechText: {
    fontFamily: 'PressStart2P',
    fontSize: 10,
    lineHeight: 18,
    color: '#1A202C',
  },
  cursor: {
    fontFamily: 'PressStart2P',
    fontSize: 10,
    color: '#E53E3E',
  },
  tapHint: {
    fontFamily: 'PressStart2P',
    fontSize: 8,
    color: '#A0AEC0',
    marginTop: 24,
  },
});
