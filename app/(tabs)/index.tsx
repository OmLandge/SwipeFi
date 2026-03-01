import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useWallet } from '../../contexts/WalletContext';

export default function HomeScreen() {
  const { publicKey, isConnected, connecting, connectWallet, disconnectWallet } = useWallet();

  const handleConnectWallet = async () => {
    try {
      await connectWallet();
    } catch (error) {
      console.error('Wallet connection failed:', error);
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
});

