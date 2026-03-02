import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  Switch,
  Animated,
  StatusBar,
  TouchableOpacity,
  FlatList,
  Modal,
  Platform,
} from 'react-native';
import Animated2, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { LineChart } from 'react-native-chart-kit';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';
import { useWallet } from '../../contexts/WalletContext';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 64;
const CHART_HEIGHT = 160;

// ─── helpers ─────────────────────────────────────────────────────────────────

function usePulsingScale(deps: any[]) {
  const scale = useSharedValue(1);
  useEffect(() => {
    scale.value = withSpring(1.06, { damping: 15, stiffness: 400 });
    const t = setTimeout(() => {
      scale.value = withSpring(1, { damping: 15, stiffness: 400 });
    }, 300);
    return () => clearTimeout(t);
  }, deps);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

function formatCurrency(value: number) {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

function streakEmojis(streak: number) {
  if (streak >= 7) return '🔥🔥🔥🔥🔥🔥🔥';
  if (streak >= 3) return '🔥🔥🔥';
  if (streak >= 1) return '🔥';
  return '—';
}

function streakIcons(streak: number) {
  if (streak >= 7) return '💥💥💥';
  if (streak >= 3) return '🔥🔥🔥';
  if (streak >= 1) return '🔥';
  return '—';
}

function timeAgo(iso: string) {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1)  return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24)   return `${diffH}h ago`;
  return `${Math.floor(diffH / 24)}d ago`;
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

type StatCardProps = {
  label: string;
  value: string;
  sub: string;
  accent?: string;
  animStyle?: any;
  iconName: string;
};

function StatCard({ label, value, sub, accent = '#f9fafb', animStyle, iconName }: StatCardProps) {
  return (
    <View style={statCardStyles.card}>
      <View style={statCardStyles.iconRow}>
        <Ionicons name={iconName as any} size={14} color="#818cf8" />
        <Text style={statCardStyles.label}>{label}</Text>
      </View>
      <Animated2.Text style={[statCardStyles.value, { color: accent }, animStyle]}>
        {value}
      </Animated2.Text>
      <Text style={statCardStyles.sub}>{sub}</Text>
    </View>
  );
}

const statCardStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#111118',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 14,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  sub: {
    fontSize: 11,
    color: '#4b5563',
    fontWeight: '500',
  },
});

// ─── Trade Row ────────────────────────────────────────────────────────────────

function TradeRow({ item }: { item: any }) {
  const positive = item.profit >= 0;
  const initials = item.symbol.replace('$', '').slice(0, 2).toUpperCase();
  return (
    <View style={tradeRowStyles.row}>
      <View style={tradeRowStyles.iconWrap}>
        <Text style={tradeRowStyles.initials}>{initials}</Text>
      </View>
      <View style={tradeRowStyles.mid}>
        <Text style={tradeRowStyles.symbol}>{item.symbol}</Text>
        <Text style={tradeRowStyles.sub}>
          {item.action.toUpperCase()} · {item.amount.toFixed(2)} USDC
        </Text>
      </View>
      <View style={tradeRowStyles.right}>
        <Text style={[tradeRowStyles.pnl, { color: positive ? '#22c55e' : '#ef4444' }]}>
          {positive ? '+' : '-'}${Math.abs(item.profit).toFixed(2)}
        </Text>
        <Text style={tradeRowStyles.time}>{timeAgo(item.timestamp)}</Text>
      </View>
    </View>
  );
}

const tradeRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#1a1a28',
    borderWidth: 1,
    borderColor: '#2a2a3e',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  initials: {
    fontSize: 12,
    fontWeight: '800',
    color: '#818cf8',
    letterSpacing: 0.5,
  },
  mid: { flex: 1 },
  symbol: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 2,
  },
  sub: { fontSize: 11, color: '#4b5563', fontWeight: '500' },
  right: { alignItems: 'flex-end' },
  pnl: { fontSize: 14, fontWeight: '800' },
  time: { fontSize: 11, color: '#4b5563', marginTop: 2 },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function DashboardScreen() {
  const { portfolio, wins, losses, trades } = useSimPortfolio();
  const { isConnected, isRealMode, connecting, toggleMode, balance } = useWallet();
  const insets = useSafeAreaInsets();
  const [showAllTrades, setShowAllTrades] = useState(false);

  // Smooth toggle handler
  const handleToggleMode = () => {
    toggleMode();
  };

  const totalTrades    = portfolio.totalTrades || wins + losses || 0;
  const displayWinRate = totalTrades > 0 ? Math.round(portfolio.winRate * 100) : 0;
  const currentBalance = isRealMode ? balance : portfolio.balance;

  const balanceStyle  = usePulsingScale([portfolio.balance]);
  const pnlStyle      = usePulsingScale([portfolio.pnl]);
  const winRateStyle  = usePulsingScale([displayWinRate]);
  const streakStyle   = usePulsingScale([portfolio.streak]);

  const chartData = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const days = Array.from({ length: 7 }, (_, i) => {
      const start = new Date(now - (6 - i) * dayMs);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return trades
        .filter(t => {
          const ts = new Date(t.timestamp).getTime();
          return ts >= start.getTime() && ts < end.getTime();
        })
        .reduce((sum, t) => sum + t.profit, 0);
    });

    if (trades.length === 0) {
      const base = portfolio.pnl || 0;
      return Array.from({ length: 7 }, (_, i) =>
        Number(((base * i) / 6 + (Math.random() - 0.5) * 5).toFixed(2))
      );
    }

    let cum = 0;
    const result = days.map(d => { cum += d; return Number(cum.toFixed(2)); });
    result[result.length - 1] = portfolio.pnl;
    return result;
  }, [trades, portfolio.pnl]);

  const isRealModeDisabled =
    !isConnected ||
    connecting ||
    (isRealMode && portfolio.balance < 100) ||
    (isRealMode && portfolio.consecutiveLosses >= 3) ||
    (!isRealMode && portfolio.consecutiveLosses >= 3);

  const pnlPositive = portfolio.pnl >= 0;

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <View>
          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>Good trading 👋</Text>
          </View>
          <Text style={styles.title}>Dashboard</Text>
        </View>

        {isConnected && (
          <View style={[styles.modeToggle, isRealMode && styles.modeToggleReal]}>
            <Text style={[styles.modeLabel, !isRealMode && styles.modeLabelActive]}>SIM</Text>
            <Animated.View>
              <Switch
                value={isRealMode}
                onValueChange={handleToggleMode}
                disabled={isRealModeDisabled}
                trackColor={{ false: '#1e1e30', true: 'rgba(245,158,11,0.35)' }}
                thumbColor={isRealMode ? '#f59e0b' : '#374151'}
                ios_backgroundColor="#1e1e30"
              />
            </Animated.View>
            <Text style={[styles.modeLabel, isRealMode && styles.modeLabelReal]}>
              REAL{isRealMode && <Ionicons name="star" size={12} color="#f59e0b" />}
            </Text>
          </View>
        )}
      </View>

      {/* ── WARNING ── */}
      {isRealModeDisabled && isConnected && (
        <View style={styles.warningBanner}>
          <View style={styles.warningContainer}>
            <Ionicons name="warning" size={14} color="#f59e0b" />
            <Text style={styles.warningText}>
              {portfolio.balance < 100
                ? 'Need 100+ USDC for real mode'
                : portfolio.consecutiveLosses >= 3
                ? '3 consecutive losses — real mode paused'
                : 'Connect wallet to enable real mode'}
            </Text>
          </View>
        </View>
      )}

      {/* ── BALANCE HERO ── */}
      <LinearGradient
        colors={pnlPositive ? ['#052e16', '#0a0a0f'] : ['#450a0a', '#0a0a0f']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>PORTFOLIO BALANCE</Text>
          <View style={[styles.modePill, isRealMode && styles.modePillReal]}>
            <Ionicons name={isRealMode ? "flash" : "game-controller"} size={12} color={isRealMode ? "#f59e0b" : "#818cf8"} />
            <Text style={[styles.modePillText, isRealMode && styles.modePillTextReal]}>
              {isRealMode ? 'REAL' : 'SIM'}
            </Text>
          </View>
        </View>
        <Animated2.Text style={[styles.heroBalance, balanceStyle]}>
          {formatCurrency(currentBalance)}
        </Animated2.Text>
        <View style={styles.heroPnlRow}>
          <View style={styles.pnlContainer}>
            <Ionicons name={pnlPositive ? "trending-up" : "trending-down"} size={14} color={pnlPositive ? "#22c55e" : "#ef4444"} />
            <Text style={[styles.heroPnl, { color: pnlPositive ? '#22c55e' : '#ef4444' }]}>
              {formatCurrency(portfolio.pnl).replace('-', '')}
            </Text>
          </View>
          <Text style={styles.heroPnlSub}>all-time P&L</Text>
        </View>
      </LinearGradient>

      {/* ── STAT GRID ── */}
      <View style={styles.row}>
        <StatCard
          label="24H P&L"
          iconName="trending-up"
          value={`${pnlPositive ? '+' : ''}${formatCurrency(portfolio.pnl)}`}
          sub={`${displayWinRate}% win rate`}
          accent={pnlPositive ? '#22c55e' : '#ef4444'}
          animStyle={pnlStyle}
        />
        <View style={styles.rowGap} />
        <StatCard
          label="Win Rate"
          iconName="analytics"
          value={`${displayWinRate}%`}
          sub={`${wins} / ${totalTrades} wins`}
          accent="#818cf8"
          animStyle={winRateStyle}
        />
      </View>
      <View style={[styles.row, { marginTop: 10 }]}>
        <StatCard
          label="Streak"
          iconName="flame"
          value={`${portfolio.streak}`}
          sub={streakEmojis(portfolio.streak)}
          accent="#f97316"
          animStyle={streakStyle}
        />
        <View style={styles.rowGap} />
        <StatCard
          label="Trades"
          iconName="sync"
          value={totalTrades.toLocaleString()}
          sub={`${losses} losses`}
          accent="#f9fafb"
        />
      </View>

      {/* ── CHART ── */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>7-Day P&L</Text>
          <Text style={[styles.chartBadge, { color: pnlPositive ? '#22c55e' : '#ef4444' }]}>
            {pnlPositive ? '+' : ''}{formatCurrency(portfolio.pnl)}
          </Text>
        </View>
        <LineChart
          style={styles.chart}
          data={{
            labels: ['-6d', '-5d', '-4d', '-3d', '-2d', '-1d', 'Now'],
            datasets: [{ data: chartData }],
          }}
          width={CHART_WIDTH}
          height={CHART_HEIGHT}
          yAxisLabel="$"
          yAxisSuffix=""
          fromZero={false}
          withShadow={false}
          withDots
          withInnerLines
          withOuterLines
          chartConfig={{
            backgroundColor: '#111118',
            backgroundGradientFrom: '#111118',
            backgroundGradientTo: '#111118',
            decimalPlaces: 2,
            color: (opacity = 1) => `rgba(129,140,248,${opacity})`,
            labelColor: (opacity = 1) => `rgba(75,85,99,${opacity})`,
            style: { borderRadius: 12 },
            propsForDots: { r: '3', strokeWidth: '2', stroke: '#818cf8' },
            propsForBackgroundLines: { stroke: '#1e1e30', strokeDasharray: '4,4' },
          }}
          bezier
          segments={4}
        />
      </View>

      {/* ── RECENT TRADES ── */}
      <View style={styles.tradesCard}>
        <View style={styles.tradesHeader}>
          <Text style={styles.tradesTitle}>Recent Trades</Text>
          {trades.length > 5 && (
            <TouchableOpacity style={styles.seeAllBtn} onPress={() => setShowAllTrades(true)}>
              <Text style={styles.seeAllText}>See all →</Text>
            </TouchableOpacity>
          )}
        </View>

        {trades.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="mail-open" size={32} color="#4b5563" style={styles.emptyIcon} />
            <Text style={styles.emptyText}>No trades yet.</Text>
            <Text style={styles.emptySub}>Swipe right on cards to start trading.</Text>
          </View>
        ) : (
          <FlatList
            data={trades.slice(0, 5)}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => <TradeRow item={item} />}
          />
        )}
      </View>

      {/* ── ALL TRADES MODAL ── */}
      <Modal
        visible={showAllTrades}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAllTrades(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>All Trades ({trades.length})</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setShowAllTrades(false)}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={trades}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.modalList}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => <TradeRow item={item} />}
          />
        </View>
      </Modal>
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 4,
  },
  greeting: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
  },
  greetingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#f9fafb',
    letterSpacing: -0.5,
  },
  modeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111118',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
    borderWidth: 1,
    borderColor: '#1e1e30',
  },
  modeToggleReal: {
    borderColor: 'rgba(245,158,11,0.4)',
  },
  modeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 1,
    minWidth: 28,
    textAlign: 'center',
  },
  modeLabelActive: { color: '#818cf8' },
  modeLabelReal:   { color: '#f59e0b' },
  goldText: { color: '#f59e0b' },

  /* Warning */
  warningBanner: {
    backgroundColor: 'rgba(245,158,11,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    borderRadius: 12,
    marginBottom: 16,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  warningText: {
    fontSize: 12,
    color: '#f59e0b',
    fontWeight: '600',
    flex: 1,
  },

  /* Hero Balance */
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 20,
    marginBottom: 12,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 2,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(129,140,248,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(129,140,248,0.3)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  modePillReal: {
    backgroundColor: 'rgba(245,158,11,0.15)',
    borderColor: 'rgba(245,158,11,0.3)',
  },
  modePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#818cf8',
  },
  modePillTextReal: {
    color: '#f59e0b',
  },
  heroBalance: {
    fontSize: 32,
    fontWeight: '900',
    color: '#f9fafb',
    letterSpacing: -1,
    marginVertical: 8,
  },
  heroPnlRow: {
    alignItems: 'flex-start',
  },
  pnlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroPnl: {
    fontSize: 16,
    fontWeight: '800',
  },
  heroPnlSub: {
    fontSize: 11,
    color: '#4b5563',
    marginTop: 2,
  },

  /* Grid */
  row: {
    flexDirection: 'row',
  },
  rowGap: { width: 10 },

  /* Chart */
  chartCard: {
    backgroundColor: '#111118',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 16,
    marginTop: 12,
    alignItems: 'center',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  chartTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  chartBadge: {
    fontSize: 13,
    fontWeight: '800',
  },
  chart: {
    borderRadius: 10,
    marginLeft: -8,
  },

  /* Trades */
  tradesCard: {
    backgroundColor: '#111118',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 16,
    marginTop: 12,
  },
  tradesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  tradesTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  seeAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#1a1a28',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  seeAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#818cf8',
  },
  separator: {
    height: 1,
    backgroundColor: '#1a1a28',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyIcon: { marginBottom: 8 },
  emptyText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4b5563',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    color: '#374151',
    textAlign: 'center',
  },

  /* Modal */
  modal: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e30',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f9fafb',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#1a1a28',
    borderWidth: 1,
    borderColor: '#2a2a3e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
  },
  modalList: {
    padding: 16,
  },
});