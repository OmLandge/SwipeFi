import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { WalletProvider } from '../contexts/WalletContext';
import { initializeNotifications, requestNotificationPermissions } from '../utils/notifications';
import { useEffect } from 'react';

export default function RootLayout() {
  useEffect(() => {
    // Request notification permissions immediately on app start
    const setupNotifications = async () => {
      try {
        const granted = await requestNotificationPermissions();
        console.log('Notification permissions granted:', granted);
        await initializeNotifications();
      } catch (error) {
        console.error('Failed to setup notifications:', error);
      }
    };
    
    setupNotifications();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0f0f23' }}>
      <WalletProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#0f0f23' },
          }}
        />
      </WalletProvider>
    </GestureHandlerRootView>
  );
}

