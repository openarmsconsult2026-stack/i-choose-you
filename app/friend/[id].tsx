import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { useFriends, FriendCollection, FriendProfile } from '@/hooks/useFriends';
import { useCollectionContext } from '@/contexts/CollectionContext';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { CollectionItem } from '@/types/card';

export default function FriendCompareScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();

  const { friends, getFriendCollection } = useFriends();
  const { items: myItems, totalValue: myTotalValue, totalCards: myTotalCards } = useCollectionContext();

  const [friendData, setFriendData] = useState<FriendCollection | null>(null);
  const [loading, setLoading] = useState(true);

  const friendship = friends.find(f => f.friendId === id);
  const friendName = friendship
    ? friendship.friend.displayName || friendship.friend.username || friendship.friend.friendCode
    : '...';

  useEffect(() => {
    if (!id) return;
    (async () => {
      const data = await getFriendCollection(id);
      setFriendData(data);
      setLoading(false);
    })();
  }, [id, getFriendCollection]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  const myCardIds = new Set(myItems.map(i => i.cardId));
  const friendCardIds = new Set((friendData?.items ?? []).map(i => i.cardId));

  const sharedCards = myItems.filter(i => friendCardIds.has(i.cardId));
  const theyHaveOnly = (friendData?.items ?? []).filter(i => !myCardIds.has(i.cardId));
  const youHaveOnly = myItems.filter(i => !friendCardIds.has(i.cardId));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <FontAwesome name="chevron-left" size={18} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('friends.vsTitle')} {friendName}
          </Text>
        </View>

        {/* Value Comparison */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.compareRow}>
            <View style={styles.compareCol}>
              <Text style={[styles.compareLabel, { color: colors.textSecondary }]}>{t('friends.you')}</Text>
              <Text style={[styles.compareValue, { color: colors.success }]}>
                ${myTotalValue.toFixed(2)}
              </Text>
              <Text style={[styles.compareSubtext, { color: colors.textSecondary }]}>
                {myTotalCards} {t('friends.cards')}
              </Text>
            </View>
            <View style={[styles.vsDivider, { backgroundColor: colors.border }]}>
              <Text style={[styles.vsText, { color: colors.textSecondary }]}>VS</Text>
            </View>
            <View style={styles.compareCol}>
              <Text style={[styles.compareLabel, { color: colors.textSecondary }]}>{friendName}</Text>
              <Text style={[styles.compareValue, { color: Colors.accent }]}>
                ${(friendData?.totalValue ?? 0).toFixed(2)}
              </Text>
              <Text style={[styles.compareSubtext, { color: colors.textSecondary }]}>
                {friendData?.totalCards ?? 0} {t('friends.cards')}
              </Text>
            </View>
          </View>
        </View>

        {/* Shared Cards */}
        <CardSection
          title={`${t('friends.sharedCards')} (${sharedCards.length})`}
          items={sharedCards}
          colors={colors}
          icon="exchange"
          iconColor={Colors.primary}
        />

        {/* They Have (You Don't) */}
        <CardSection
          title={`${t('friends.theyHave')} (${theyHaveOnly.length})`}
          items={theyHaveOnly}
          colors={colors}
          icon="arrow-left"
          iconColor={Colors.accent}
        />

        {/* You Have (They Don't) */}
        <CardSection
          title={`${t('friends.youHave')} (${youHaveOnly.length})`}
          items={youHaveOnly}
          colors={colors}
          icon="arrow-right"
          iconColor={colors.success}
        />

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function CardSection({
  title,
  items,
  colors,
  icon,
  iconColor,
}: {
  title: string;
  items: CollectionItem[];
  colors: typeof Colors.light;
  icon: string;
  iconColor: string;
}) {
  if (items.length === 0) return null;

  return (
    <View style={[sectionStyles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={sectionStyles.titleRow}>
        <FontAwesome name={icon as any} size={14} color={iconColor} />
        <Text style={[sectionStyles.title, { color: colors.text }]}>{title}</Text>
      </View>
      <View style={sectionStyles.grid}>
        {items.slice(0, 12).map(item => (
          <View key={item.id} style={sectionStyles.cardItem}>
            <Image source={{ uri: item.card.imageSmall }} style={sectionStyles.cardImage} />
            <Text style={[sectionStyles.cardName, { color: colors.text }]} numberOfLines={1}>
              {item.card.name}
            </Text>
            <Text style={[sectionStyles.cardPrice, { color: colors.success }]}>
              ${(item.card.prices?.market ?? 0).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>
      {items.length > 12 && (
        <Text style={[sectionStyles.moreText, { color: colors.textSecondary }]}>
          +{items.length - 12} more
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  backBtn: {
    padding: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
  },
  section: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compareCol: {
    flex: 1,
    alignItems: 'center',
  },
  compareLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  compareValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  compareSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
  vsDivider: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  vsText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
});

const sectionStyles = StyleSheet.create({
  section: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardItem: {
    width: '30%',
    alignItems: 'center',
  },
  cardImage: {
    width: 72,
    height: 100,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  cardName: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  cardPrice: {
    fontSize: 11,
    fontWeight: '600',
  },
  moreText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
});
