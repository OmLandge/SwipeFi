import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { WalletProvider } from '../contexts/WalletContext';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { initializeNotifications } from '../utils/notifications';

// Initialize notifications on app start
initializeNotifications().catch(console.error);

export default function RootLayout() {
  return (
    <ErrorBoundary>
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
    </ErrorBoundary>
  );
}

