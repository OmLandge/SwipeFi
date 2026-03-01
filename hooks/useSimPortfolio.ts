import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { sendDailyStreakNotification, sendAgentWarningNotification, sendBigWinNotification } from '../utils/notifications';
import type { TradeCard } from './useTradeCards';

export interface Portfolio {
  balance: number; // 1000 USDC
  pnl: number; // cumulative PnL
  totalTrades: number;
  winRate: number; // 0.62
  streak: number; // current consecutive wins
  consecutiveLosses: number;
}

export interface SimTrade {
  id: string;
  symbol: string;
  action: 'buy' | 'sell';
  amount: number;
  profit: number;
  timestamp: string;
}

type StoredPortfolio = Portfolio & {
  wins: number;
  losses: number;
  trades: SimTrade[];
};

const STORAGE_KEY = '@swipefi/portfolio';

const DEFAULT_PORTFOLIO: StoredPortfolio = {
  balance: 1000,
  pnl: 0,
  totalTrades: 0,
  winRate: 0,
  streak: 0,
  consecutiveLosses: 0,
  wins: 0,
  losses: 0,
  trades: [],
};

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export function useSimPortfolio() {
  const [portfolio, setPortfolio] =
    useState<StoredPortfolio>(DEFAULT_PORTFOLIO);
  const [hydrated, setHydrated] = useState(false);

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

  const executeTrade = useCallback((card: TradeCard) => {
    setPortfolio((prev) => {
      const pWin = 0.6;
      const isWin = Math.random() < pWin;
      const bigMove = Math.random() < 0.12;

      const tp = card.tp || 0.15;
      const sl = card.sl || 0.08;

      let movePct: number;
      if (isWin) {
        // Wins: mostly around TP with some big runners
        movePct = bigMove
          ? randomBetween(tp * 1.5, tp * 3) // occasional big wins
          : randomBetween(tp * 0.4, tp); // normal winners
      } else {
        // Losses: around SL with some larger drawdowns
        movePct =
          -1 *
          (bigMove
            ? randomBetween(sl * 2, sl * 4) // big loss
            : randomBetween(sl * 0.4, sl)); // normal loss
      }

      const riskAmount = card.amount;
      const profit = riskAmount * movePct;

      const balance = Math.max(0, prev.balance + profit);
      const pnl = prev.pnl + profit;

      const totalTrades = prev.totalTrades + 1;
      const wins = prev.wins + (profit > 0 ? 1 : 0);
      const losses = prev.losses + (profit <= 0 ? 1 : 0);

      const winRate = totalTrades > 0 ? wins / totalTrades : 0;
      const streak = profit > 0 ? prev.streak + 1 : 0;
      const consecutiveLosses = profit <= 0 ? prev.consecutiveLosses + 1 : 0;

      const trade: SimTrade = {
        id: `${Date.now()}-${card.id}`,
        symbol: card.symbol,
        action: card.action,
        amount: card.amount,
        profit,
        timestamp: new Date().toISOString(),
      };

      const trades = [trade, ...(prev.trades ?? [])].slice(0, 50);

      const newPortfolio = {
        balance,
        pnl,
        totalTrades,
        winRate,
        streak,
        consecutiveLosses,
        wins,
        losses,
        trades,
      };

      // Trigger notifications based on trade results
      setTimeout(() => {
        // Check for big win (>$50)
        if (profit > 50) {
          sendBigWinNotification(profit, streak);
        }
        
        // Check for agent warnings
        if (consecutiveLosses >= 3) {
          sendAgentWarningNotification('3 losses in a row', 'PAUSE_REAL');
        }
        
        // Daily streak notification (mock - in real app, calculate actual streak)
        if (streak > 0 && Math.random() < 0.1) { // 10% chance
          sendDailyStreakNotification();
        }
      }, 1000);

      return newPortfolio;
    });
  }, []);

  return {
    portfolio: {
      balance: portfolio.balance,
      pnl: portfolio.pnl,
      totalTrades: portfolio.totalTrades,
      winRate: portfolio.winRate,
      streak: portfolio.streak,
      consecutiveLosses: portfolio.consecutiveLosses,
    } as Portfolio,
    wins: portfolio.wins,
    losses: portfolio.losses,
    trades: portfolio.trades,
    executeTrade,
    hydrated,
  };
}

