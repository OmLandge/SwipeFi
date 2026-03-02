import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { sendDailyStreakNotification, sendAgentWarningNotification, sendBigWinNotification } from '../utils/notifications';
import type { TradeCard } from './useTradeCards';
import { useWallet } from '../contexts/WalletContext';

export interface Portfolio {
  balance: number; // 1000 USDC
  pnl: number; // cumulative PnL
  totalTrades: number;
  winRate: number; // 0.62
  streak: number; // current consecutive wins
  consecutiveLosses: number;
  totalXP: number;
  level: number;
  levelProgress: number; // 0-100
}

export interface Trade {
  id: string;
  symbol: string;
  action: 'buy' | 'sell';
  amount: number;
  profit: number;
  timestamp: string;
}

export interface SimTrade {
  id: string;
  symbol: string;
  action: 'buy' | 'sell';
  amount: number;
  tp?: number; // Take profit
  sl?: number; // Stop loss
}

type StoredPortfolio = {
  balance: number;
  pnl: number;
  totalTrades: number;
  winRate: number;
  streak: number;
  consecutiveLosses: number;
  totalXP: number;
  level: number;
  levelProgress: number;
  wins: number;
  losses: number;
  trades: Trade[];
};

const STORAGE_KEY = '@swipefi/portfolio';

const DEFAULT_PORTFOLIO: StoredPortfolio = {
  balance: 1000,
  pnl: 0,
  totalTrades: 0,
  winRate: 0,
  streak: 0,
  consecutiveLosses: 0,
  totalXP: 0,
  level: 1,
  levelProgress: 0,
  wins: 0,
  losses: 0,
  trades: [],
};

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

// Calculate level and progress from total XP
function calculateLevelAndProgress(totalXP: number): { level: number; progress: number } {
  const level = Math.floor(totalXP / 1000) + 1;
  const xpForCurrentLevel = (level - 1) * 1000;
  const xpForNextLevel = level * 1000;
  const progress = ((totalXP - xpForCurrentLevel) / 1000) * 100;
  
  return { level, progress: Math.min(progress, 100) };
}

// Calculate XP earned from a trade
function calculateXP(profit: number, streak: number): number {
  let xp = 0;
  
  // Base XP for win/loss
  if (profit > 0) {
    xp += 25; // Win bonus
  } else {
    xp += 5; // Loss bonus (still get some XP)
  }
  
  // Daily streak bonus
  if (streak > 0) {
    xp += 10 * streak;
  }
  
  return xp;
}

