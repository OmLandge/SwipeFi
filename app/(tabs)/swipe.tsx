import React, { useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Image, StatusBar } from 'react-native';
import { BlurView } from 'expo-blur';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTradeCards, type TradeCard } from '../../hooks/useTradeCards';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';
import { useWallet } from '../../contexts/WalletContext';
import { useRiskAgent } from '../../hooks/useRiskAgent';

const { width, height } = Dimensions.get('window');
const CARD_HEIGHT = height * 0.65;

// How far user must drag horizontally before it counts as ACCEPT/REJECT
const HORIZONTAL_THRESHOLD = 120;
// How far user must drag upward before it counts as SKIP (negative = up)
const VERTICAL_THRESHOLD = -80;

type Decision = 'ACCEPT' | 'REJECT' | 'SKIP';

type SwipeCardProps = {
  card: TradeCard;
  index: number;
  isTop: boolean;
  onDecision: (decision: Decision, card: TradeCard) => void;
};

// Random trading card images
const TRADING_IMAGES = [
  'https://cdn.dribbble.com/userupload/37628354/file/original-6233112139a88d7d43c5bfa3fd577b76.png',
  'https://cdn.dribbble.com/userupload/38507919/file/original-e3f89c0e0f407a8acd3d9f8892c38207.jpeg',
  'https://cdn.dribbble.com/userupload/16886635/file/original-a43906e8a7a3c2048b1894abbadd2caf.png',
  'https://cdn.dribbble.com/userupload/34783627/file/original-49d5fdf2843dd7658ba96f4581e2aea5.png',
  'https://cdn.dribbble.com/userupload/34169468/file/original-84036d33b561a42b3199e66dbf6098fb.jpg',
];

// Global tracker for last used image to prevent immediate repetition
let lastUsedImageIndex: number | null = null;

function getRandomTradingImageNoRepeat(): string {
  let randomIndex: number;
  
  do {
    randomIndex = Math.floor(Math.random() * TRADING_IMAGES.length);
  } while (randomIndex === lastUsedImageIndex && TRADING_IMAGES.length > 1);
  
  lastUsedImageIndex = randomIndex;
  return TRADING_IMAGES[randomIndex];
}

const ACTION_COLORS: Record<string, { bg: string; text: string }> = {
  buy:   { bg: '#16a34a', text: '#dcfce7' },
  sell:  { bg: '#dc2626', text: '#fee2e2' },
  long:  { bg: '#2563eb', text: '#dbeafe' },
  short: { bg: '#9333ea', text: '#f3e8ff' },
};

function getActionStyle(action: string) {
  return ACTION_COLORS[action.toLowerCase()] ?? { bg: '#4b5563', text: '#f9fafb' };
}

// Smooth snap-back spring — no jitter, no excessive bounce
const SNAP_SPRING = { damping: 22, stiffness: 220, mass: 0.8 };

