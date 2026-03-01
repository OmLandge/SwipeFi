import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Image,
  Animated,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';
import { useWallet } from '../../contexts/WalletContext';

const { width } = Dimensions.get('window');

// ─── helpers ────────────────────────────────────────────────────────────────

function getLevelTitle(level: number): string {
  if (level >= 10) return 'ELITE TRADER';
  if (level >= 7)  return 'ADVANCED';
  if (level >= 5)  return 'PRO';
  if (level >= 3)  return 'SKILLED';
  return 'ROOKIE';
}

function getLevelPerk(level: number): string {
  if (level >= 10) return 'Premium signals';
  if (level >= 5)  return 'Faster swipes unlocked';
  return 'Basic';
}

// ─── AnimatedBar ─────────────────────────────────────────────────────────────

type AnimatedBarProps = {
  value: number;    // 0–100
  color: string;
  delay?: number;
};

function AnimatedBar({ value, color, delay = 0 }: AnimatedBarProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value,
      duration: 900,
      delay,
      useNativeDriver: false,
    }).start();
  }, [value]);

  const widthInterp = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={barStyles.track}>
      <Animated.View style={[barStyles.fill, { width: widthInterp, backgroundColor: color }]} />
    </View>
  );
}

const barStyles = StyleSheet.create({
  track: {
    height: 10,
    backgroundColor: '#1a1a2e',
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: 6,
    marginBottom: 4,
  },
  fill: {
    height: '100%',
    borderRadius: 6,
  },
});

// ─── XP Bar ──────────────────────────────────────────────────────────────────

function XpBar({ progress }: { progress: number }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: progress,
      duration: 1000,
      delay: 200,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const widthInterp = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={xpStyles.track}>
      <Animated.View style={[xpStyles.fill, { width: widthInterp }]} />
    </View>
  );
}

