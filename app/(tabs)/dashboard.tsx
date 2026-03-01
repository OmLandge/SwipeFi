import { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LineChart } from 'react-native-chart-kit';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';

const CHART_WIDTH = 320;
const CHART_HEIGHT = 160;

function usePulsingScale(deps: unknown[]) {
  const scale = useSharedValue(1);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useMemo(() => {
    scale.value = 1.08;
    scale.value = withTiming(1, { duration: 220 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return style;
}

function formatCurrency(value: number) {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}$${abs.toFixed(2)}`;
}

function streakEmojis(streak: number) {
  if (streak >= 7) return '🔥🔥🔥🔥🔥🔥🔥';
  if (streak >= 3) return '🔥🔥🔥';
  if (streak >= 1) return '🔥';
  return '';
}

function timeAgo(iso: string) {
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d ago`;
}

export default function DashboardScreen() {
  const { portfolio, wins, losses, trades } = useSimPortfolio();
  const totalTrades = portfolio.totalTrades || wins + losses || 0;
  const displayWinRate =
    totalTrades > 0 ? Math.round(portfolio.winRate * 100) : 0;

  const balanceStyle = usePulsingScale([portfolio.balance]);
  const pnlStyle = usePulsingScale([portfolio.pnl]);
  const winRateStyle = usePulsingScale([displayWinRate]);
  const streakStyle = usePulsingScale([portfolio.streak]);

  const chartData = useMemo(() => {
    const base = portfolio.pnl;
    const points: number[] = [];
    let cursor = base - 40;
    for (let i = 0; i < 7; i += 1) {
      const noise = (Math.random() - 0.4) * 10;
      cursor += noise;
      points.push(Number(cursor.toFixed(2)));
    }
    return points;
  }, [portfolio.pnl, portfolio.totalTrades]);

  const recentTrades = trades.slice(0, 5);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Dashboard</Text>

      <View style={styles.cardRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>BALANCE</Text>
          <Animated.Text style={[styles.statValue, balanceStyle]}>
            {formatCurrency(portfolio.balance)}
          </Animated.Text>
          <Text style={styles.statSub}>
            PnL {portfolio.pnl >= 0 ? '+' : ''}
            {formatCurrency(portfolio.pnl).replace('$', '')}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>24H PNL</Text>
          <Animated.Text
            style={[
              styles.statValue,
              pnlStyle,
              { color: portfolio.pnl >= 0 ? '#22c55e' : '#f97316' },
            ]}
          >
            {portfolio.pnl >= 0 ? '+' : '-'}
            {`$${Math.abs(portfolio.pnl).toFixed(2)}`}
          </Animated.Text>
          <Text style={styles.statSub}>
            {displayWinRate || 0}
            % win rate
          </Text>
        </View>
      </View>

      <View style={styles.cardRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>WIN RATE</Text>
          <Animated.Text style={[styles.statValue, winRateStyle]}>
            {displayWinRate}%
          </Animated.Text>
          <Text style={styles.statSub}>
            {wins}/{totalTrades || 0} wins
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>STREAK</Text>
          <Animated.Text style={[styles.statValue, streakStyle]}>
            {portfolio.streak}
          </Animated.Text>
          <Text style={styles.statSub}>{streakEmojis(portfolio.streak)}</Text>
        </View>
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>7D PnL</Text>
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
          fromZero
          withShadow
          withDots={false}
          chartConfig={{
            backgroundColor: '#020617',
            backgroundGradientFrom: '#020617',
            backgroundGradientTo: '#020617',
            decimalPlaces: 2,
            color: (opacity = 1) => `rgba(129, 140, 248, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
            propsForBackgroundLines: {
              stroke: '#1f2937',
            },
          }}
          bezier
        />
      </View>

      <View style={styles.tradesCard}>
        <Text style={styles.tradesTitle}>Recent trades</Text>
        {recentTrades.length === 0 ? (
          <Text style={styles.tradesEmpty}>
            Swipe right to accept trades and build history.
          </Text>
        ) : (
          <FlatList
            data={recentTrades}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={styles.tradeSeparator} />}
            renderItem={({ item }) => {
              const positive = item.profit >= 0;
              return (
                <View style={styles.tradeRow}>
                  <View style={styles.tradeLeft}>
                    <View style={styles.tokenIcon}>
                      <Text style={styles.tokenIconText}>
                        {item.symbol.replace('$', '').slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <Text style={styles.tradeSymbol}>{item.symbol}</Text>
                      <Text style={styles.tradeSub}>
                        {item.action.toUpperCase()} {item.amount.toFixed(2)} USDC
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tradeRight}>
                    <Text
                      style={[
                        styles.tradePnl,
                        { color: positive ? '#22c55e' : '#f97316' },
                      ]}
                    >
                      {positive ? '+' : '-'}$
                      {Math.abs(item.profit).toFixed(2)}
                    </Text>
                    <Text style={styles.tradeTime}>{timeAgo(item.timestamp)}</Text>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 16,
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#020617',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#1f2937',
    padding: 16,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9ca3af',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f9fafb',
  },
  statSub: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  chartCard: {
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: '#020617',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#1f2937',
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  chartTitle: {
    alignSelf: 'flex-start',
    marginLeft: 4,
    marginBottom: 6,
    fontSize: 13,
    fontWeight: '600',
    color: '#9ca3af',
  },
  chart: {
    borderRadius: 12,
  },
  tradesCard: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: '#020617',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#1f2937',
    padding: 16,
  },
  tradesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  tradesEmpty: {
    fontSize: 13,
    color: '#6b7280',
  },
  tradeSeparator: {
    height: 10,
  },
  tradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tradeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tokenIcon: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenIconText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#c7d2fe',
  },
  tradeSymbol: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e5e7eb',
  },
  tradeSub: {
    fontSize: 12,
    color: '#9ca3af',
  },
  tradeRight: {
    alignItems: 'flex-end',
  },
  tradePnl: {
    fontSize: 14,
    fontWeight: '600',
  },
  tradeTime: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
});

