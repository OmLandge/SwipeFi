import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Connection } from '@solana/web3.js';
import { PublicKey } from '@solana/web3.js';
import { 
  transact,
  Web3MobileWallet,
} from '@solana-mobile/mobile-wallet-adapter-protocol-web3js';
import { 
  clusterApiUrl,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';

const APP_IDENTITY = {
  name: 'SwipeFi',
  uri: 'https://swipefi.app',
  icon: 'favicon.ico',
};

export interface WalletContextType {
  publicKey: string | null;
  isConnected: boolean;
  isRealMode: boolean;
  connecting: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  toggleMode: () => void;
  setIsRealMode: (mode: boolean) => void;
  balance: number; // Real balance from Solana
  walletName: string | null; 
  username: string | null; 
  connection: Connection;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const WALLET_STORAGE_KEY = '@swipefi/wallet';
const MODE_STORAGE_KEY = '@swipefi/mode';

// Random username list for traders
const TRADER_USERNAMES = [
  'solghost',
  'cryptodrifter',
  'hashwanderer',
  'mintyshade',
  'blocknomad',
  'voidtrader',
  'chainrunner',
  'ghostledger',
  'tokendrifter',
  'cryptoflick',
  'shadowmint',
  'solchaser',
];

// Generate a consistent username based on wallet public key
function generateTraderUsername(publicKey: string): string {
  // Use the public key to generate a consistent index
  let hash = 0;
  for (let i = 0; i < publicKey.length; i++) {
    const char = publicKey.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  const index = Math.abs(hash) % TRADER_USERNAMES.length;
  return TRADER_USERNAMES[index];
}

// Helper function to convert base64 to uint8array in React Native
function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [isRealMode, setIsRealMode] = useState(false);
  const [balance, setBalance] = useState(0);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connection] = useState(() => new Connection(clusterApiUrl('mainnet-beta'), 'confirmed'));

  // Load saved wallet and mode on startup
  useEffect(() => {
    const loadStoredData = async () => {
      try {
        const storedWallet = await AsyncStorage.getItem(WALLET_STORAGE_KEY);
        const storedMode = await AsyncStorage.getItem(MODE_STORAGE_KEY);
        
        if (storedWallet) {
          const walletData = JSON.parse(storedWallet);
          setPublicKey(walletData.publicKey);
          setWalletName(walletData.walletName);
          setUsername(walletData.username || null);
        }
        
        if (storedMode) {
          setIsRealMode(storedMode === 'true');
        }
      } catch (error) {
        console.warn('Failed to load wallet data from storage:', error);
      }
    };

    loadStoredData();
  }, []);

  // Save wallet and mode to storage whenever they change
  useEffect(() => {
    if (publicKey && walletName) {
      AsyncStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify({ 
        publicKey, 
        walletName, 
        username 
      })).catch(console.warn);
    } else {
      AsyncStorage.removeItem(WALLET_STORAGE_KEY).catch(console.warn);
    }
  }, [publicKey, walletName, username]);

  useEffect(() => {
    AsyncStorage.setItem(MODE_STORAGE_KEY, isRealMode.toString()).catch(console.warn);
  }, [isRealMode]);

  // Get real balance from Solana when in real mode
  useEffect(() => {
    const fetchBalance = async () => {
      if (publicKey && isRealMode) {
        try {
          const pubkey = new PublicKey(publicKey);
          const balanceLamports = await connection.getBalance(pubkey);
          setBalance(balanceLamports / LAMPORTS_PER_SOL);
        } catch (error) {
          console.warn('Failed to fetch balance:', error);
          setBalance(0);
        }
      } else {
        setBalance(0);
      }
    };

    fetchBalance();
  }, [publicKey, isRealMode, connection]);

  const connectWallet = async () => {
    setConnecting(true);
    try {
      const authResult = await transact(
        async (wallet: Web3MobileWallet) => {
          // This opens Phantom, shows an "Authorize" dialog
          // User taps "Approve" → we get their public key
          const result = await wallet.authorize({
            chain: 'solana:mainnet-beta',
            identity: APP_IDENTITY,
          });
          return result;
        }
      );

      // authResult.accounts[0].address is a base64 public key
      const publicKeyBytes = base64ToUint8Array(authResult.accounts[0].address);
      const pubkey = new PublicKey(publicKeyBytes);
      const publicKeyString = pubkey.toBase58();
      
      // Try to get username from wallet auth result
      let walletUsername: string | null = null;
      
      // Generate a consistent username based on the public key
      walletUsername = generateTraderUsername(publicKeyString);
      
      setPublicKey(publicKeyString);
      setWalletName('Mobile Wallet');
      setUsername(walletUsername);
      
      console.log('Wallet connected:', { 
        publicKey: publicKeyString, 
        walletName: 'Mobile Wallet',
        username: walletUsername 
      });
    } catch (error: any) {
      console.error('Connect failed:', error);
      throw error;
    } finally {
      setConnecting(false);
    }
  };

  const disconnectWallet = async () => {
    try {
      // TODO: Implement real deauthorization if needed
      console.log('Wallet disconnected');
    } catch (error) {
      console.warn('Failed to disconnect wallet:', error);
    }
    
    setPublicKey(null);
    setWalletName(null);
    setUsername(null);
    setBalance(0);
    setIsRealMode(false); // Reset to sim mode when disconnected
  };

  const toggleMode = () => {
    if (publicKey) {
      setIsRealMode(!isRealMode);
    }
  };

  const value: WalletContextType = {
    publicKey,
    isConnected: !!publicKey,
    isRealMode,
    connecting,
    connectWallet,
    disconnectWallet,
    toggleMode,
    setIsRealMode,
    balance,
    walletName,
    username,
    connection,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
