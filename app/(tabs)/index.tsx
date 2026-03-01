import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, RefreshControl } from 'react-native';
import { useWallet } from '../../contexts/WalletContext';
import { checkNotificationPermissions, requestNotificationPermissions } from '../../utils/notifications';
import { AnimatedButton } from '../../components/AnimatedButton';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useErrorHandler } from '../../hooks/useErrorHandler';

export default function HomeScreen() {
  const { publicKey, isConnected, connecting, connectWallet, disconnectWallet } = useWallet();
  const { handleError, hasError, clearError } = useErrorHandler();
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
        <Text style={styles.errorIcon}>😵</Text>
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
    <View style={styles.container}>
      <Text style={styles.title}>SWIPE TO TRADE</Text>
      
      {connecting ? (
        <LoadingSpinner text="Connecting..." />
      ) : !isConnected ? (
        <AnimatedButton
          title="Connect Wallet"
          onPress={handleConnectWallet}
          style={styles.connectButton}
        />
      ) : (
        <View style={styles.walletInfo}>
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
      
      {/* Notification Status */}
      <View style={styles.notificationStatus}>
        <Text style={styles.notificationText}>Notifications</Text>
        <Text style={[styles.statusText, notificationEnabled ? styles.enabled : styles.disabled]}>
          {notificationEnabled ? '✅ Enabled' : '❌ Disabled'}
        </Text>
        {!notificationEnabled && (
          <AnimatedButton
            title="Enable"
            onPress={handleRequestNotifications}
            style={styles.enableButton}
            textStyle={styles.enableButtonText}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23', // Dark gradient start
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#f9fafb',
    marginBottom: 40,
    textAlign: 'center',
  },
  connectButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  walletInfo: {
    alignItems: 'center',
  },
  addressContainer: {
    backgroundColor: '#1a1a2e',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  addressLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 4,
  },
  address: {
    fontSize: 16,
    color: '#f9fafb',
    fontFamily: 'monospace',
  },
  disconnectButton: {
    backgroundColor: '#374151',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  disconnectText: {
    color: '#f9fafb',
  },
  notificationStatus: {
    marginTop: 40,
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  notificationText: {
    fontSize: 16,
    color: '#f9fafb',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 14,
    marginBottom: 12,
  },
  enabled: {
    color: '#22c55e',
  },
  disabled: {
    color: '#ef4444',
  },
  enableButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#22c55e',
  },
  enableButtonText: {
    color: '#22c55e',
  },
  // Error styles
  errorContainer: {
    flex: 1,
    backgroundColor: '#0f0f23',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorIcon: {
    fontSize: 64,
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
