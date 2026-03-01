import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Animated,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '../../contexts/WalletContext';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';

const { width } = Dimensions.get('window');

// ─── Feature pill ────────────────────────────────────────────────────────────

function FeaturePill({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={pillStyles.pill}>
      <Text style={pillStyles.icon}>{icon}</Text>
      <Text style={pillStyles.label}>{label}</Text>
    </View>
  );
}

const pillStyles = StyleSheet.create({
  pill: {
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
  icon: { fontSize: 14 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
    letterSpacing: 0.3,
  },
});

// ─── Step row ────────────────────────────────────────────────────────────────

function StepRow({
  num,
  title,
  desc,
  done,
  delay,
}: {
  num: string;
  title: string;
  desc: string;
  done: boolean;
  delay: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,     { toValue: 1, duration: 500, delay, useNativeDriver: true }),
      Animated.timing(translateY,  { toValue: 0, duration: 500, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[stepStyles.row, { opacity, transform: [{ translateY }] }]}>
      <View style={[stepStyles.numWrap, done && stepStyles.numWrapDone]}>
        <Text style={[stepStyles.num, done && stepStyles.numDone]}>{done ? '✓' : num}</Text>
      </View>
      <View style={stepStyles.text}>
        <Text style={[stepStyles.title, done && stepStyles.titleDone]}>{title}</Text>
        <Text style={stepStyles.desc}>{desc}</Text>
      </View>
      {done && (
        <View style={stepStyles.doneBadgeWrap}>
          <Text style={stepStyles.doneBadge}>DONE</Text>
        </View>
      )}
    </Animated.View>
  );
}

const stepStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111118',
    borderWidth: 1,
    borderColor: '#1e1e30',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    gap: 14,
  },
  numWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a28',
    borderWidth: 1,
    borderColor: '#2a2a3e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numWrapDone: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderColor: 'rgba(34,197,94,0.4)',
  },
  num: {
    fontSize: 14,
    fontWeight: '900',
    color: '#4b5563',
  },
  numDone: { color: '#22c55e' },
  text: { flex: 1 },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 2,
  },
  titleDone: { color: '#6b7280' },
  desc: {
    fontSize: 11,
    color: '#4b5563',
    fontWeight: '500',
    lineHeight: 16,
  },
  doneBadgeWrap: {
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  doneBadge: {
    fontSize: 9,
    fontWeight: '900',
    color: '#22c55e',
    letterSpacing: 1,
  },
});

// ─── Stat ticker ─────────────────────────────────────────────────────────────

function StatTicker({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={tickerStyles.wrap}>
      <Text style={[tickerStyles.value, { color: accent }]}>{value}</Text>
      <Text style={tickerStyles.label}>{label}</Text>
    </View>
  );
}

