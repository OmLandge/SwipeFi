import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Alert, 
  RefreshControl,
  ScrollView,
  Dimensions,
  Image,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useWallet } from '../../contexts/WalletContext';
import { useSimPortfolio } from '../../hooks/useSimPortfolio';
import { checkNotificationPermissions, requestNotificationPermissions } from '../../utils/notifications';
import { AnimatedButton } from '../../components/AnimatedButton';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useErrorHandler } from '../../hooks/useErrorHandler';
import { LinearGradient } from 'expo-linear-gradient';

export default function HomeScreen() {
  const { publicKey, isConnected, connecting, connectWallet, disconnectWallet, balance, isRealMode } = useWallet();
  const { portfolio } = useSimPortfolio();
  const { handleError, hasError, clearError } = useErrorHandler();
  const insets = useSafeAreaInsets();
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Mock top performing coins data
  const topCoins = [
    { symbol: 'BTC', name: 'Bitcoin', price: 69103.30, change: 5.2, image: require('../../assets/coins/btc.webp') },
    { symbol: 'ETH', name: 'Ethereum', price: 2022.78, change: 3.8, image: require('../../assets/coins/eth.webp') },
    { symbol: 'SOL', name: 'Solana', price: 85.92, change: 8.1, image: require('../../assets/coins/sol.webp') },
    { symbol: 'BNB', name: 'Binance Coin', price: 636.45, change: 2.3, image: require('../../assets/coins/bnb.webp') },
    { symbol: 'HYPE', name: 'Hyperliquid', price: 33.18, change: 6.7, image: require('../../assets/coins/hype.webp') },
    { symbol: 'MON', name: 'Monad', price: 0.021, change: 4.5, image: require('../../assets/coins/mon-2.webp') },
    { symbol: 'USDT', name: 'US dollar coin', price: 0.99, change: 3.2, image: require('../../assets/coins/usdt.webp') },
    { symbol: 'WIFF', name: 'Dogwifhat', price: 0.17, change: 2.9, image: require('../../assets/coins/wif.webp') },
  ];

  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const enabled = await checkNotificationPermissions();
        setNotificationEnabled(enabled);
      } catch (error) {
        handleError(error as Error, 'checking notification permissions');
      }
    };
    checkPermissions();
  }, [handleError]);

  const handleConnectWallet = async () => {
    setLoading(true);
    try {
      await connectWallet();
    } catch (error) {
      handleError(error as Error, 'connecting wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestNotifications = async () => {
    setLoading(true);
    try {
      const granted = await requestNotificationPermissions();
      setNotificationEnabled(granted !== null);
    } catch (error) {
      handleError(error as Error, 'requesting notification permissions');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    clearError();
    setRefreshing(true);
    // Reset component state
    setTimeout(() => setRefreshing(false), 1000);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  if (hasError) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="warning" size={64} color="#ef4444" style={styles.errorIcon} />
        <Text style={styles.errorTitle}>Something went wrong</Text>
        <Text style={styles.errorText}>Please check the console for details and try again.</Text>
        <AnimatedButton
          title="Try Again"
          onPress={handleRetry}
          style={styles.retryButton}
        />
      </View>
    );
  }

  if (loading) {
    return <LoadingSpinner text="Loading..." />;
  }

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRetry} />
      }
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* App Name Header */}
      <View style={styles.header}>
        <Image source={require('../../assets/SwipeFiLogo.png')} style={styles.appLogo} />
      </View>
      
      {/* Wallet Connection Section */}
      {connecting ? (
        <LoadingSpinner text="Connecting..." />
      ) : !isConnected ? (
        <View style={styles.connectButtonContainer}>
          <AnimatedButton
            title="Connect Wallet"
            onPress={handleConnectWallet}
            style={styles.connectButton}
            textStyle={styles.connectText}
          />
        </View>
      ) : (
        <View style={styles.walletSection}>
          <View style={styles.addressContainer}>
            <Text style={styles.addressLabel}>Connected</Text>
            <Text style={styles.address}>{formatAddress(publicKey!)}</Text>
          </View>
          <AnimatedButton
            title="Disconnect"
            onPress={disconnectWallet}
            style={styles.disconnectButton}
            textStyle={styles.disconnectText}
          />
        </View>
      )}

      {/* Balance Card - Only show when connected */}
      {isConnected && (
        <LinearGradient
          colors={portfolio.pnl >= 0 ? ['#052e16', '#0a0a0f'] : ['#450a0a', '#0a0a0f']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.balanceCard}
        >
          <Text style={styles.balanceLabel}>PORTFOLIO BALANCE</Text>
          <Text style={styles.balanceAmount}>
            ${isRealMode ? balance.toFixed(2) : portfolio.balance.toFixed(2)}
          </Text>
          <Text style={styles.balanceMode}>
            {isRealMode ? (
              <View style={styles.modeContainer}>
                <Ionicons name="flash" size={12} color="#f59e0b" />
                <Text style={styles.modeText}>REAL MODE</Text>
              </View>
            ) : (
              <View style={styles.modeContainer}>
                <Ionicons name="game-controller" size={12} color="#818cf8" />
                <Text style={styles.modeText}>SIM MODE</Text>
              </View>
            )}
          </Text>
          <Text style={[
            styles.balancePnl,
            { color: portfolio.pnl >= 0 ? '#22c55e' : '#ef4444' }
          ]}>
            {portfolio.pnl >= 0 ? (
              <View style={styles.pnlContainer}>
                <Ionicons name="trending-up" size={14} color="#22c55e" />
                <Text style={[styles.pnlText, { color: '#22c55e' }]}>${Math.abs(portfolio.pnl).toFixed(2)}</Text><Text style={{color: '#9ca3af', fontSize: 12, justifyContent: 'flex-end'}}> all-time P&L</Text>
              </View>
            ) : (
              <View style={styles.pnlContainer}>
                <Ionicons name="trending-down" size={14} color="#ef4444" />
                <Text style={[styles.pnlText, { color: '#ef4444' }]}>${Math.abs(portfolio.pnl).toFixed(2)}</Text><Text style={{color: '#9ca3af', fontSize: 12}}> All-time P&L</Text>
              </View>
            )}
          </Text>
        </LinearGradient>
      )}

      {/* Top Performing Coins */}
      <View style={styles.coinsSection}>
        <View style={styles.sectionTitleContainer}>
          <Ionicons name="flame" size={16} color="#f59e0b" />
          <Text style={styles.sectionTitle}>Top Performing Coins</Text>
        </View>
        {topCoins.map((coin, index) => (
          <View key={coin.symbol} style={styles.coinRow}>
            <View style={styles.coinLeft}>
              <Image source={coin.image} style={styles.coinIcon} />
              <View>
                <Text style={styles.coinSymbol}>{coin.symbol}</Text>
                <Text style={styles.coinName}>{coin.name}</Text>
              </View>
            </View>
            <View style={styles.coinRight}>
              <Text style={styles.coinPrice}>${coin.price.toLocaleString()}</Text>
              <Text style={[
                styles.coinChange,
                { color: coin.change > 0 ? '#22c55e' : '#ef4444' }
              ]}>
                {coin.change > 0 ? '+' : ''}{coin.change}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  appLogo: {
    width: 120,
    height: 40,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#f9fafb',
    marginBottom: 24,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  
  // Wallet Section
  walletSection: {
    alignItems: 'center',
    marginBottom: 20,
    justifyContent: 'center',
  },
  addressContainer: {
    backgroundColor: '#111118',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1e1e30',
    alignItems: 'center',
    minWidth: '80%',
  },
  addressLabel: {
    fontSize: 12,
    color: '#4b5563',
    marginBottom: 4,
    fontWeight: '600',
  },
  address: {
    fontSize: 16,
    color: '#f9fafb',
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  connectButtonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 100
  },
  connectButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 20,
  },
  connectText: {
    color: '#f9fafb',
    fontSize: 12,
    fontWeight: '700',
  },
  disconnectButton: {
    backgroundColor: '#374151',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'center',
    marginLeft: 100
  },
  disconnectText: {
    color: '#f9fafb',
    fontSize: 12
  },

  // Balance Card
  balanceCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 2,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: '#f9fafb',
    marginBottom: 8,
    letterSpacing: -1,
  },
  balanceMode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#818cf8',
    marginBottom: 8,
  },
  modeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#818cf8',
  },
  balancePnl: {
    fontSize: 14,
    fontWeight: '700',
  },
  pnlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  pnlText: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Coins Section
  coinsSection: {
    backgroundColor: '#111118',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 16,
    marginBottom: 20,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f9fafb',
  },
  coinRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a28',
  },
  coinLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  coinIcon: {
    width: 30,
    height: 30,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#1a1a28',
    padding: 2,
  },
  coinSymbol: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f9fafb',
  },
  coinName: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 1,
  },
  coinRight: {
    alignItems: 'flex-end',
  },
  coinPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f9fafb',
  },
  coinChange: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },

  // Error styles
  errorContainer: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorIcon: {
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  retryButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
