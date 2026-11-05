/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OpportunityCandidate } from '../types/market.ts';
import { LeaderboardAsset } from '../types/regulatory.ts';

export interface LiveSourceStatus {
  id: string;
  name: string;
  category: 'EQUITIES_COMMODITIES' | 'CRYPTO_SPOT' | 'DEFI_TVL' | 'SENTIMENT' | 'FOREX_ECB' | 'SEC_REGULATORY';
  provider: string;
  endpoint: string;
  isFreeTier: boolean;
  status: 'ONLINE' | 'STANDBY';
  latencyMs: number;
  lastUpdated: string;
  livePayloadSample: Record<string, any>;
}

export interface LiveMultiSourceData {
  timestamp: string;
  sources: LiveSourceStatus[];
  equities: {
    spy: { price: number; changePct?: number };
    qqq: { price: number; changePct?: number };
    nvda: { price: number; changePct?: number };
    tsla?: { price: number; changePct?: number };
    us10y: { yield: number };
  };
  commodities: {
    gold: { price: number };
    crudeOil: { price: number };
  };
  crypto: {
    btc: { price: number; change24hPct?: number; volume24h?: number; bid?: number; ask?: number };
    eth: { price: number; change24hPct?: number; volume24h?: number; bid?: number; ask?: number };
    sol: { price: number; change24hPct?: number; volume24h?: number };
    sui: { price: number; change24hPct?: number; volume24h?: number };
  };
  defi: {
    totalTvlUsdBillion: number;
    ethereumTvlUsdBillion: number;
    solanaTvlUsdBillion: number;
    suiTvlUsdMillion: number;
  };
  sentiment: {
    cryptoFearGreedIndex: number;
    cryptoFearGreedClassification: string;
  };
  forex: {
    eurUsd: number;
    usdJpy: number;
    gbpUsd: number;
  };
  secEdgar: {
    nvdaLastForm: string;
    nvdaFilingDate: string;
    filingList: string[];
  };
}

/**
 * Fetch unified multi-source live data from backend endpoint
 */
export async function fetchLiveMultiSourceData(): Promise<LiveMultiSourceData | null> {
  try {
    const res = await fetch('/api/market/live-multi-source', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Live multi-source data fetch notice:', err);
    return null;
  }
}

/**
 * Sync real live prices across opportunity candidates
 */
export function applyLivePricesToCandidates(
  candidates: OpportunityCandidate[],
  live: LiveMultiSourceData
): OpportunityCandidate[] {
  return candidates.map((c) => {
    const copy = { ...c };
    if (c.symbol === 'NVDA' && live.equities.nvda?.price) {
      copy.currentPrice = live.equities.nvda.price;
      if (live.equities.nvda.changePct !== undefined) copy.change24h = live.equities.nvda.changePct;
    } else if (c.symbol === 'BTC' && live.crypto.btc?.price) {
      copy.currentPrice = live.crypto.btc.price;
      if (live.crypto.btc.change24hPct !== undefined) copy.change24h = live.crypto.btc.change24hPct;
    } else if (c.symbol === 'ETH' && live.crypto.eth?.price) {
      copy.currentPrice = live.crypto.eth.price;
      if (live.crypto.eth.change24hPct !== undefined) copy.change24h = live.crypto.eth.change24hPct;
    } else if (c.symbol === 'SOL' && live.crypto.sol?.price) {
      copy.currentPrice = live.crypto.sol.price;
      if (live.crypto.sol.change24hPct !== undefined) copy.change24h = live.crypto.sol.change24hPct;
    } else if (c.symbol === 'SUI' && live.crypto.sui?.price) {
      copy.currentPrice = live.crypto.sui.price;
      if (live.crypto.sui.change24hPct !== undefined) copy.change24h = live.crypto.sui.change24hPct;
    } else if (c.symbol === 'GOLD' && live.commodities.gold?.price) {
      copy.currentPrice = live.commodities.gold.price;
    } else if (c.symbol === 'BRENT' && live.commodities.crudeOil?.price) {
      copy.currentPrice = live.commodities.crudeOil.price;
    } else if (c.symbol === 'TSLA' && live.equities.tsla?.price) {
      copy.currentPrice = live.equities.tsla.price;
    }
    return copy;
  });
}