function SwipeCard({ card, index, isTop, onDecision }: SwipeCardProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  // FIX 1: Use the pre-assigned image from the card data
  const imageUri = card.imageUri || getRandomTradingImageNoRepeat();

  const triggerLightHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const triggerDecisionHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const handleDecision = useCallback(
    (decision: Decision) => {
      if (decision === 'ACCEPT' || decision === 'REJECT') {
        triggerDecisionHaptic();
      }
      onDecision(decision, card);
    },
    [card, onDecision, triggerDecisionHaptic],
  );

  const panGesture = Gesture.Pan()
    .enabled(isTop)
    .onBegin(() => {
      runOnJS(triggerLightHaptic)();
    })
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd((event) => {
      const dx = event.translationX;
      const dy = event.translationY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      // FIX 2: Upward SKIP — vertical must dominate AND exceed threshold
      if (dy < VERTICAL_THRESHOLD && absDy > absDx) {
        translateY.value = withTiming(-height * 1.2, { duration: 280 }, () => {
          runOnJS(handleDecision)('SKIP');
        });
        return;
      }

      // FIX 3: Horizontal decision — only fires when threshold is genuinely met
      if (absDx >= HORIZONTAL_THRESHOLD) {
        const direction = dx > 0 ? 1 : -1;
        const decision: Decision = direction > 0 ? 'ACCEPT' : 'REJECT';
        translateX.value = withTiming(direction * width * 1.5, { duration: 260 });
        translateY.value = withTiming(dy * 0.4, { duration: 260 }, () => {
          runOnJS(handleDecision)(decision);
        });
        return;
      }

      // FIX 4: Partial drag → smooth snap back, zero decision fired
      translateX.value = withSpring(0, SNAP_SPRING);
      translateY.value = withSpring(0, SNAP_SPRING);
    });

  const animatedStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-width, 0, width],
      [-15, 0, 15],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      Math.abs(translateX.value),
      [0, HORIZONTAL_THRESHOLD * 1.5],
      [1, 1.04],
      Extrapolation.CLAMP,
    );
    const baseOffsetY = index * 12;

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value + baseOffsetY },
        { rotate: `${rotate}deg` },
        { scale },
      ],
    };
  });

  // Stamp labels fade in once drag exceeds 30% of threshold
  const acceptOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [HORIZONTAL_THRESHOLD * 0.3, HORIZONTAL_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));
  const rejectOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-HORIZONTAL_THRESHOLD * 0.3, -HORIZONTAL_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const actionStyle = getActionStyle(card.action);

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.card, animatedStyle]}>
        {/* Background — stable image, no flicker on re-render */}
        <Image source={{ uri: imageUri }} style={styles.cardBg} resizeMode="cover" />

        <LinearGradient
          colors={['rgba(0,0,0,0.6)', 'transparent']}
          style={styles.topFade}
          pointerEvents="none"
        />
        <LinearGradient
          colors={['transparent', 'rgba(8,8,16,0.93)', 'rgba(8,8,16,1)']}
          style={styles.bottomFade}
          pointerEvents="none"
        />

        {/* ACCEPT stamp */}
        <Animated.View style={[styles.swipeLabel, styles.acceptLabel, acceptOpacity]}>
          <Text style={styles.acceptLabelText}>TRADE ✓</Text>
        </Animated.View>

        {/* REJECT stamp */}
        <Animated.View style={[styles.swipeLabel, styles.rejectLabel, rejectOpacity]}>
          <Text style={styles.rejectLabelText}>PASS ✕</Text>
        </Animated.View>

        {/* Top row */}
        <View style={styles.topRow}>
          <BlurView intensity={50} tint="dark" style={styles.symbolPill}>
            <Text style={styles.symbolText}>{card.symbol}</Text>
          </BlurView>
          <View style={[styles.actionBadge, { backgroundColor: actionStyle.bg }]}>
            <Text style={[styles.actionText, { color: actionStyle.text }]}>
              {card.action.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Bottom info */}
        <View style={styles.infoBlock}>
          <Text style={styles.amountText}>
            {card.amount.toFixed(2)}{' '}
            <Text style={styles.usdcLabel}>USDC</Text>
          </Text>

          <View style={styles.tpSlRow}>
            <View style={styles.tpPill}>
              <Text style={styles.tpLabel}>TP</Text>
              <Text style={styles.tpValue}>+{Math.round(card.tp * 100)}%</Text>
            </View>
            <View style={styles.slPill}>
              <Text style={styles.slLabel}>SL</Text>
              <Text style={styles.slValue}>-{Math.round(card.sl * 100)}%</Text>
            </View>
          </View>

          {card.description ? (
            <Text style={styles.description} numberOfLines={3}>
              {card.description}
            </Text>
          ) : null}

          <Text style={styles.hint}>← Pass  ·  ↑ Skip  ·  Trade →</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

