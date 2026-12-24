import { useState } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface Market {
  asset: string;
  symbol: string;
  price: number;
  change24h: number;
  supplyApy: number;
  borrowApy: number;
  maxLtv: number;
  tvl: number;
  totalBorrowed: number;
  availableLiquidity: number;
  utilization: number;
}

const MARKETS: Market[] = [
  { asset: 'Solana', symbol: 'SOL', price: 142.30, change24h: 2.4, supplyApy: 4.20, borrowApy: 6.80, maxLtv: 60, tvl: 2_450_000, totalBorrowed: 1_200_000, availableLiquidity: 1_250_000, utilization: 49 },
  { asset: 'Jupiter', symbol: 'JUP', price: 0.82, change24h: -1.2, supplyApy: 5.10, borrowApy: 7.40, maxLtv: 50, tvl: 890_000, totalBorrowed: 420_000, availableLiquidity: 470_000, utilization: 47 },
  { asset: 'Bonk', symbol: 'BONK', price: 0.000021, change24h: 5.6, supplyApy: 6.50, borrowApy: 9.20, maxLtv: 40, tvl: 320_000, totalBorrowed: 180_000, availableLiquidity: 140_000, utilization: 56 },
  { asset: 'Raydium', symbol: 'RAY', price: 2.15, change24h: -0.8, supplyApy: 4.80, borrowApy: 7.10, maxLtv: 55, tvl: 560_000, totalBorrowed: 260_000, availableLiquidity: 300_000, utilization: 46 },
];

