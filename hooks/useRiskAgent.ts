import { useCallback, useMemo } from 'react';
import { useSimPortfolio } from './useSimPortfolio';
import { useWallet } from '../contexts/WalletContext';

export type RiskStatus = 'safe' | 'warning' | 'danger';

export interface RiskAgentResult {
  status: RiskStatus;
  message: string;
  action?: string;
}

export function useRiskAgent(): RiskAgentResult {
  const { portfolio } = useSimPortfolio();
  const { isRealMode } = useWallet();

  const riskAnalysis = useMemo(() => {
    const rules = [];

    // Rule 1: 3+ consecutive losses → "PAUSE_REAL"
    if (portfolio.consecutiveLosses >= 3) {
      rules.push({
        status: 'danger',
        message: '3 consecutive losses detected',
        action: 'PAUSE_REAL',
      });
    }

    // Rule 2: Daily drawdown >10% → "REDUCE_SIZE"
    const dailyDrawdown = calculateDailyDrawdown(portfolio);
    if (dailyDrawdown > 0.10) {
      rules.push({
        status: 'warning',
        message: `${Math.round(dailyDrawdown * 100)}% daily drawdown`,
        action: 'REDUCE_SIZE',
      });
    }

    // Rule 3: Portfolio >50% in 1 token → "DIVERSIFY"
    if (hasConcentrationRisk(portfolio)) {
      rules.push({
        status: 'warning',
        message: 'Portfolio concentration risk detected',
        action: 'DIVERSIFY',
      });
    }

    // Rule 4: No trades in 48h → "DAILY_CHALLENGE"
    if (hasNoRecentActivity(portfolio)) {
      rules.push({
        status: 'warning',
        message: 'No trading activity in 48 hours',
        action: 'DAILY_CHALLENGE',
      });
    }

    // Return the highest priority risk
    if (rules.length === 0) {
      return {
        status: 'safe' as RiskStatus,
        message: 'All systems operational',
      };
    }

    // Priority: danger > warning > safe
    const dangerRule = rules.find(r => r.status === 'danger') as { status: RiskStatus; message: string; action?: string } | undefined;
    const warningRule = rules.find(r => r.status === 'warning') as { status: RiskStatus; message: string; action?: string } | undefined;
    
    return dangerRule || warningRule || { status: 'safe' as RiskStatus, message: 'All systems operational' };
  }, [portfolio]);

  return riskAnalysis;
}

// Helper functions
function calculateDailyDrawdown(portfolio: any): number {
  // Mock implementation - in real app, calculate from daily high
  const mockDrawdown = Math.random() * 0.15; // 0-15% drawdown
  return portfolio.consecutiveLosses > 0 ? Math.max(mockDrawdown, 0.05) : mockDrawdown;
}

function hasConcentrationRisk(portfolio: any): boolean {
  // Mock implementation - in real app, analyze token distribution
  return Math.random() < 0.3; // 30% chance of concentration risk
}

function hasNoRecentActivity(portfolio: any): boolean {
  if (!portfolio.trades || portfolio.trades.length === 0) return true;
  
  const latestTrade = portfolio.trades[0];
  if (!latestTrade) return true;
  
  const tradeTime = new Date(latestTrade.timestamp).getTime();
  const now = Date.now();
  const hoursSinceLastTrade = (now - tradeTime) / (1000 * 60 * 60);
  
  return hoursSinceLastTrade > 48;
}
