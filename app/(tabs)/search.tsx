import { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  View,
  Text,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { useCardSearch } from '@/hooks/useCardSearch';
import { PokemonCard } from '@/types/card';
import CardScanner from '@/components/CardScanner';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

function formatPrice(price: number | null | undefined): string {
  if (price == null) return '—';
  return `$${price.toFixed(2)}`;
}

function CardResultItem({ card, onPress }: { card: PokemonCard; onPress: () => void }) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <TouchableOpacity
      style={[styles.cardItem, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Image source={{ uri: card.imageSmall }} style={styles.cardImage} resizeMode="contain" />
      <View style={styles.cardInfo}>
        <Text style={[styles.cardName, { color: colors.text }]} numberOfLines={1}>
          {card.name}
        </Text>
        <Text style={[styles.cardSet, { color: colors.textSecondary }]} numberOfLines={1}>
          {card.setName} · {card.number}
        </Text>
        <Text style={[styles.cardRarity, { color: Colors.accent }]}>
          {card.rarity}
        </Text>
      </View>
      <View style={styles.priceContainer}>
        <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>Market</Text>
        <Text style={[styles.priceValue, { color: colors.success }]}>
          {formatPrice(card.prices?.market)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [scannerVisible, setScannerVisible] = useState(false);
  const { results, loading, loadingMore, error, totalCount, activeRarity, search, browseRarity, loadMore, clear } = useCardSearch();
  const router = useRouter();
  const { rarity } = useLocalSearchParams<{ rarity?: string }>();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const lastRarityRef = useRef<string | null>(null);

  // When navigated from Home rarity buttons, auto-browse that rarity
  useEffect(() => {
    if (rarity && rarity !== lastRarityRef.current) {
      lastRarityRef.current = rarity;
      setQuery('');
      browseRarity(rarity);
    }
  }, [rarity, browseRarity]);

  const handleSearch = (text: string) => {
    setQuery(text);
    if (text.trim()) {
      search(text);
    } else {
      clear();
    }
  };

  const handleCardPress = (card: PokemonCard) => {
    router.push(`/card/${card.id}`);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Text style={[styles.title, { color: colors.text }]}>
        {activeRarity ?? t('search.title')}
      </Text>

      <View style={styles.searchRow}>
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border, flex: 1 }]}>
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')} style={styles.clearButton}>
              <Text style={{ color: colors.textSecondary, fontSize: 18 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.scanButton, { backgroundColor: Colors.primary }]}
          onPress={() => setScannerVisible(true)}
        >
          <FontAwesome name="camera" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {t('search.searching')}
          </Text>
        </View>
      )}

      {error && (
        <View style={styles.centered}>
          <Text style={[styles.statusText, { color: colors.danger }]}>{t('search.error')}</Text>
        </View>
      )}

      {!loading && !error && results.length === 0 && (query.length >= 2 || activeRarity) && (
        <View style={styles.centered}>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {t('search.noResults')}
          </Text>
        </View>
      )}

      {!loading && results.length > 0 && (
        <>
          <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
            {totalCount} {totalCount === 1 ? 'card' : 'cards'} found
          </Text>
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <CardResultItem card={item} onPress={() => handleCardPress(item)} />
            )}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={loadingMore ? (
              <ActivityIndicator size="small" color={colors.tint} style={{ paddingVertical: 16 }} />
            ) : null}
          />
        </>
      )}

      {query.length === 0 && !activeRarity && (
        <View style={styles.emptyState}>
          <Text style={{ fontSize: 48 }}>🔍</Text>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Find Your Cards
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Search for Illustration Rares, Special Art Rares, and other high-end Pokemon cards
          </Text>
        </View>
      )}
      <CardScanner
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onCardFound={() => {}}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 16,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 48,
  },
  scanButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  clearButton: {
    padding: 4,
  },
  centered: {
    alignItems: 'center',
    paddingTop: 40,
  },
  statusText: {
    fontSize: 14,
    marginTop: 8,
  },
  resultCount: {
    fontSize: 12,
    marginBottom: 8,
  },
  list: {
    paddingBottom: 20,
  },
  cardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  cardImage: {
    width: 56,
    height: 78,
    borderRadius: 4,
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardSet: {
    fontSize: 12,
    marginTop: 2,
  },
  cardRarity: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  priceContainer: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  priceLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
});
