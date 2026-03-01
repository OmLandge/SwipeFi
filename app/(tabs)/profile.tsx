import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const { portfolio } = useSimPortfolio();

  // Get level perks based on current level
  const getLevelPerk = (level: number) => {
    if (level >= 10) return 'Premium signals';
    if (level >= 5) return 'Faster swipes unlocked';
    return 'Basic';
  };

  const xpForNextLevel = portfolio.level * 1000;
  const xpForCurrentLevel = (portfolio.level - 1) * 1000;
  const xpProgress = portfolio.levelProgress;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Profile</Text>
        
        {/* Level Section */}
        <View style={styles.levelSection}>
          <View style={styles.levelHeader}>
            <Text style={styles.levelLabel}>Level {portfolio.level}</Text>
            <Text style={styles.levelPerk}>{getLevelPerk(portfolio.level)}</Text>
          </View>
          
          {/* XP Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${xpProgress}%` }]} />
            </View>
            <Text style={styles.xpText}>
              {portfolio.totalXP - xpForCurrentLevel} / {xpForNextLevel - xpForCurrentLevel} XP
            </Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsSection}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total XP</Text>
            <Text style={styles.statValue}>{portfolio.totalXP.toLocaleString()}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Level Progress</Text>
            <Text style={styles.statValue}>{xpProgress.toFixed(1)}%</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Trades</Text>
            <Text style={styles.statValue}>{portfolio.totalTrades}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Win Rate</Text>
            <Text style={styles.statValue}>{(portfolio.winRate * 100).toFixed(1)}%</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Current Streak</Text>
            <Text style={styles.statValue}>{portfolio.streak} 🔥</Text>
          </View>
        </View>

        {/* Badges */}
        <View style={styles.badgeSection}>
          <Text style={styles.badgeTitle}>Achievements</Text>
          <View style={styles.badgeRow}>
            <Text style={[styles.badge, portfolio.level >= 1 && styles.unlockedBadge]}>
              {portfolio.level >= 1 ? '✓' : ''} Basic
            </Text>
            <Text style={[styles.badge, portfolio.level >= 5 && styles.unlockedBadge]}>
              {portfolio.level >= 5 ? '✓' : ''} Speed Trader
            </Text>
            <Text style={[styles.badge, portfolio.level >= 10 && styles.unlockedBadge]}>
              {portfolio.level >= 10 ? '✓' : ''} Premium
            </Text>
            <Text style={[styles.badge, portfolio.streak >= 5 && styles.unlockedBadge]}>
              {portfolio.streak >= 5 ? '✓' : ''} Hot Streak
            </Text>
            <Text style={[styles.badge, portfolio.totalTrades >= 50 && styles.unlockedBadge]}>
              {portfolio.totalTrades >= 50 ? '✓' : ''} Veteran
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23', // Dark gradient start
    padding: 20,
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#1a1a2e', // Dark gradient end
    padding: 20,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 20,
    textAlign: 'center',
  },
  levelSection: {
    marginBottom: 24,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  levelLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f9fafb',
  },
  levelPerk: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '600',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  progressContainer: {
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#2a2a3e',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 4,
  },
  xpText: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
  },
  statsSection: {
    marginBottom: 24,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a3e',
  },
  statLabel: {
    fontSize: 14,
    color: '#9ca3af',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f9fafb',
  },
  badgeSection: {
    marginTop: 8,
  },
  badgeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f9fafb',
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#2a2a3e',
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '500',
  },
  unlockedBadge: {
    backgroundColor: '#22c55e',
    color: '#ffffff',
  },
});