const tickerStyles = StyleSheet.create({
  wrap: { alignItems: 'center', flex: 1 },
  value: { fontSize: 18, fontWeight: '900', letterSpacing: -0.5, marginBottom: 2 },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4b5563',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { isConnected, connecting, connectWallet } = useWallet();
  const { portfolio } = useSimPortfolio();
  const insets = useSafeAreaInsets(); // Get safe area insets

  // Hero fade-in
  const heroOpacity   = useRef(new Animated.Value(0)).current;
  const heroTranslate = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroOpacity,   { toValue: 1, duration: 700, delay: 100, useNativeDriver: true }),
      Animated.timing(heroTranslate, { toValue: 0, duration: 700, delay: 100, useNativeDriver: true }),
    ]).start();
  }, []);

  // Pulse CTA
  const btnScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(btnScale, { toValue: 1.03, duration: 900, useNativeDriver: true }),
        Animated.timing(btnScale, { toValue: 1,    duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const steps = [
    {
      num: '1',
      title: 'Connect your wallet',
      desc: 'Link your crypto wallet to enable real trading mode',
      done: isConnected,
    },
    {
      num: '2',
      title: 'Practice in Sim Mode',
      desc: 'Swipe trades risk-free and build your strategy',
      done: portfolio.totalTrades >= 5,
    },
    {
      num: '3',
      title: 'Reach Level 3',
      desc: 'Earn XP by trading and unlock real mode features',
      done: portfolio.level >= 3,
    },
    {
      num: '4',
      title: 'Go Real',
      desc: 'Activate real mode and trade with actual USDC',
      done: false,
    },
  ];

  const completedSteps = steps.filter(s => s.done).length;
  const progressPct    = (completedSteps / steps.length) * 100;

  const winRate = Math.round(portfolio.winRate * 100);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* ── HERO ── */}
      <Animated.View style={{ opacity: heroOpacity, transform: [{ translateY: heroTranslate }] }}>
        <LinearGradient
          colors={['#0f0c29', '#1a1040', '#0a0a0f']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: 56 + insets.top }]}
        >
          {/* Background decorative elements */}
          <Text style={[styles.gem, { top: 18, right: 28, fontSize: 40, color: '#818cf8' }]}>◆</Text>
          <Text style={[styles.gem, { top: 60, left: 20, fontSize: 24, color: '#22c55e'  }]}>◆</Text>
          <Text style={[styles.gem, { bottom: 30, right: 60, fontSize: 18, color: '#a855f7' }]}>◇</Text>

          {/* Logo */}
          <LinearGradient
            colors={['#4f46e5', '#7c3aed']}
            style={styles.logoGradient}
          >
            <Text style={styles.logoText}>T</Text>
          </LinearGradient>

          <Text style={styles.appName}>TRADESWIPE</Text>
          <Text style={styles.tagline}>
            Swipe to trade.{'\n'}Level up your portfolio.
          </Text>

          <View style={styles.pillRow}>
            <FeaturePill icon="🎯" label="Sim Mode" />
            <FeaturePill icon="⚡" label="Real Trades" />
            <FeaturePill icon="🏆" label="XP & Levels" />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* ── LIVE STATS TICKER ── */}
      <View style={styles.tickerCard}>
        <StatTicker label="Trades"   value={portfolio.totalTrades.toLocaleString()} accent="#818cf8" />
        <View style={styles.tickerDiv} />
        <StatTicker label="Win Rate" value={`${winRate}%`}          accent="#22c55e" />
        <View style={styles.tickerDiv} />
        <StatTicker label="Level"    value={`${portfolio.level}`}   accent="#f59e0b" />
        <View style={styles.tickerDiv} />
        <StatTicker label="Streak"   value={`${portfolio.streak}🔥`} accent="#f97316" />
      </View>

      {/* ── WALLET CONNECT / CONNECTED STATE ── */}
      {!isConnected ? (
        <View style={styles.connectCard}>
          <View style={styles.connectTop}>
            <Text style={styles.connectIcon}>🔗</Text>
            <View style={styles.connectTextWrap}>
              <Text style={styles.connectTitle}>Connect Wallet</Text>
              <Text style={styles.connectSub}>Required to enable real trading mode</Text>
            </View>
          </View>

          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              onPress={connectWallet}
              disabled={connecting}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={connecting ? ['#1a1a28', '#1a1a28'] : ['#4f46e5', '#7c3aed']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.connectBtn}
              >
                <Text style={styles.connectBtnText}>
                  {connecting ? '⏳  Connecting...' : '⚡  Connect Wallet'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.connectNote}>
            Supports WalletConnect · No private keys stored
          </Text>
        </View>
      ) : (
        <View style={styles.connectedCard}>
          <View style={styles.connectedRow}>
            <View style={styles.connectedDot} />
            <Text style={styles.connectedText}>Wallet connected</Text>
          </View>
          <Text style={styles.connectedSub}>
            Real mode available — complete onboarding steps below to activate.
          </Text>
        </View>
      )}

      {/* ── ONBOARDING PROGRESS ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>GETTING STARTED</Text>
          <Text style={styles.sectionMeta}>{completedSteps}/{steps.length} done</Text>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>

        <View style={{ marginTop: 16 }}>
          {steps.map((s, i) => (
            <StepRow
              key={s.num}
              num={s.num}
              title={s.title}
              desc={s.desc}
              done={s.done}
              delay={i * 100 + 300}
            />
          ))}
        </View>
      </View>

      {/* ── HOW IT WORKS ── */}
      <View style={[styles.section, styles.lastSection]}>
        <Text style={[styles.sectionTitle, { marginBottom: 14 }]}>HOW IT WORKS</Text>

        {[
          { icon: '👈', title: 'Swipe Left',  desc: 'Reject the trade — no position opened', color: '#ef4444' },
          { icon: '👉', title: 'Swipe Right', desc: 'Accept the trade — position executed',  color: '#22c55e' },
          { icon: '👆', title: 'Swipe Up',    desc: 'Skip this card and see the next one',   color: '#818cf8' },
        ].map((item) => (
          <View key={item.title} style={styles.howRow}>
            <View style={[
              styles.howIconWrap,
              { backgroundColor: `${item.color}18`, borderColor: `${item.color}40` },
            ]}>
              <Text style={{ fontSize: 20 }}>{item.icon}</Text>
            </View>
            <View style={styles.howText}>
              <Text style={[styles.howTitle, { color: item.color }]}>{item.title}</Text>
              <Text style={styles.howDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}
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
    paddingBottom: 48,
  },

  /* Hero */
  hero: {
    paddingTop: 56,
    paddingBottom: 32,
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  gem: {
    position: 'absolute',
    fontWeight: '900',
    opacity: 0.12,
  },
  logoGradient: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -1,
  },
  appName: {
    fontSize: 11,
    fontWeight: '900',
    color: '#4b5563',
    letterSpacing: 4,
    marginBottom: 12,
  },
  tagline: {
    fontSize: 32,
    fontWeight: '900',
    color: '#f9fafb',
    letterSpacing: -0.8,
    lineHeight: 40,
    marginBottom: 24,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  /* Ticker */
  tickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111118',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1e1e30',
    paddingVertical: 18,
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  tickerDiv: {
    width: 1,
    height: 32,
    backgroundColor: '#1e1e30',
  },

  /* Connect card */
  connectCard: {
    backgroundColor: '#111118',
    borderWidth: 1,
    borderColor: '#2a2a5a',
    borderRadius: 20,
    marginHorizontal: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
  connectTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  connectIcon: { fontSize: 32 },
  connectTextWrap: { flex: 1 },
  connectTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f9fafb',
    marginBottom: 3,
  },
  connectSub: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '500',
    lineHeight: 17,
  },
  connectBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  connectBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },
  connectNote: {
    fontSize: 11,
    color: '#374151',
    textAlign: 'center',
    fontWeight: '500',
  },

  /* Connected state */
  connectedCard: {
    backgroundColor: 'rgba(34,197,94,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.25)',
    borderRadius: 14,
    marginHorizontal: 16,
    padding: 16,
    marginBottom: 16,
  },
  connectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  connectedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
  connectedText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#22c55e',
  },
  connectedSub: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '500',
    marginLeft: 16,
    lineHeight: 17,
  },

  /* Sections */
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  lastSection: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#4b5563',
    letterSpacing: 2,
  },
  sectionMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: '#22c55e',
  },

  /* Progress */
  progressTrack: {
    height: 4,
    backgroundColor: '#1e1e30',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 2,
  },

  /* How it works */
  howRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 10,
    backgroundColor: '#111118',
    borderWidth: 1,
    borderColor: '#1e1e30',
    borderRadius: 14,
    padding: 14,
  },
  howIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  howText: { flex: 1 },
  howTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  howDesc: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '500',
  },
});