import { useState } from 'react';
import {
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  View,
  Text,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCollectionContext } from '@/contexts/CollectionContext';
import { CollectionItem, CONDITION_LABELS, CONDITION_MULTIPLIERS } from '@/types/card';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

type SortOption = 'value' | 'name' | 'date' | 'rarity';

function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

function getItemValue(item: CollectionItem): number {
  const market = item.card.prices?.market ?? 0;
  return market * CONDITION_MULTIPLIERS[item.condition] * item.quantity;
}

function sortItems(items: CollectionItem[], sort: SortOption): CollectionItem[] {
  const sorted = [...items];
  switch (sort) {
    case 'value':
      return sorted.sort((a, b) => getItemValue(b) - getItemValue(a));
    case 'name':
      return sorted.sort((a, b) => a.card.name.localeCompare(b.card.name));
    case 'date':
      return sorted.sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
    case 'rarity':
      return sorted.sort((a, b) => (a.card.rarity ?? '').localeCompare(b.card.rarity ?? ''));
    default:
      return sorted;
  }
}

export default function CollectionScreen() {
  const { items, loading, totalValue, totalCards, mostValuable } = useCollectionContext();
  const [sortBy, setSortBy] = useState<SortOption>('value');
  const router = useRouter();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const sortedItems = sortItems(items, sortBy);
  const sortOptions: { key: SortOption; label: string }[] = [
    { key: 'value', label: 'Value' },
    { key: 'name', label: 'Name' },
    { key: 'date', label: 'Recent' },
    { key: 'rarity', label: 'Rarity' },
  ];

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Text style={[styles.title, { color: colors.text }]}>{t('collection.title')}</Text>

      {/* Stats Header */}
      <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.success }]}>
            {formatPrice(totalValue)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t('collection.totalValue')}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{totalCards}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t('collection.totalCards')}
          </Text>
        </View>
      </View>

      {/* Most Valuable */}
      {mostValuable && (
        <TouchableOpacity
          style={[styles.mvpCard, { backgroundColor: Colors.accent + '15', borderColor: Colors.accent }]}
          onPress={() => router.push(`/card/${mostValuable.cardId}`)}
          activeOpacity={0.7}
        >
          <Text style={[styles.mvpLabel, { color: Colors.accentDark }]}>
            {t('collection.mostValuable')}
          </Text>
          <Text style={[styles.mvpName, { color: colors.text }]}>
            {mostValuable.card.name} — {formatPrice(getItemValue(mostValuable))}
          </Text>
        </TouchableOpacity>
      )}

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={{ fontSize: 48 }}>📦</Text>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {t('collection.title')}
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {t('collection.empty')}
          </Text>
        </View>
      ) : (
        <>
          {/* Sort Bar */}
          <View style={styles.sortBar}>
            {sortOptions.map(opt => (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.sortChip,
                  {
                    backgroundColor: sortBy === opt.key ? Colors.primary : colors.card,
                    borderColor: sortBy === opt.key ? Colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSortBy(opt.key)}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    { color: sortBy === opt.key ? '#FFF' : colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Card Grid */}
          <View style={styles.listContainer}>
            <FlashList
              data={sortedItems}
              numColumns={2}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(`/card/${item.cardId}`)}
                  activeOpacity={0.7}
                >
                  <Image
                    source={{ uri: item.card.imageSmall }}
                    style={styles.gridImage}
                    resizeMode="contain"
                  />
                  <Text style={[styles.gridName, { color: colors.text }]} numberOfLines={1}>
                    {item.card.name}
                  </Text>
                  <Text style={[styles.gridCondition, { color: colors.textSecondary }]}>
                    {item.quantity}x · {CONDITION_LABELS[item.condition]}
                  </Text>
                  <Text style={[styles.gridPrice, { color: colors.success }]}>
                    {formatPrice(getItemValue(item))}
                  </Text>
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.gridContent}
            />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 16,
  },
  statsCard: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  divider: {
    width: 1,
    marginHorizontal: 16,
  },
  mvpCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  mvpLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  mvpName: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  sortBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  sortChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    flex: 1,
  },
  gridContent: {
    paddingBottom: 20,
  },
  gridCard: {
    flex: 1,
    margin: 4,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  gridImage: {
    width: 100,
    height: 140,
    borderRadius: 4,
  },
  gridName: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  gridCondition: {
    fontSize: 10,
    marginTop: 2,
  },
  gridPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 4,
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
