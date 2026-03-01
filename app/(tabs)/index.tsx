import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useWallet } from '../../contexts/WalletContext';
import { checkNotificationPermissions, requestNotificationPermissions } from '../../utils/notifications';

export default function HomeScreen() {
  const { publicKey, isConnected, connecting, connectWallet, disconnectWallet } = useWallet();
  const [notificationEnabled, setNotificationEnabled] = useState(false);

  useEffect(() => {
    const checkPermissions = async () => {
      const enabled = await checkNotificationPermissions();
      setNotificationEnabled(enabled);
    };
    checkPermissions();
  }, []);

  const handleConnectWallet = async () => {
    try {
      await connectWallet();
    } catch (error) {
      console.error('Wallet connection failed:', error);
    }
  };

  const handleRequestNotifications = async () => {
    try {
      const granted = await requestNotificationPermissions();
      setNotificationEnabled(granted !== null);
    } catch (error) {
      console.error('Failed to request notifications:', error);
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SWIPE TO TRADE</Text>
      
      {connecting ? (
        <View style={[styles.button, styles.connecting]}>
          <ActivityIndicator size="small" color="#f9fafb" />
          <Text style={styles.buttonText}>Connecting...</Text>
        </View>
      ) : !isConnected ? (
        <TouchableOpacity 
          activeOpacity={0.9} 
          style={[styles.button, styles.disconnected]}
          onPress={handleConnectWallet}
        >
          <Text style={styles.buttonText}>Connect Wallet</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.walletInfo}>
          <View style={styles.addressContainer}>
            <Text style={styles.addressLabel}>Connected</Text>
            <Text style={styles.address}>{formatAddress(publicKey!)}</Text>
          </View>
          <TouchableOpacity 
            activeOpacity={0.9} 
            style={styles.disconnectButton}
            onPress={disconnectWallet}
          >
            <Text style={styles.disconnectText}>Disconnect</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {/* Notification Status */}
      <View style={styles.notificationStatus}>
        <Text style={styles.notificationText}>Notifications</Text>
        <Text style={[styles.statusText, notificationEnabled ? styles.enabled : styles.disabled]}>
          {notificationEnabled ? '✅ Enabled' : '❌ Disabled'}
        </Text>
        {!notificationEnabled && (
          <TouchableOpacity 
            style={styles.enableButton}
            onPress={handleRequestNotifications}
          >
            <Text style={styles.enableButtonText}>Enable</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#f9fafb',
    letterSpacing: 3,
    marginBottom: 32,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 999,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
  disconnected: {
    backgroundColor: '#4f46e5',
  },
  connecting: {
    backgroundColor: '#6b7280',
  },
  buttonText: {
    color: '#f9fafb',
    fontSize: 16,
    fontWeight: '600',
  },
  walletInfo: {
    alignItems: 'center',
    gap: 20,
  },
  addressContainer: {
    alignItems: 'center',
    gap: 8,
  },
  addressLabel: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
  },
  address: {
    fontSize: 16,
    color: '#f9fafb',
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  disconnectButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#dc2626',
  },
  disconnectText: {
    color: '#f9fafb',
    fontSize: 14,
    fontWeight: '600',
  },
  notificationStatus: {
    marginTop: 40,
    alignItems: 'center',
    gap: 8,
  },
  notificationText: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  enabled: {
    color: '#22c55e',
  },
  disabled: {
    color: '#ef4444',
  },
  enableButton: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#22c55e',
  },
  enableButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});