export function useSimPortfolio() {
  const [portfolio, setPortfolio] =
    useState<StoredPortfolio>(DEFAULT_PORTFOLIO);
  const [hydrated, setHydrated] = useState(false);
  const { setIsRealMode } = useWallet();

  const loadFromStorage = useCallback(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<StoredPortfolio>;
        setPortfolio((prev) => ({
          ...prev,
          ...parsed,
          trades: parsed.trades ?? [],
        }));
      })
      .catch((err) => {
        console.warn('Failed to load portfolio from storage', err);
      })
      .finally(() => {
        setHydrated(true);
      });
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<StoredPortfolio>;
        if (!isMounted) return;
        setPortfolio((prev) => ({
          ...prev,
          ...parsed,
          trades: parsed.trades ?? [],
        }));
      })
      .catch((err) => {
        console.warn('Failed to load portfolio from storage', err);
      })
      .finally(() => {
        if (isMounted) setHydrated(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Refresh from storage whenever the screen using this hook gains focus
      loadFromStorage();
    }, [loadFromStorage]),
  );

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio)).catch(
      (err) => {
        console.warn('Failed to persist portfolio', err);
      },
    );
  }, [portfolio, hydrated]);

  // Auto-switch to sim mode when consecutive losses reach threshold
  useEffect(() => {
    if (hydrated && portfolio.consecutiveLosses >= 3) {
      console.log('Auto-switching to sim mode due to 3+ consecutive losses');
      setIsRealMode(false);
    }
  }, [hydrated, portfolio.consecutiveLosses, setIsRealMode]);

  const executeTrade = useCallback(
    async (card: TradeCard) => {
      const pWin = 0.6;
      const isWin = Math.random() < pWin;
      const bigMove = Math.random() < 0.12;

      const tp = card.tp || 0.15;
      const sl = card.sl || 0.08;

      let movePct: number;
      if (isWin) {
        // Wins: positive percentage
        movePct = bigMove
          ? randomBetween(tp * 1.5, tp * 3) // occasional big wins
          : randomBetween(tp * 0.4, tp); // normal winners
      } else {
        // Losses: NEGATIVE percentage (this was the bug!)
        movePct = bigMove
          ? -randomBetween(sl * 1.5, sl * 3) // occasional big losses
          : -randomBetween(sl * 0.6, sl * 1.2); // normal losers
      }

      const profit = movePct * card.amount;
      const actualIsWin = profit > 0; // Use actual profit to determine win/loss
      const newBalance = portfolio.balance + profit;
      const newPnl = portfolio.pnl + profit;
      const newTotalTrades = portfolio.totalTrades + 1;
      const newWins = actualIsWin ? portfolio.wins + 1 : portfolio.wins;
      const newLosses = !actualIsWin ? portfolio.losses + 1 : portfolio.losses;
      const newWinRate = newWins / newTotalTrades;
      
      // Fix streak logic
      const newStreak = actualIsWin ? portfolio.streak + 1 : 0;
      const newConsecutiveLosses = !actualIsWin ? portfolio.consecutiveLosses + 1 : 0;

      // Calculate XP earned
      const xpEarned = calculateXP(profit, newStreak);
      const newTotalXP = portfolio.totalXP + xpEarned;
      
      // Calculate new level and progress
      const { level: newLevel, progress: newLevelProgress } = calculateLevelAndProgress(newTotalXP);

      const newTrade: Trade = {
        id: card.id,
        symbol: card.symbol,
        action: card.action,
        amount: card.amount,
        profit,
        timestamp: new Date().toISOString(),
      };

      const newPortfolio: StoredPortfolio = {
        balance: newBalance,
        pnl: newPnl,
        totalTrades: newTotalTrades,
        winRate: newWinRate,
        streak: newStreak,
        consecutiveLosses: newConsecutiveLosses,
        totalXP: newTotalXP,
        level: newLevel,
        levelProgress: newLevelProgress,
        wins: newWins,
        losses: newLosses,
        trades: [newTrade, ...portfolio.trades],
      };

      setPortfolio(newPortfolio);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newPortfolio));

      // Debug logging
      console.log('Trade executed:', {
        symbol: card.symbol,
        profit,
        actualIsWin,
        newStreak,
        newConsecutiveLosses,
        xpEarned,
      });

      // Trigger notifications based on trade results
      setTimeout(() => {
        // Check for big win (>$50)
        if (profit > 50) {
          sendBigWinNotification(profit, newStreak);
        }
        
        // Check for agent warnings
        if (newConsecutiveLosses >= 3) {
          sendAgentWarningNotification('3 losses in a row', 'PAUSE_REAL');
        }
        
        // Daily streak notification (mock - in real app, calculate actual streak)
        if (newStreak > 0 && Math.random() < 0.1) { // 10% chance
          sendDailyStreakNotification();
        }
      }, 1000);

      return newPortfolio;
    },
    [portfolio]
  );

  return {
    portfolio: {
      balance: portfolio.balance,
      pnl: portfolio.pnl,
      totalTrades: portfolio.totalTrades,
      winRate: portfolio.winRate,
      streak: portfolio.streak,
      consecutiveLosses: portfolio.consecutiveLosses,
      totalXP: portfolio.totalXP,
      level: portfolio.level,
      levelProgress: portfolio.levelProgress,
    } as Portfolio,
    wins: portfolio.wins,
    losses: portfolio.losses,
    trades: portfolio.trades,
    executeTrade,
    hydrated,
  };
}

