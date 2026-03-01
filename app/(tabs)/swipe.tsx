import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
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
import { useTradeCards, type TradeCard } from '../../hooks/useTradeCards';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';
import { useWallet } from '../../contexts/WalletContext';
import { useRiskAgent } from '../../hooks/useRiskAgent';

const { width } = Dimensions.get('window');
const SWIPE_THRESHOLD = 100;

type Decision = 'ACCEPT' | 'REJECT' | 'SKIP';

type SwipeCardProps = {
  card: TradeCard;
  index: number;
  isTop: boolean;
  onDecision: (decision: Decision, card: TradeCard) => void;
};

function SwipeCard({ card, index, isTop, onDecision }: SwipeCardProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const triggerLightHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const triggerDecisionHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const handleDecision = useCallback(
    (decision: Decision) => {
      console.log(decision);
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
      const absDx = Math.abs(dx);

      if (absDx < SWIPE_THRESHOLD) {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        runOnJS(handleDecision)('SKIP');
        return;
      }

      const direction = dx > 0 ? 1 : -1;
      const decision: Decision = direction > 0 ? 'ACCEPT' : 'REJECT';

      translateX.value = withTiming(direction * width * 1.5, { duration: 220 });
      translateY.value = withTiming(event.translationY, { duration: 220 }, () => {
        runOnJS(handleDecision)(decision);
      });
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
      [0, SWIPE_THRESHOLD * 1.5],
      [1, 1.05],
      Extrapolation.CLAMP,
    );

    const baseOffsetY = index * 20;

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value + baseOffsetY },
        { rotate: `${rotate}deg` },
        { scale },
      ],
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.card, animatedStyle]}>
        <LinearGradient
          colors={['#4f46e5', '#7c3aed']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradient}
        >
          <Text style={styles.token}>{card.symbol}</Text>
          <Text style={styles.text}>
            {card.action.toUpperCase()} {card.amount.toFixed(2)} USDC
          </Text>
          <Text style={styles.text}>
            TP: +{Math.round(card.tp * 100)}% · SL: -{Math.round(card.sl * 100)}%
          </Text>
        </LinearGradient>
      </Animated.View>
    </GestureDetector>
  );
}

export default function SwipeScreen() {
  const { cards, removeCard, skipCard, remainingCount } = useTradeCards();
  const { executeTrade, portfolio } = useSimPortfolio();
  const { isRealMode, balance } = useWallet();
  const riskAgent = useRiskAgent();

  const handleDecision = useCallback(
    (decision: Decision, card: TradeCard) => {
      if (decision === 'ACCEPT') {
        // Check real mode restrictions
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

  // Check if real mode should show warnings
  const showRealModeWarning = isRealMode && (
    balance < 100 || 
    portfolio.consecutiveLosses >= 3
  );

  // Show low cards warning
  const showLowCardsWarning = remainingCount <= 3;

  return (
    <View style={styles.container}>
      {/* Risk Agent Status Banner */}
      {riskAgent.status !== 'safe' && (
        <View style={[
          styles.riskBanner,
          riskAgent.status === 'danger' ? styles.dangerBanner : styles.warningBanner
        ]}>
          <Text style={[
            styles.riskText,
            riskAgent.status === 'danger' ? styles.dangerText : styles.warningText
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
              ? '⚠️ Low balance - Real mode trades limited'
              : '⚠️ 3 consecutive losses - Consider sim mode'
            }
          </Text>
        </View>
      )}

      {/* Cards Counter */}
      <View style={styles.cardsCounter}>
        <Text style={styles.cardsCountText}>
          📋 {remainingCount} cards remaining
        </Text>
        {showLowCardsWarning && (
          <Text style={styles.lowCardsText}>
            🔄 Adding more cards soon...
          </Text>
        )}
      </View>
      
      {visible
        .map((card, idx) => ({
          card,
          idx,
        }))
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riskBanner: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    padding: 12,
    borderRadius: 8,
    zIndex: 1000,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dangerBanner: {
    backgroundColor: '#991b1b',
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  warningBanner: {
    backgroundColor: '#92400e',
    borderWidth: 1,
    borderColor: '#f59e0b',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  warningText: {
    color: '#fef3c7',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  cardsCounter: {
    backgroundColor: '#1a1a2e',
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    alignItems: 'center',
  },
  cardsCountText: {
    color: '#f9fafb',
    fontSize: 14,
    fontWeight: '600',
  },
  lowCardsText: {
    color: '#22c55e',
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  riskText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f9fafb',
    flex: 1,
  },
  dangerText: {
    color: '#fca5a5',
  },
  riskAction: {
    fontSize: 11,
    fontWeight: '700',
    color: '#e5e7eb',
    marginLeft: 8,
  },
  card: {
    position: 'absolute',
    width: width * 0.86,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 30,
    elevation: 10,
    overflow: 'hidden',
  },
  cardGradient: {
    padding: 20,
    backgroundColor: '#4f46e5',
  },
  token: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 8,
  },
  text: {
    fontSize: 14,
    color: '#e5e7eb',
    marginBottom: 4,
  },
});

