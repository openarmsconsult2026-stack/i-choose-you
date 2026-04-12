import { useEffect, useState } from 'react';
import {
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  View,
  Text,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { getTrendingCards } from '@/lib/api';
import { getPriceMovers, PriceMover } from '@/lib/price-api';
import { PokemonCard } from '@/types/card';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

function formatPrice(price: number | null | undefined): string {
  if (price == null) return '—';
  return `$${price.toFixed(2)}`;
}

type Tab = 'trending' | 'movers';

export default function PricesScreen() {
  const [cards, setCards] = useState<PokemonCard[]>([]);
  const [movers, setMovers] = useState<PriceMover[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('trending');
  const [moverPeriod, setMoverPeriod] = useState(7);
  const router = useRouter();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  useEffect(() => {
    loadTrending();
    loadMovers(moverPeriod);
  }, []);

  async function loadTrending() {
    setLoading(true);
    setError(null);
    try {
      const data = await getTrendingCards(30);
      const sorted = data
        .filter(c => c.prices?.market != null)
        .sort((a, b) => (b.prices?.market ?? 0) - (a.prices?.market ?? 0));
      setCards(sorted);
    } catch {
      setError('Failed to load prices');
    } finally {
      setLoading(false);
    }
  }

  async function loadMovers(days: number) {
    try {
      const data = await getPriceMovers(days, 20);
      setMovers(data);
    } catch {}
  }

  const handleMoverPeriod = (days: number) => {
    setMoverPeriod(days);
    loadMovers(days);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Text style={[styles.title, { color: colors.text }]}>{t('prices.title')}</Text>

      {/* Tab Switcher */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'trending' && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('trending')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'trending' ? Colors.primary : colors.textSecondary }]}>
            {t('prices.trending')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'movers' && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('movers')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'movers' ? Colors.primary : colors.textSecondary }]}>
            {t('prices.movers')}
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'trending' ? (
        <>
          {loading && (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          )}

          {error && (
            <View style={styles.centered}>
              <Text style={{ color: colors.danger }}>{error}</Text>
              <TouchableOpacity onPress={loadTrending} style={styles.retryButton}>
                <Text style={{ color: colors.tint }}>{t('common.retry')}</Text>
              </TouchableOpacity>
            </View>
          )}

          {!loading && !error && (
            <FlatList
              data={cards}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <TouchableOpacity
                  style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(`/card/${item.id}`)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.rank, { color: colors.textSecondary }]}>#{index + 1}</Text>
                  <Image source={{ uri: item.imageSmall }} style={styles.thumb} resizeMode="contain" />
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.set, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.setName} · {item.rarity}
                    </Text>
                  </View>
                  <Text style={[styles.price, { color: colors.success }]}>
                    {formatPrice(item.prices?.market)}
                  </Text>
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )}
        </>
      ) : (
        <>
          {/* Mover period toggle */}
          <View style={styles.periodRow}>
            {[7, 30].map(days => (
              <TouchableOpacity
                key={days}
                style={[
                  styles.periodChip,
                  {
                    backgroundColor: moverPeriod === days ? Colors.primary : colors.card,
                    borderColor: moverPeriod === days ? Colors.primary : colors.border,
                  },
                ]}
                onPress={() => handleMoverPeriod(days)}
              >
                <Text style={{ color: moverPeriod === days ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                  {days}d
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {movers.length === 0 ? (
            <View style={styles.centered}>
              <Text style={{ color: colors.textSecondary }}>{t('prices.noMovers')}</Text>
            </View>
          ) : (
            <FlatList
              data={movers}
              keyExtractor={(item) => item.cardId}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(`/card/${item.cardId}`)}
                  activeOpacity={0.7}
                >
                  {item.imageSmall ? (
                    <Image source={{ uri: item.imageSmall }} style={styles.thumb} resizeMode="contain" />
                  ) : (
                    <View style={[styles.thumb, { backgroundColor: colors.border, borderRadius: 4 }]} />
                  )}
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                      {item.cardName || item.cardId}
                    </Text>
                    <Text style={[styles.set, { color: colors.textSecondary }]}>
                      {formatPrice(item.previousPrice)} → {formatPrice(item.currentPrice)}
                    </Text>
                  </View>
                  <View style={styles.changeBox}>
                    <FontAwesome
                      name={item.changePct >= 0 ? 'arrow-up' : 'arrow-down'}
                      size={10}
                      color={item.changePct >= 0 ? colors.success : colors.danger}
                    />
                    <Text style={[styles.changePct, { color: item.changePct >= 0 ? colors.success : colors.danger }]}>
                      {item.changePct >= 0 ? '+' : ''}{item.changePct.toFixed(1)}%
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )}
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },
  tabRow: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 12,
    gap: 16,
  },
  tab: {
    paddingBottom: 8,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButton: {
    marginTop: 12,
    padding: 8,
  },
  list: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  rank: {
    fontSize: 12,
    fontWeight: '600',
    width: 30,
    textAlign: 'center',
  },
  thumb: {
    width: 40,
    height: 56,
    borderRadius: 4,
    marginRight: 10,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  set: {
    fontSize: 11,
    marginTop: 2,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  changeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  changePct: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