export default function SwipeScreen() {
  const { cards, removeCard, skipCard, remainingCount } = useTradeCards();
  const { executeTrade, portfolio } = useSimPortfolio();
  const { isRealMode, balance } = useWallet();
  const riskAgent = useRiskAgent();
  const insets = useSafeAreaInsets();

  const handleDecision = useCallback(
    (decision: Decision, card: TradeCard) => {
      if (decision === 'ACCEPT') {
        if (isRealMode) {
          if (card.amount > 2) {
            console.log('Trade amount exceeds 2 USDC limit for real mode');
            return;
          }
          if (balance < card.amount) {
            console.log('Insufficient balance for this trade');
            return;
          }
        }
        removeCard(card.id);
        executeTrade(card);
      } else if (decision === 'REJECT') {
        removeCard(card.id);
      } else {
        skipCard(card.id);
      }
    },
    [executeTrade, removeCard, skipCard, isRealMode, balance],
  );

  const visible = cards.slice(0, 3);
  const showRealModeWarning = isRealMode && (balance < 100 || portfolio.consecutiveLosses >= 3);
  const showLowCardsWarning = remainingCount <= 3;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {riskAgent.status !== 'safe' && (
        <View style={[
          styles.riskBanner,
          riskAgent.status === 'danger' ? styles.dangerBanner : styles.warningBanner,
        ]}>
          <Text style={[
            styles.riskText,
            riskAgent.status === 'danger' ? styles.dangerText : styles.warningText,
          ]}>
            {riskAgent.message}
          </Text>
          {riskAgent.action && (
            <Text style={styles.riskAction}>
              {riskAgent.action === 'PAUSE_REAL' ? '→ SIM MODE' :
               riskAgent.action === 'REDUCE_SIZE' ? '→ SMALLER SIZES' :
               riskAgent.action === 'DIVERSIFY' ? '→ DIVERSIFY' : '→ ACTIVE TRADING'}
            </Text>
          )}
        </View>
      )}

      {showRealModeWarning && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            {balance < 100
              ? '⚠️ Low balance — real mode trades limited'
              : '⚠️ 3 consecutive losses — consider sim mode'}
          </Text>
        </View>
      )}

      <Text style={styles.swipeHintTop}>{'<< Swipe to trade or pass >>'}</Text>

      <View style={styles.cardStack}>
        {visible
          .map((card, idx) => ({ card, idx }))
          .reverse()
          .map(({ card, idx }) => (
            <SwipeCard
              key={card.id}
              card={card}
              index={idx}
              isTop={idx === 0}
              onDecision={handleDecision}
            />
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    alignItems: 'center',
    paddingTop: 16,
  },
  riskBanner: {
    width: width - 32,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 1000,
  },
  dangerBanner: {
    backgroundColor: '#991b1b',
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  warningBanner: {
    backgroundColor: '#78350f',
    borderWidth: 1,
    borderColor: '#f59e0b',
    width: width - 32,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 8,
    alignItems: 'center',
  },
  warningText: {
    color: '#fef3c7',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  riskText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f9fafb',
    flex: 1,
  },
  dangerText: { color: '#fca5a5' },
  riskAction: {
    fontSize: 11,
    fontWeight: '700',
    color: '#e5e7eb',
    marginLeft: 8,
  },
  cardsCounter: {
    backgroundColor: '#111118',
    width: width - 32,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e1e2e',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardsCountText: { color: '#f9fafb', fontSize: 13, fontWeight: '600' },
  lowCardsText: { color: '#22c55e', fontSize: 11, marginTop: 3, fontStyle: 'italic' },
  swipeHintTop: {
    color: '#4b5563',
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 12,
    fontWeight: '500',
  },
  cardStack: {
    flex: 1,
    width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    width: width * 0.88,
    height: CARD_HEIGHT,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 12,
    backgroundColor: '#111',
  },
  cardBg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  topFade: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 130,
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: CARD_HEIGHT * 0.65,
  },
  swipeLabel: {
    position: 'absolute',
    top: 36,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 3,
    zIndex: 10,
  },
  acceptLabel: {
    right: 20,
    borderColor: '#22c55e',
    backgroundColor: 'rgba(22,163,74,0.15)',
    transform: [{ rotate: '12deg' }],
  },
  rejectLabel: {
    left: 20,
    borderColor: '#ef4444',
    backgroundColor: 'rgba(239,68,68,0.15)',
    transform: [{ rotate: '-12deg' }],
  },
  acceptLabelText: {
    color: '#22c55e',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 1.5,
  },
  rejectLabelText: {
    color: '#ef4444',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 1.5,
  },
  topRow: {
    position: 'absolute',
    top: 18,
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  symbolPill: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  symbolText: {
    color: '#f9fafb',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 1,
  },
  actionBadge: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  actionText: {
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1,
  },
  infoBlock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 24,
    zIndex: 5,
  },
  amountText: {
    color: '#f9fafb',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  usdcLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9ca3af',
  },
  tpSlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  tpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(22,163,74,0.18)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(22,163,74,0.4)',
  },
  slPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239,68,68,0.18)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  tpLabel: { color: '#6ee7b7', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  tpValue: { color: '#34d399', fontSize: 14, fontWeight: '800' },
  slLabel: { color: '#fca5a5', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  slValue: { color: '#f87171', fontSize: 14, fontWeight: '800' },
  description: {
    color: '#d1d5db',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  hint: {
    color: '#4b5563',
    fontSize: 11,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});