const money = (n: number) => n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(2)}`;

export default function Markets() {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'asset' | 'price' | 'supplyApy' | 'borrowApy' | 'tvl'>('tvl');
  const [selected, setSelected] = useState<Market | null>(null);

  const filtered = MARKETS
    .filter(m => m.asset.toLowerCase().includes(search.toLowerCase()) || m.symbol.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortKey === 'asset') return a.asset.localeCompare(b.asset);
      return (b[sortKey] as number) - (a[sortKey] as number);
    });

  const totalTvl = MARKETS.reduce((s, m) => s + m.tvl, 0);
  const totalBorrowed = MARKETS.reduce((s, m) => s + m.totalBorrowed, 0);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2"><h1 className="text-2xl font-semibold text-text mb-1">Markets</h1><Badge variant="demo">Demo data</Badge></div>
          <p className="text-text-secondary text-sm">Collateral markets available on GINVA (devnet).</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-surface border border-border rounded-lg px-4 py-2">
            <div className="text-xs text-text-muted">Total TVL</div>
            <div className="font-mono text-success font-medium">{money(totalTvl)}</div>
          </div>
          <div className="bg-surface border border-border rounded-lg px-4 py-2">
            <div className="text-xs text-text-muted">Total Borrowed</div>
            <div className="font-mono text-text font-medium">{money(totalBorrowed)}</div>
          </div>
        </div>
      </div>

      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search assets..."
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2.5 text-text text-sm outline-none focus:border-primary"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['tvl', 'supplyApy', 'borrowApy', 'price'] as const).map(k => (
            <button key={k} onClick={() => setSortKey(k)}
              className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${sortKey === k ? 'bg-primary-soft border-primary text-primary' : 'bg-surface border-border text-text-secondary hover:text-text'}`}>
              <ArrowUpDown size={12} className="inline mr-1" />
              {k === 'tvl' ? 'TVL' : k === 'supplyApy' ? 'Supply APY' : k === 'borrowApy' ? 'Borrow APY' : 'Price'}
            </button>
          ))}
        </div>
      </div>

      {/* Table (desktop) */}
      <div className="hidden md:block border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface text-xs text-text-secondary uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Asset</th>
              <th className="text-right px-4 py-3">Price</th>
              <th className="text-right px-4 py-3">24h</th>
              <th className="text-right px-4 py-3">Supply APY</th>
              <th className="text-right px-4 py-3">Borrow APY</th>
              <th className="text-right px-4 py-3">Max LTV</th>
              <th className="text-right px-4 py-3">TVL</th>
              <th className="text-right px-4 py-3">Util.</th>
              <th className="text-right px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(m => (
              <tr key={m.symbol} className="border-t border-border hover:bg-surface/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary-soft flex items-center justify-center text-primary font-bold text-xs">{m.symbol.slice(0, 2)}</div>
                    <div>
                      <div className="font-medium text-text">{m.symbol}</div>
                      <div className="text-xs text-text-muted">{m.asset}</div>
                    </div>
                  </div>
                </td>
                <td className="text-right px-4 py-3 font-mono text-text">${m.price < 0.01 ? m.price.toFixed(6) : m.price.toFixed(2)}</td>
                <td className={`text-right px-4 py-3 font-mono ${m.change24h >= 0 ? 'text-success' : 'text-danger'}`}>
                  {m.change24h >= 0 ? '+' : ''}{m.change24h.toFixed(2)}%
                </td>
                <td className="text-right px-4 py-3 font-mono text-success">{m.supplyApy.toFixed(2)}%</td>
                <td className="text-right px-4 py-3 font-mono text-text">{m.borrowApy.toFixed(2)}%</td>
                <td className="text-right px-4 py-3 font-mono text-text">{m.maxLtv}%</td>
                <td className="text-right px-4 py-3 font-mono text-text">{money(m.tvl)}</td>
                <td className="text-right px-4 py-3 font-mono text-text">{m.utilization}%</td>
                <td className="text-right px-4 py-3">
                  <button onClick={() => setSelected(m)} className="px-3 py-1.5 rounded-md bg-primary text-white text-xs font-medium hover:bg-primary-hover transition-colors">Details</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards (mobile) */}
      <div className="md:hidden grid grid-cols-1 gap-3">
        {filtered.map(m => (
          <Card key={m.symbol} className="bg-surface border-border">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-full bg-primary-soft flex items-center justify-center text-primary font-bold text-xs">{m.symbol.slice(0, 2)}</div>
                  <div>
                    <div className="font-medium text-text">{m.symbol}</div>
                    <div className="text-xs text-text-muted">{m.asset}</div>
                  </div>
                </div>
                <div className={`font-mono text-sm ${m.change24h >= 0 ? 'text-success' : 'text-danger'}`}>{m.change24h >= 0 ? '+' : ''}{m.change24h.toFixed(2)}%</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-text-muted">Price</span><div className="font-mono text-text">${m.price < 0.01 ? m.price.toFixed(6) : m.price.toFixed(2)}</div></div>
                <div><span className="text-text-muted">Supply APY</span><div className="font-mono text-success">{m.supplyApy.toFixed(2)}%</div></div>
                <div><span className="text-text-muted">Borrow APY</span><div className="font-mono text-text">{m.borrowApy.toFixed(2)}%</div></div>
                <div><span className="text-text-muted">TVL</span><div className="font-mono text-text">{money(m.tvl)}</div></div>
              </div>
              <button onClick={() => setSelected(m)} className="mt-3 w-full py-2 rounded-md bg-primary text-white text-xs font-medium">Details</button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Asset detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setSelected(null)}>
          <div className="bg-surface-elevated border border-border rounded-xl shadow-lg max-w-lg w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-text">{selected.symbol} — {selected.asset}</h2>
              <button onClick={() => setSelected(null)} className="text-text-muted hover:text-text">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Price', `$${selected.price < 0.01 ? selected.price.toFixed(6) : selected.price.toFixed(2)}`],
                ['24h Change', `${selected.change24h >= 0 ? '+' : ''}${selected.change24h.toFixed(2)}%`],
                ['Supply APY', `${selected.supplyApy.toFixed(2)}%`],
                ['Borrow APY', `${selected.borrowApy.toFixed(2)}%`],
                ['Max LTV', `${selected.maxLtv}%`],
                ['Total TVL', money(selected.tvl)],
                ['Total Borrowed', money(selected.totalBorrowed)],
                ['Available Liquidity', money(selected.availableLiquidity)],
                ['Utilization', `${selected.utilization}%`],
              ].map(([k, v]) => (
                <div key={k} className="bg-surface rounded-lg p-3">
                  <div className="text-xs text-text-muted">{k}</div>
                  <div className="font-mono text-text mt-1">{v}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <a href="/borrow" className="flex-1 text-center py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors">Borrow</a>
              <a href="/earn" className="flex-1 text-center py-2.5 rounded-lg border border-border text-text text-sm font-medium hover:border-primary transition-colors">Supply</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}