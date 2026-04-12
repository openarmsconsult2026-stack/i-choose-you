import { useEffect, useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  View,
  Text,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { getCard } from '@/lib/api';
import { getCachedCard, cacheCard } from '@/lib/price-cache';
import { PokemonCard, CardCondition, CONDITION_LABELS } from '@/types/card';
import { useCollectionContext } from '@/contexts/CollectionContext';
import { usePriceHistory } from '@/hooks/usePriceHistory';
import { usePriceAlerts } from '@/hooks/usePriceAlerts';
import PriceHistoryChart from '@/components/PriceHistoryChart';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

function formatPrice(price: number | null | undefined): string {
  if (price == null) return '—';
  return `$${price.toFixed(2)}`;
}

function PriceBox({
  label,
  value,
  highlight,
  colors,
}: {
  label: string;
  value: number | null | undefined;
  highlight?: boolean;
  colors: typeof Colors.light;
}) {
  return (
    <View style={[styles.priceBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.priceBoxLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        style={[
          styles.priceBoxValue,
          { color: highlight ? colors.success : colors.text },
        ]}
      >
        {formatPrice(value)}
      </Text>
    </View>
  );
}

const CONDITIONS: CardCondition[] = [
  'mint',
  'near_mint',
  'lightly_played',
  'moderately_played',
  'heavily_played',
  'damaged',
];

export default function CardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<PokemonCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCondition, setSelectedCondition] = useState<CardCondition>('near_mint');
  const [showConditionPicker, setShowConditionPicker] = useState(false);
  const [chartDays, setChartDays] = useState(30);
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { addCard, removeCard, isInCollection, getItemForCard } = useCollectionContext();
  const { data: priceHistory } = usePriceHistory(id ?? '', chartDays);
  const { getAlertForCard, createAlert, deleteAlert } = usePriceAlerts();

  const existingItem = card ? getItemForCard(card.id) : null;
  const inCollection = card ? isInCollection(card.id) : false;

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);

      const cached = await getCachedCard(id);
      if (cached) {
        setCard(cached);
        setLoading(false);
      }

      try {
        const fresh = await getCard(id);
        setCard(fresh);
        cacheCard(fresh);
      } catch {
        if (!cached) {
          setError('Failed to load card. Check your connection.');
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleAddToCollection = async () => {
    if (!card) return;
    await addCard(card, selectedCondition, 1, null);
    Alert.alert('Added!', `${card.name} added to your collection.`);
  };

  const handleRemoveFromCollection = async () => {
    if (!existingItem) return;
    Alert.alert(
      'Remove Card',
      `Remove ${card?.name} from your collection?`,
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => removeCard(existingItem.id),
        },
      ],
    );
  };

  if (loading && !card) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (error && !card) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.danger }}>{error}</Text>
      </View>
    );
  }

  if (!card) return null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Card Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: card.imageLarge }}
          style={styles.cardImage}
          resizeMode="contain"
        />
      </View>

      {/* Card Info */}
      <View style={[styles.infoSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardName, { color: colors.text }]}>{card.name}</Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('card.set')}</Text>
          <Text style={[styles.metaValue, { color: colors.text }]}>{card.setName}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('card.number')}</Text>
          <Text style={[styles.metaValue, { color: colors.text }]}>{card.number}</Text>
        </View>
        {card.rarity && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('card.rarity')}</Text>
            <Text style={[styles.metaValue, { color: Colors.accent }]}>{card.rarity}</Text>
          </View>
        )}
        {card.types.length > 0 && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('card.type')}</Text>
            <Text style={[styles.metaValue, { color: colors.text }]}>{card.types.join(', ')}</Text>
          </View>
        )}
        {card.hp && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('card.hp')}</Text>
            <Text style={[styles.metaValue, { color: colors.text }]}>{card.hp}</Text>
          </View>
        )}
      </View>

      {/* Prices */}
      {card.prices ? (
        <View style={styles.pricesSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>TCGPlayer Prices</Text>
          <View style={styles.priceGrid}>
            <PriceBox label={t('card.market')} value={card.prices.market} highlight colors={colors} />
            <PriceBox label={t('card.low')} value={card.prices.low} colors={colors} />
            <PriceBox label={t('card.mid')} value={card.prices.mid} colors={colors} />
            <PriceBox label={t('card.high')} value={card.prices.high} colors={colors} />
          </View>
        </View>
      ) : (
        <View style={styles.pricesSection}>
          <Text style={[styles.noPrice, { color: colors.textSecondary }]}>{t('card.noPrice')}</Text>
        </View>
      )}

      {/* Price History Chart */}
      <View style={{ marginHorizontal: 16 }}>
        <PriceHistoryChart
          data={priceHistory}
          onPeriodChange={setChartDays}
          activePeriod={chartDays}
        />
      </View>

      {/* Price Alert */}
      {card && (
        <View style={{ marginHorizontal: 16, marginTop: 8 }}>
          {(() => {
            const existingAlert = getAlertForCard(card.id);
            if (existingAlert) {
              return (
                <View style={[styles.alertBadge, { backgroundColor: Colors.accent + '20', borderColor: Colors.accent }]}>
                  <View style={styles.alertRow}>
                    <FontAwesome name="bell" size={14} color={Colors.accentDark} />
                    <Text style={[styles.alertText, { color: Colors.accentDark }]}>
                      {t('prices.alertActive', { pct: existingAlert.thresholdPct })}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => deleteAlert(existingAlert.id)}>
                    <Text style={{ color: colors.danger, fontSize: 13 }}>{t('common.delete')}</Text>
                  </TouchableOpacity>
                </View>
              );
            }
            return (
              <TouchableOpacity
                style={[styles.alertButton, { borderColor: Colors.accent }]}
                onPress={() => {
                  createAlert(card.id, card.name);
                  Alert.alert(t('prices.alertCreated'), t('prices.alertCreatedDesc'));
                }}
              >
                <FontAwesome name="bell-o" size={14} color={Colors.accentDark} />
                <Text style={[styles.alertButtonText, { color: Colors.accentDark }]}>
                  {t('prices.setAlert')}
                </Text>
              </TouchableOpacity>
            );
          })()}
        </View>
      )}

      {/* Collection Status */}
      {inCollection && existingItem && (
        <View style={[styles.collectionBadge, { backgroundColor: colors.success + '20', borderColor: colors.success }]}>
          <Text style={[styles.collectionBadgeText, { color: colors.success }]}>
            In your collection: {existingItem.quantity}x ({CONDITION_LABELS[existingItem.condition]})
          </Text>
        </View>
      )}

      {/* Condition Picker */}
      {!inCollection && (
        <View style={styles.conditionSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('card.condition')}</Text>
          <TouchableOpacity
            style={[styles.conditionButton, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => setShowConditionPicker(!showConditionPicker)}
          >
            <Text style={[styles.conditionButtonText, { color: colors.text }]}>
              {CONDITION_LABELS[selectedCondition]}
            </Text>
            <Text style={{ color: colors.textSecondary }}>{showConditionPicker ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {showConditionPicker && (
            <View style={[styles.conditionList, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {CONDITIONS.map(cond => (
                <TouchableOpacity
                  key={cond}
                  style={[
                    styles.conditionOption,
                    selectedCondition === cond && { backgroundColor: Colors.primary + '15' },
                  ]}
                  onPress={() => {
                    setSelectedCondition(cond);
                    setShowConditionPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.conditionOptionText,
                      { color: selectedCondition === cond ? Colors.primary : colors.text },
                    ]}
                  >
                    {CONDITION_LABELS[cond]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        {card.tcgplayerUrl && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: Colors.primary }]}
            onPress={() => Linking.openURL(card.tcgplayerUrl!)}
          >
            <Text style={styles.buttonText}>{t('card.viewOnTcgplayer')}</Text>
          </TouchableOpacity>
        )}

        {inCollection ? (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.danger }]}
            onPress={handleRemoveFromCollection}
          >
            <Text style={styles.buttonText}>{t('card.removeFromCollection')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.success }]}
            onPress={handleAddToCollection}
          >
            <Text style={styles.buttonText}>{t('card.addToCollection')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  cardImage: {
    width: 280,
    height: 390,
    borderRadius: 12,
  },
  infoSection: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  metaLabel: {
    fontSize: 14,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  pricesSection: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  priceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  priceBox: {
    flex: 1,
    minWidth: '45%',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  priceBoxLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  priceBoxValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  noPrice: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  collectionBadge: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  collectionBadgeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  conditionSection: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  conditionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  conditionButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  conditionList: {
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  conditionOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  conditionOptionText: {
    fontSize: 14,
  },
  actions: {
    marginHorizontal: 16,
    marginTop: 20,
    gap: 10,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  alertBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '600',
  },
  alertButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
