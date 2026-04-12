import { useCallback } from 'react';
import {
  StyleSheet,
  Image,
  TouchableOpacity,
  View,
  Text,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { searchByRarity } from '@/lib/api';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

const RARITY_PATHS = [
  {
    key: 'ir',
    label: 'IR',
    fullName: 'Illustration Rare',
    color: '#FFD700',
    glowColor: '#FFF3B0',
    icon: '🎨',
  },
  {
    key: 'sir',
    label: 'SIR',
    fullName: 'Special Illustration Rare',
    color: '#E040FB',
    glowColor: '#F3C0FF',
    icon: '✨',
  },
  {
    key: 'sar',
    label: 'SAR',
    fullName: 'Art Rare',
    color: '#00E5FF',
    glowColor: '#B0F0FF',
    icon: '💎',
  },
];

const fieldBgImage = require('@/assets/field-bg.png');

function RarityButton({
  rarity,
  onPress,
  style,
}: {
  rarity: typeof RARITY_PATHS[number];
  onPress: () => void;
  style?: any;
}) {
  return (
    <TouchableOpacity
      style={[styles.rarityButton, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.rarityGlow, { backgroundColor: rarity.glowColor }]} />
      <View style={[styles.rarityCircle, { backgroundColor: rarity.color, borderColor: rarity.glowColor }]}>
        <Text style={styles.rarityIcon}>{rarity.icon}</Text>
      </View>
      <View style={[styles.rarityLabelBox, { backgroundColor: rarity.color }]}>
        <Text style={styles.rarityLabel}>{rarity.label}</Text>
      </View>
      <Text style={styles.rarityName}>{rarity.fullName}</Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const handleRarityPress = useCallback((rarity: typeof RARITY_PATHS[number]) => {
    router.push({ pathname: '/(tabs)/search', params: { rarity: rarity.fullName } } as any);
  }, [router]);

  return (
    <View style={styles.container}>
      <Image
        source={fieldBgImage}
        style={styles.fieldBgImage}
        resizeMode="cover"
      />
      <SafeAreaView style={styles.overlay} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.fieldTitle}>I Choose You</Text>
          <Text style={styles.fieldSubtitle}>Choose Your Path</Text>
        </View>
      </SafeAreaView>

      <View style={styles.rarityButtonsContainer}>
        <RarityButton
          rarity={RARITY_PATHS[0]}
          onPress={() => handleRarityPress(RARITY_PATHS[0])}
          style={styles.rarityLeft}
        />
        <RarityButton
          rarity={RARITY_PATHS[1]}
          onPress={() => handleRarityPress(RARITY_PATHS[1])}
          style={styles.rarityCenter}
        />
        <RarityButton
          rarity={RARITY_PATHS[2]}
          onPress={() => handleRarityPress(RARITY_PATHS[2])}
          style={styles.rarityRight}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fieldBgImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
  },
  fieldTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    letterSpacing: 1,
  },
  fieldSubtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    marginTop: 6,
    opacity: 0.9,
  },
  rarityButtonsContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  rarityButton: {
    alignItems: 'center',
    width: 100,
  },
  rarityLeft: {
    marginTop: 20,
  },
  rarityCenter: {
    marginTop: 0,
  },
  rarityRight: {
    marginTop: 20,
  },
  rarityGlow: {
    position: 'absolute',
    top: -5,
    width: 70,
    height: 70,
    borderRadius: 35,
    opacity: 0.4,
  },
  rarityCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  rarityIcon: {
    fontSize: 26,
  },
  rarityLabelBox: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 3,
    marginTop: 6,
  },
  rarityLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  rarityName: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
