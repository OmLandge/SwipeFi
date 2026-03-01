import { useCallback, useState } from 'react';

export interface TradeCard {
  id: string;
  token: string;
  symbol: string;
  action: 'buy' | 'sell';
  amount: number; // USDC
  tp: number; // e.g. 0.15 -> +15%
  sl: number; // e.g. 0.08 -> -8%
  currentPrice?: number;
  imageUri?: string; // Add image URI to card
  description: string;
}

const MEME_TOKENS = [
  'BONK',
  'WIF',
  'POPCAT',
  'MEW',
  'PEPE',
  'FLOKI',
  'SHIB',
  'DOGE',
  'PONKE',
  'BOME',
  'SLERF',
  'SAMO',
  'HOSKY',
  'BABYDOGE',
  'TURBO',
  'CORGIAI',
  'MEME',
  'GME',
  'AMC',
  'BONK2',
];

// Trading card images
const TRADING_IMAGES = [
  'https://cdn.dribbble.com/userupload/37628354/file/original-6233112139a88d7d43c5bfa3fd577b76.png',
  'https://cdn.dribbble.com/userupload/38507919/file/original-e3f89c0e0f407a8acd3d9f8892c38207.jpeg',
  'https://cdn.dribbble.com/userupload/16886635/file/original-a43906e8a7a3c2048b1894abbadd2caf.png',
  'https://cdn.dribbble.com/userupload/34783627/file/original-49d5fdf2843dd7658ba96f4581e2aea5.png',
  'https://cdn.dribbble.com/userupload/34169468/file/original-84036d33b561a42b3199e66dbf6098fb.jpg',
];

// Global tracker for last used image to prevent immediate repetition
let lastUsedImageIndex: number | null = null;

function getRandomTradingImageNoRepeat(): string {
  let randomIndex: number;
  
  do {
    randomIndex = Math.floor(Math.random() * TRADING_IMAGES.length);
  } while (randomIndex === lastUsedImageIndex && TRADING_IMAGES.length > 1);
  
  lastUsedImageIndex = randomIndex;
  return TRADING_IMAGES[randomIndex];
}

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function createMockCards(count = 20): TradeCard[] {
  const cards: TradeCard[] = [];

  for (let i = 0; i < count; i += 1) {
    const base = MEME_TOKENS[i % MEME_TOKENS.length];
    const symbol = `$${base}`;
    const action: 'buy' | 'sell' = Math.random() < 0.5 ? 'buy' : 'sell';

    const tp = randomBetween(0.12, 0.35); // 12–35%
    const sl = randomBetween(0.05, 0.18); // 5–18%

    const amount = Number(randomBetween(0.5, 3.5).toFixed(2));
    const currentPrice = Number(randomBetween(0.0005, 5).toFixed(4));

    cards.push({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
      token: base,
      symbol,
      action,
      amount,
      tp,
      sl,
      currentPrice,
      imageUri: getRandomTradingImageNoRepeat(), // Assign image at creation time
      description: "This is the trade description"
    });
  }

  return cards;
}

export function useTradeCards() {
  const [cards, setCards] = useState<TradeCard[]>(() => createMockCards());

  const addMoreCards = useCallback(() => {
    const newCards = createMockCards(10); // Add 10 more cards
    setCards((prev) => [...prev, ...newCards]);
  }, []);

  const removeCard = useCallback((id: string) => {
    setCards((prev) => {
      const newCards = prev.filter((card) => card.id !== id);
      
      // Auto-add more cards when running low (2 or fewer remaining)
      if (newCards.length <= 2) {
        setTimeout(() => {
          addMoreCards();
        }, 500); // Small delay for better UX
      }
      
      return newCards;
    });
  }, [addMoreCards]);

  const skipCard = useCallback((id: string) => {
    setCards((prev) => {
      const found = prev.find((card) => card.id === id);
      if (!found) return prev;
      const remaining = prev.filter((card) => card.id !== id);
      
      // Auto-add more cards when running low (2 or fewer remaining)
      if (remaining.length <= 2) {
        setTimeout(() => {
          addMoreCards();
        }, 500);
      }
      
      return [...remaining, found];
    });
  }, [addMoreCards]);

  const reset = useCallback(() => {
    setCards(createMockCards());
  }, []);

  return {
    cards,
    removeCard,
    skipCard,
    reset,
    addMoreCards, // Expose for manual control if needed
    remainingCount: cards.length, // Expose count for UI
  };
}

