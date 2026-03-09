import { useCallback, useState } from 'react';

export interface TradeCard {
  id: string;
  token: string;
  symbol: string;
  action: 'buy' | 'sell';
  amount: number;
  tp: number;
  sl: number;
  currentPrice?: number;
  imageUri?: ReturnType<typeof require>;
  description: string;
}

const MEME_TOKENS = [
  'BONK', 'WIF', 'POPCAT', 'MEW', 'PEPE',
  'FLOKI', 'SHIB', 'DOGE', 'PONKE', 'BOME',
  'SLERF', 'SAMO', 'HOSKY', 'BABYDOGE', 'TURBO',
  'CORGIAI', 'MEME', 'GME', 'AMC', 'BONK2',
];

const TRADING_IMAGES = [
  require('../assets/images/nft1.jpg'),
  require('../assets/images/nft2.jpg'),
  require('../assets/images/nft3.jpg'),
  require('../assets/images/nft4.jpg'),
  require('../assets/images/nft5.jpg'),
  require('../assets/images/nft6.jpg'),
  require('../assets/images/nft7.jpg'),
  require('../assets/images/nft8.jpg'),
  require('../assets/images/nft9.jpg'),
  require('../assets/images/nft10.jpg'),
];

let lastUsedImageIndex: number | null = null;

function getRandomTradingImageNoRepeat() {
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

    const tp = randomBetween(0.12, 0.35);
    const sl = randomBetween(0.05, 0.18);

    const amount = Number(randomBetween(0.5, 3.5).toFixed(2));
    const currentPrice = Number(randomBetween(0.0005, 5).toFixed(4));

    // Generate dynamic description based on trade action
    const description = action === 'sell' 
      ? `${symbol} sell for $${amount} with TP at ${(tp * 100).toFixed(1)}% and SL at ${(sl * 100).toFixed(1)}%`
      : `${symbol} buy for $${amount} with TP at ${(tp * 100).toFixed(1)}% and SL at ${(sl * 100).toFixed(1)}%`;

    cards.push({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
      token: base,
      symbol,
      action,
      amount,
      tp,
      sl,
      currentPrice,
      imageUri: getRandomTradingImageNoRepeat(),
      description,
    });
  }

  return cards;
}

export function useTradeCards() {
  const [cards, setCards] = useState<TradeCard[]>(() => createMockCards());

  const addMoreCards = useCallback(() => {
    const newCards = createMockCards(10);
    setCards((prev) => [...prev, ...newCards]);
  }, []);

  const removeCard = useCallback((id: string) => {
    setCards((prev) => {
      const newCards = prev.filter((card) => card.id !== id);
      if (newCards.length <= 2) {
        setTimeout(() => {
          addMoreCards();
        }, 500);
      }
      return newCards;
    });
  }, [addMoreCards]);

  const skipCard = useCallback((id: string) => {
    setCards((prev) => {
      const found = prev.find((card) => card.id === id);
      if (!found) return prev;
      const remaining = prev.filter((card) => card.id !== id);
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
    addMoreCards,
    remainingCount: cards.length,
  };
}