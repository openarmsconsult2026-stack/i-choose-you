import { useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
  Alert,
  TextInput,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { setLanguage } from '@/i18n';
import { useAuthContext } from '@/contexts/AuthContext';
import { useCollectionContext } from '@/contexts/CollectionContext';
import { useFriends } from '@/hooks/useFriends';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const currentLang = i18n.language;
  const { user, signOut } = useAuthContext();
  const { totalValue, totalCards, syncing } = useCollectionContext();
  const {
    friends,
    pendingRequests,
    myFriendCode,
    sendRequest,
    acceptRequest,
    rejectRequest,
    removeFriend,
  } = useFriends();
  const router = useRouter();

  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [sending, setSending] = useState(false);

  const toggleLanguage = () => {
    const next = currentLang === 'en' ? 'es' : 'en';
    setLanguage(next);
  };

  const handleSignOut = () => {
    Alert.alert(
      t('profile.signOut'),
      t('profile.signOutConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('profile.signOut'), style: 'destructive', onPress: signOut },
      ],
    );
  };

  const handleCopyCode = async () => {
    if (myFriendCode) {
      await Clipboard.setStringAsync(myFriendCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const handleSendRequest = async () => {
    if (!friendCodeInput.trim()) return;
    setSending(true);
    const { error } = await sendRequest(friendCodeInput);
    setSending(false);

    if (error) {
      Alert.alert('Error', error);
    } else {
      setFriendCodeInput('');
      Alert.alert(t('friends.requestSent'), t('friends.requestSentDesc'));
    }
  };

  const handleAccept = (id: string) => acceptRequest(id);

  const handleReject = (id: string) => rejectRequest(id);

  const handleRemoveFriend = (friendshipId: string, name: string) => {
    Alert.alert(
      t('friends.removeFriend'),
      t('friends.removeFriendConfirm', { name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => removeFriend(friendshipId),
        },
      ],
    );
  };

  const getFriendDisplayName = (friend: { username: string | null; displayName: string | null; friendCode: string }) =>
    friend.displayName || friend.username || friend.friendCode;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.text }]}>{t('profile.title')}</Text>

        {/* Account Info */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.avatarRow}>
            <View style={[styles.avatar, { backgroundColor: Colors.primary + '20' }]}>
              <FontAwesome name="user" size={24} color={Colors.primary} />
            </View>
            <View style={styles.accountInfo}>
              <Text style={[styles.email, { color: colors.text }]} numberOfLines={1}>
                {user?.email ?? '—'}
              </Text>
              {syncing && (
                <Text style={[styles.syncStatus, { color: Colors.accent }]}>
                  {t('profile.syncing')}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Collection Stats */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('profile.stats')}</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.success }]}>
                ${totalValue.toFixed(2)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t('collection.totalValue')}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{totalCards}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t('collection.totalCards')}
              </Text>
            </View>
          </View>
        </View>

        {/* Friend Code */}
        {myFriendCode && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('friends.myCode')}</Text>
            <TouchableOpacity style={styles.friendCodeRow} onPress={handleCopyCode}>
              <Text style={[styles.friendCode, { color: Colors.primary }]}>{myFriendCode}</Text>
              <View style={[styles.copyBadge, { backgroundColor: codeCopied ? colors.success : Colors.primary + '15' }]}>
                <FontAwesome
                  name={codeCopied ? 'check' : 'copy'}
                  size={14}
                  color={codeCopied ? '#fff' : Colors.primary}
                />
                {codeCopied && (
                  <Text style={styles.copiedText}>{t('friends.codeCopied')}</Text>
                )}
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Add Friend */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('friends.addFriend')}</Text>
          <View style={styles.addFriendRow}>
            <TextInput
              style={[styles.friendInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
              placeholder={t('friends.addFriendPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              value={friendCodeInput}
              onChangeText={setFriendCodeInput}
              autoCapitalize="characters"
              maxLength={6}
            />
            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: Colors.primary, opacity: sending || !friendCodeInput.trim() ? 0.5 : 1 }]}
              onPress={handleSendRequest}
              disabled={sending || !friendCodeInput.trim()}
            >
              <Text style={styles.sendButtonText}>{t('friends.sendRequest')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pending Requests */}
        {pendingRequests.filter(r => r.isIncoming).length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: Colors.accent }]}>
              {t('friends.pendingRequests')} ({pendingRequests.filter(r => r.isIncoming).length})
            </Text>
            {pendingRequests.filter(r => r.isIncoming).map(req => (
              <View key={req.id} style={[styles.requestRow, { borderBottomColor: colors.border }]}>
                <View style={styles.requestInfo}>
                  <FontAwesome name="user-circle" size={20} color={colors.textSecondary} />
                  <Text style={[styles.requestName, { color: colors.text }]}>
                    {getFriendDisplayName(req.friend)}
                  </Text>
                </View>
                <View style={styles.requestActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.success }]}
                    onPress={() => handleAccept(req.id)}
                  >
                    <FontAwesome name="check" size={14} color="#fff" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.danger }]}
                    onPress={() => handleReject(req.id)}
                  >
                    <FontAwesome name="times" size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Friends List */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('friends.title')} ({friends.length})
          </Text>
          {friends.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('friends.noFriends')}
            </Text>
          ) : (
            friends.map(f => (
              <TouchableOpacity
                key={f.id}
                style={[styles.friendRow, { borderBottomColor: colors.border }]}
                onPress={() => router.push(`/friend/${f.friendId}` as any)}
                onLongPress={() => handleRemoveFriend(f.id, getFriendDisplayName(f.friend))}
              >
                <View style={styles.friendInfo}>
                  <View style={[styles.friendAvatar, { backgroundColor: Colors.accent + '20' }]}>
                    <FontAwesome name="user" size={16} color={Colors.accent} />
                  </View>
                  <Text style={[styles.friendName, { color: colors.text }]}>
                    {getFriendDisplayName(f.friend)}
                  </Text>
                </View>
                <FontAwesome name="chevron-right" size={14} color={colors.textSecondary} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Language Toggle */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.text }]}>{t('profile.language')}</Text>
            <TouchableOpacity
              style={[styles.langToggle, { backgroundColor: Colors.primary }]}
              onPress={toggleLanguage}
            >
              <Text style={styles.langText}>
                {currentLang === 'en' ? 'EN' : 'ES'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={[styles.signOutButton, { borderColor: colors.danger }]}
          onPress={handleSignOut}
        >
          <FontAwesome name="sign-out" size={16} color={colors.danger} />
          <Text style={[styles.signOutText, { color: colors.danger }]}>
            {t('profile.signOut')}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>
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
  section: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
    marginLeft: 12,
  },
  email: {
    fontSize: 16,
    fontWeight: '600',
  },
  syncStatus: {
    fontSize: 12,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 36,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
  },
  langToggle: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  langText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
  },
  // Friend Code
  friendCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  friendCode: {
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 4,
  },
  copyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  copiedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  // Add Friend
  addFriendRow: {
    flexDirection: 'row',
    gap: 8,
  },
  friendInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    letterSpacing: 2,
    fontWeight: '600',
  },
  sendButton: {
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  // Requests
  requestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  requestInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  requestName: {
    fontSize: 15,
    fontWeight: '500',
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Friends list
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 8,
  },
  friendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  friendAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendName: {
    fontSize: 15,
    fontWeight: '500',
  },
});