const xpStyles = StyleSheet.create({
  track: {
    height: 8,
    backgroundColor: '#1a1a2e',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
});

// ─── Badge chip ──────────────────────────────────────────────────────────────

type BadgeChipProps = {
  label: string;
  iconName: string;
  unlocked: boolean;
};

function BadgeChip({ label, iconName, unlocked }: BadgeChipProps) {
  return (
    <View style={[chipStyles.chip, unlocked ? chipStyles.unlocked : chipStyles.lockedStyle]}>
      <Ionicons 
        name={iconName as any} 
        size={14} 
        color={unlocked ? '#22c55e' : '#4b5563'} 
        style={chipStyles.icon} 
      />
      <Text style={[chipStyles.label, unlocked ? chipStyles.unlockedText : chipStyles.lockedText]}>
        {label}
      </Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#111118',
    borderWidth: 1,
    borderColor: '#1e1e30',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  icon: {
    // Icon styling handled by Ionicons component
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  unlocked: {
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderColor: 'rgba(34,197,94,0.3)',
  },
  unlockedText: {
    color: '#22c55e',
  },
  lockedStyle: {
    backgroundColor: '#111118',
    borderColor: '#1e1e30',
  },
  lockedText: {
    color: '#4b5563',
  },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const { portfolio } = useSimPortfolio();
  const { username } = useWallet();
  const insets = useSafeAreaInsets();

  const xpForNextLevel    = portfolio.level * 1000;
  const xpForCurrentLevel = (portfolio.level - 1) * 1000;
  const xpProgress        = portfolio.levelProgress;
  const levelTitle        = getLevelTitle(portfolio.level);

  // Use wallet username if available, otherwise default
  const displayName = username || 'TRADER_X';

  // Derive trade breakdown from winRate + totalTrades
  // Fixed calculation: profitable + losing = totalTrades
  const profitable = Math.round(portfolio.totalTrades * portfolio.winRate);
  const losing = portfolio.totalTrades - profitable; // Remaining trades are losses

  const total = portfolio.totalTrades || 1;
  const profPct  = (profitable / total) * 100;
  const lossPct  = (losing / total) * 100;

  // Debug: Ensure calculations add up correctly
  console.log('Trade breakdown:', {
    total: portfolio.totalTrades,
    profitable,
    losing,
    sum: profitable + losing,
    winRate: portfolio.winRate,
    profPct,
    lossPct,
    totalPct: profPct + lossPct
  });

  // Quick stats row data
  const quickStats = [
    { label: 'Level',  value: `${portfolio.level}` },
    { label: 'Trades', value: portfolio.totalTrades.toLocaleString() },
    { label: 'Win Rate', value: `${(portfolio.winRate * 100).toFixed(1)}%` },
  ];

  const stats = [
    { label: 'Total Trades',  value: portfolio.totalTrades.toLocaleString(), accent: '#818cf8' },
    { label: 'Win Rate',     value: `${(portfolio.winRate * 100).toFixed(1)}%`,      accent: '#22c55e' },
    { label: 'Current Streak',  value: portfolio.streak,                        accent: '#f97316' },
    { label: 'All-time P&L',   value: `${portfolio.pnl >= 0 ? '+' : ''}$${Math.abs(portfolio.pnl).toFixed(2)}`, accent: portfolio.pnl >= 0 ? '#22c55e' : '#ef4444' },
    { label: 'Total XP',        value: portfolio.totalXP.toLocaleString(),               accent: '#facc15' },
  ];

  const AVATAR_URI =
    'https://api.dicebear.com/9.x/bottts/png?seed=trader&backgroundColor=1a1a2e&size=120';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {/* ── HEADER BANNER ── */}
      <View style={styles.bannerWrap}>
        <LinearGradient
          colors={['#0f0c29', '#302b63', '#24243e']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.banner}
        >
          {/* Decorative gems */}
          <Text style={[styles.gem, styles.gemTL]}>◆</Text>
          <Text style={[styles.gem, styles.gemTR]}>◆</Text>
          <Text style={[styles.gem, styles.gemBL]}>◇</Text>
          <Text style={[styles.gem, styles.gemBR]}>◇</Text>

          {/* Avatar */}
          <View style={styles.avatarRing}>
            <Image
              source={require('../../assets/profile.png')}
              style={styles.avatar}
            />
          </View>
        </LinearGradient>

        {/* Name row — overlaps the banner bottom */}
        <View style={styles.nameRow}>
          <Text style={styles.username}>{displayName}</Text>
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>{levelTitle}</Text>
          </View>
        </View>

        <View style={styles.subRow}>
          <Text style={styles.subText}>🔥 {portfolio.streak} streak</Text>
        </View>
      </View>

      {/* ── QUICK STATS CARD ── */}
      <View style={styles.quickCard}>
        {quickStats.map((s, i) => (
          <React.Fragment key={s.label}>
            <View style={styles.quickStat}>
              <Text style={styles.quickLabel}>{s.label}</Text>
              <Text style={styles.quickValue}>{s.value}</Text>
            </View>
            {i < quickStats.length - 1 && <View style={styles.quickDivider} />}
          </React.Fragment>
        ))}
      </View>

      {/* ── XP SECTION ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>EXPERIENCE</Text>
          <Text style={styles.sectionMeta}>
            {portfolio.totalXP.toLocaleString()} XP total
          </Text>
        </View>

        <View style={styles.subRow2}>
          <Text style={styles.subText}>Level {portfolio.level}</Text>
          <View style={styles.streakContainer}>
            <Ionicons name="flame" size={12} color="#f97316" />
            <Text style={styles.subText}>{portfolio.streak} streak</Text>
          </View>
        </View>

        <View style={styles.xpRow}>
          <Text style={styles.xpLabel}>Lv.{portfolio.level}</Text>
          <View style={styles.xpBarWrap}>
            <XpBar progress={xpProgress} />
          </View>
          <Text style={styles.xpLabel}>Lv.{portfolio.level + 1}</Text>
        </View>

        <Text style={styles.xpSub}>
          {portfolio.totalXP - xpForCurrentLevel} / {xpForNextLevel - xpForCurrentLevel} XP to next level
        </Text>

        <View style={styles.perkPill}>
          <View style={styles.perkRow}>
            <Ionicons name="flash" size={14} color="#f59e0b" />
            <Text style={styles.perkText}>{getLevelPerk(portfolio.level)}</Text>
          </View>
        </View>
      </View>

      {/* ── TRADE STATS HEADLINE ── */}
      <View style={styles.section}>
        <Text style={styles.tradeHeadline}>
          TOTAL TRADES:{' '}
          <Text style={styles.tradeHeadlineAccent}>
            {portfolio.totalTrades.toLocaleString()}
          </Text>
        </Text>

        {/* ── BREAKDOWN BARS ── */}
        {[
          { label: 'Profitable trades', count: profitable, pct: profPct,  color: '#22c55e', delay: 0   },
          { label: 'Losing trades',     count: losing,     pct: lossPct,  color: '#ef4444', delay: 100 },
        ].map((item) => (
          <View key={item.label} style={styles.barBlock}>
            <View style={styles.barLabelRow}>
              <Text style={styles.barLabel}>{item.label}</Text>
              <Text style={[styles.barCount, { color: item.color }]}>{item.count}</Text>
            </View>
            <AnimatedBar value={item.pct} color={item.color} delay={item.delay} />
          </View>
        ))}
      </View>

      {/* ── DETAILED STATS ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>STATS</Text>

        {stats.map((item, i) => (
          <View key={item.label} style={[styles.statRow, i === 4 && { borderBottomWidth: 0 }]}>
            <Text style={styles.statLabel}>{item.label}</Text>
            <Text style={[styles.statValue, { color: item.accent }]}>{item.value}</Text>
          </View>
        ))}
      </View>

      {/* ── ACHIEVEMENTS ── */}
      <View style={[styles.section, styles.lastSection]}>
        <Text style={styles.sectionTitle}>ACHIEVEMENTS</Text>
        <View style={styles.badgeWrap}>
          <BadgeChip label="Rookie"      iconName="school" unlocked={portfolio.level >= 1}               />
          <BadgeChip label="Speed Trader"iconName="flash" unlocked={portfolio.level >= 5}               />
          <BadgeChip label="Elite"       iconName="ribbon" unlocked={portfolio.level >= 10}              />
          <BadgeChip label="Hot Streak"  iconName="flame" unlocked={portfolio.streak >= 5}              />
          <BadgeChip label="Veteran"     iconName="trophy" unlocked={portfolio.totalTrades >= 50}        />
          <BadgeChip label="Profit King" iconName="cash" unlocked={portfolio.winRate >= 0.7}           />
        </View>
      </View>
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
    paddingBottom: 40,
  },

  /* Banner */
  bannerWrap: {
    marginBottom: 4,
  },
  banner: {
    height: 120,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 0,
  },
  gem: {
    position: 'absolute',
    fontSize: 28,
    opacity: 0.35,
  },
  gemTL: { top: 20, left: 24, color: '#818cf8' },
  gemTR: { top: 14, right: 30, color: '#22c55e', fontSize: 22 },
  gemBL: { bottom: 30, left: 50, color: '#a855f7', fontSize: 18 },
  gemBR: { bottom: 24, right: 22, color: '#38bdf8', fontSize: 20 },
  avatarRing: {
    width: 95,
    height: 95,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#f97316',
    overflow: 'hidden',
    backgroundColor: '#1a1a2e',
    shadowColor: '#f97316',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 10,
    position: 'absolute',
    bottom: -20, // Position avatar to overlap banner bottom
    alignSelf: 'center',
    zIndex: 10, // Ensure avatar is on top
  },
  avatar: {
    width: '100%',
    height: '100%',
  },

  /* Name */
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 30,
    paddingHorizontal: 20,
  },
  username: {
    fontSize: 22,
    fontWeight: '900',
    color: '#f9fafb',
    letterSpacing: 1.5,
  },
  levelBadge: {
    backgroundColor: '#22c55e',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  levelBadgeText: {
    color: '#052e16',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  subRow2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subText: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '500',
  },
  subDot: {
    color: '#374151',
    fontSize: 14,
  },

  /* Quick stats */
  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111118',
    borderWidth: 1,
    borderColor: '#1e1e30',
    borderRadius: 14,
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
  },
  quickLabel: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  quickValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f9fafb',
    letterSpacing: -0.5,
  },
  quickDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#1e1e30',
  },

  /* Sections */
  section: {
    backgroundColor: '#111118',
    borderWidth: 1,
    borderColor: '#1e1e30',
    borderRadius: 14,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 18,
  },
  lastSection: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  sectionMeta: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },

  /* XP */
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  xpBarWrap: {
    flex: 1,
  },
  xpLabel: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '700',
    width: 36,
    textAlign: 'center',
  },
  xpSub: {
    fontSize: 12,
    color: '#4b5563',
    textAlign: 'center',
    marginBottom: 12,
  },
  perkPill: {
    alignSelf: 'center',
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
    alignItems: 'center',
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  perkText: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  /* Trade headline + bars */
  tradeHeadline: {
    fontSize: 16,
    fontWeight: '900',
    color: '#f9fafb',
    letterSpacing: 1,
    marginBottom: 18,
  },
  tradeHeadlineAccent: {
    color: '#818cf8',
  },

  /* Bar styles for breakdown */
  barBlock: {
    marginBottom: 12,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  barLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f9fafb',
  },
  barCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },

  /* Stats */
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a28',
  },
  statLabel: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
  },

  /* Badges */
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
});