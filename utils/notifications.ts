import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const NOTIFICATION_PERMISSIONS_KEY = '@swipefi/notification_permissions';

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  try {
    console.log('Requesting notification permissions...');
    
    // Request permissions - this should show native dialog
    const { status } = await Notifications.requestPermissionsAsync();
    
    console.log('Permission status:', status);
    
    if (status !== 'granted') {
      console.warn('Notification permissions not granted:', status);
      return null;
    }
    
    await AsyncStorage.setItem(NOTIFICATION_PERMISSIONS_KEY, 'true');
    console.log('Notification permissions granted successfully!');
    return 'granted';
  } catch (error) {
    console.error('Failed to request notification permissions:', error);
    return null;
  }
}

export async function checkNotificationPermissions(): Promise<boolean> {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_PERMISSIONS_KEY);
    if (stored === 'true') return true;
    
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Failed to check notification permissions:', error);
    return false;
  }
}

// Local Notifications - Perfect for Hackathons

// Schedule a notification for trade execution
export async function notifyTradeExecuted(symbol: string, amount: number, profit: number): Promise<void> {
  const hasPermissions = await checkNotificationPermissions();
  if (!hasPermissions) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: profit > 0 ? '🎉 Trade Profitable!' : '📉 Trade Executed',
        body: `${symbol}: ${profit > 0 ? '+' : ''}$${Math.abs(profit).toFixed(2)} (${amount} USDC)`,
        data: { symbol, amount, profit, type: 'trade' },
        sound: 'default',
      },
      trigger: null, // null = immediate
    });
  } catch (error) {
    console.error('Failed to send trade notification:', error);
  }
}

// Schedule a big win notification
export async function notifyBigWin(amount: number, streak: number): Promise<void> {
  const hasPermissions = await checkNotificationPermissions();
  if (!hasPermissions) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🔥 New Personal Best!',
        body: `Amazing trade! +$${amount.toFixed(2)} profit - ${streak} day streak!`,
        data: { amount, streak, type: 'big_win' },
        sound: 'default',
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Failed to send big win notification:', error);
  }
}

// Schedule agent warning notification
export async function notifyAgentWarning(message: string, action: string): Promise<void> {
  const hasPermissions = await checkNotificationPermissions();
  if (!hasPermissions) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '⚠️ Risk Alert',
        body: `${message}. ${action === 'PAUSE_REAL' ? 'Switching to sim mode.' : 'Review your strategy.'}`,
        data: { message, action, type: 'agent_warning' },
        sound: 'default',
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Failed to send agent warning notification:', error);
  }
}

// Schedule daily streak reminder
export async function scheduleDailyStreakReminder(hour: number = 9, minute: number = 0): Promise<void> {
  const hasPermissions = await checkNotificationPermissions();
  if (!hasPermissions) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🔥 Daily Streak Active!',
        body: 'Complete 3 trades today to keep your streak going!',
        data: { type: 'daily_streak' },
      },
      trigger: {
        hour,
        minute,
        repeats: true,
      } as any,
    });
  } catch (error) {
    console.error('Failed to schedule daily streak reminder:', error);
  }
}

// Schedule portfolio check reminder
export async function schedulePortfolioCheckReminder(hour: number = 18, minute: number = 0): Promise<void> {
  const hasPermissions = await checkNotificationPermissions();
  if (!hasPermissions) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '📊 Portfolio Check',
        body: 'Time to review your trading performance today!',
        data: { type: 'portfolio_check' },
      },
      trigger: {
        hour,
        minute,
        repeats: true,
      } as any,
    });
  } catch (error) {
    console.error('Failed to schedule portfolio check reminder:', error);
  }
}

// Schedule price check notification (every 4 hours)
export async function schedulePriceCheck(): Promise<void> {
  const hasPermissions = await checkNotificationPermissions();
  if (!hasPermissions) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💰 Market Update',
        body: 'Check latest market conditions in SwipeFi',
        data: { type: 'price_check' },
      },
      trigger: {
        seconds: 14400, // every 4 hours
        repeats: true,
      } as any,
    });
  } catch (error) {
    console.error('Failed to schedule price check:', error);
  }
}

// Cancel all scheduled notifications
export async function cancelAllScheduledNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Failed to cancel all notifications:', error);
  }
}

// Get scheduled notifications
export async function getScheduledNotifications() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Failed to get scheduled notifications:', error);
    return [];
  }
}

export async function initializeNotifications(): Promise<void> {
  try {
    // Set notification handler for when app is in foreground
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        console.log('Notification received:', notification);
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        };
      },
    });
  } catch (error) {
    console.error('Failed to initialize notifications:', error);
  }
}

// Export for backward compatibility
export const requestNotificationPermissions = registerForPushNotifications;
export const sendBigWinNotification = notifyBigWin;
export const sendAgentWarningNotification = notifyAgentWarning;
export const sendDailyStreakNotification = () => scheduleDailyStreakReminder();
