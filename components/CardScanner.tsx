import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { searchCards } from '@/lib/api';
import { identifyCard } from '@/lib/card-recognition';
import { PokemonCard } from '@/types/card';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

interface CardScannerProps {
  visible: boolean;
  onClose: () => void;
  onCardFound: (card: PokemonCard) => void;
}

export default function CardScanner({
  visible,
  onClose,
  onCardFound,
}: CardScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [cardName, setCardName] = useState('');
  const [identifying, setIdentifying] = useState(false);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PokemonCard[]>([]);
  const cameraRef = useRef<CameraView>(null);
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    try {
      const result = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (result) {
        setPhoto(result.uri);
        // Auto-identify the card using AI vision
        setIdentifying(true);
        const name = await identifyCard(result.uri);
        setIdentifying(false);
        if (name) {
          setCardName(name);
          // Auto-search with the identified name
          setSearching(true);
          try {
            const { cards } = await searchCards(name);
            setResults(cards);
            if (cards.length === 0) {
              Alert.alert(t('scanner.noMatch'), t('scanner.tryAgain'));
            }
          } catch {
            Alert.alert(t('common.error'), t('search.error'));
          } finally {
            setSearching(false);
          }
        }
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const handleSearch = async () => {
    if (!cardName.trim()) return;
    setSearching(true);
    try {
      const { cards } = await searchCards(cardName.trim());
      setResults(cards);
      if (cards.length === 0) {
        Alert.alert(t('scanner.noMatch'), t('scanner.tryAgain'));
      }
    } catch {
      Alert.alert(t('common.error'), t('search.error'));
    } finally {
      setSearching(false);
    }
  };

  const handleSelectCard = (card: PokemonCard) => {
    onCardFound(card);
    handleReset();
    onClose();
    router.push(`/card/${card.id}`);
  };

  const handleReset = () => {
    setPhoto(null);
    setCardName('');
    setResults([]);
    setIdentifying(false);
    setSearching(false);
  };

  const handleRetake = () => {
    setPhoto(null);
    setResults([]);
  };

  if (!visible) return null;

  // Permission not granted yet
  if (!permission?.granted) {
    return (
      <Modal visible={visible} animationType="slide">
        <View
          style={[
            styles.permissionContainer,
            { backgroundColor: colors.background },
          ]}
        >
          <FontAwesome name="camera" size={48} color={colors.textSecondary} />
          <Text style={[styles.permissionTitle, { color: colors.text }]}>
            {t('scanner.permissionTitle')}
          </Text>
          <Text
            style={[styles.permissionText, { color: colors.textSecondary }]}
          >
            {t('scanner.permissionText')}
          </Text>
          <TouchableOpacity
            style={[
              styles.permissionButton,
              { backgroundColor: Colors.primary },
            ]}
            onPress={requestPermission}
          >
            <Text style={styles.buttonText}>
              {t('scanner.grantPermission')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelLink} onPress={onClose}>
            <Text style={{ color: colors.textSecondary }}>
              {t('common.cancel')}
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              handleReset();
              onClose();
            }}
            style={styles.closeButton}
          >
            <FontAwesome name="times" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('scanner.title')}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        {!photo ? (
          /* Camera View */
          <>
            <View style={styles.cameraContainer}>
              <CameraView ref={cameraRef} style={styles.camera} facing="back">
                {/* Card overlay guide */}
                <View style={styles.overlay}>
                  <View style={styles.cardGuide}>
                    <View style={[styles.corner, styles.topLeft]} />
                    <View style={[styles.corner, styles.topRight]} />
                    <View style={[styles.corner, styles.bottomLeft]} />
                    <View style={[styles.corner, styles.bottomRight]} />
                  </View>
                  <Text style={styles.guideText}>{t('scanner.alignCard')}</Text>
                </View>
              </CameraView>
            </View>

            {/* Capture Button */}
            <View style={styles.captureRow}>
              <TouchableOpacity
                style={styles.captureButton}
                onPress={handleCapture}
              >
                <View style={styles.captureInner} />
              </TouchableOpacity>
            </View>

            {/* Manual search fallback */}
            <TouchableOpacity
              style={styles.manualLink}
              onPress={() => {
                handleReset();
                onClose();
              }}
            >
              <Text style={{ color: Colors.primary, fontSize: 14 }}>
                {t('scanner.searchManually')}
              </Text>
            </TouchableOpacity>
          </>
        ) : results.length > 0 ? (
          /* Results list */
          <>
            <Text style={[styles.resultLabel, { color: colors.text }]}>
              {t('scanner.selectMatch')}
            </Text>
            <View style={styles.resultsList}>
              {results.slice(0, 5).map((card) => (
                <TouchableOpacity
                  key={card.id}
                  style={[
                    styles.resultItem,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleSelectCard(card)}
                >
                  <Image
                    source={{ uri: card.imageSmall }}
                    style={styles.resultImage}
                    resizeMode="contain"
                  />
                  <View style={styles.resultInfo}>
                    <Text
                      style={[styles.resultName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {card.name}
                    </Text>
                    <Text
                      style={[
                        styles.resultSet,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {card.setName} · {card.rarity}
                    </Text>
                    {card.prices?.market && (
                      <Text
                        style={[styles.resultPrice, { color: colors.success }]}
                      >
                        ${card.prices.market.toFixed(2)}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.retakeButton, { borderColor: colors.border }]}
              onPress={handleRetake}
            >
              <Text style={{ color: Colors.primary }}>
                {t('scanner.retake')}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          /* Photo captured - identifying or manual input */
          <>
            <Image
              source={{ uri: photo }}
              style={styles.preview}
              resizeMode="contain"
            />
            {identifying || searching ? (
              /* AI is identifying the card or searching */
              <View style={styles.identifyingSection}>
                <ActivityIndicator color={Colors.primary} size="large" />
                <Text style={[styles.identifyingText, { color: colors.text }]}>
                  {identifying
                    ? t('scanner.identifying')
                    : t('scanner.searching')}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.retakeButton,
                    { borderColor: colors.border, marginTop: 20 },
                  ]}
                  onPress={handleRetake}
                >
                  <Text style={{ color: Colors.primary }}>
                    {t('common.cancel')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Manual input fallback (or AI didn't find anything) */
              <View style={styles.inputSection}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>
                  {cardName
                    ? t('scanner.confirmName')
                    : t('scanner.enterName')}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder={t('scanner.namePlaceholder')}
                  placeholderTextColor={colors.textSecondary}
                  value={cardName}
                  onChangeText={setCardName}
                  autoFocus
                  returnKeyType="search"
                  onSubmitEditing={handleSearch}
                />
                <View style={styles.inputActions}>
                  <TouchableOpacity
                    style={[
                      styles.searchButton,
                      {
                        backgroundColor: Colors.primary,
                        opacity: searching || !cardName.trim() ? 0.5 : 1,
                      },
                    ]}
                    onPress={handleSearch}
                    disabled={searching || !cardName.trim()}
                  >
                    {searching ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.buttonText}>
                        {t('scanner.findCard')}
                      </Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.retakeButton,
                      { borderColor: colors.border },
                    ]}
                    onPress={handleRetake}
                  >
                    <Text style={{ color: Colors.primary }}>
                      {t('scanner.retake')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  permissionText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  permissionButton: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  cancelLink: {
    marginTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 12,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardGuide: {
    width: 260,
    height: 364,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#FFFFFF',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  guideText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 16,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  captureRow: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  captureInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
  },
  manualLink: {
    alignItems: 'center',
    paddingBottom: 30,
  },
  preview: {
    width: '100%',
    height: 250,
    marginTop: 8,
  },
  identifyingSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
    flex: 1,
  },
  identifyingText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  inputSection: {
    paddingHorizontal: 16,
    marginTop: 16,
    flex: 1,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  inputActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  searchButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retakeButton: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resultLabel: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  resultsList: {
    paddingHorizontal: 16,
    flex: 1,
  },
  resultItem: {
    flexDirection: 'row',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    alignItems: 'center',
  },
  resultImage: {
    width: 48,
    height: 67,
    borderRadius: 4,
  },
  resultInfo: {
    flex: 1,
    marginLeft: 12,
  },
  resultName: {
    fontSize: 15,
    fontWeight: '600',
  },
  resultSet: {
    fontSize: 12,
    marginTop: 2,
  },
  resultPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
});
