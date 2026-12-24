import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Connection, Transaction, SystemProgram } from '@solana/web3.js';
import { Badge } from '@/components/ui/badge';
import { Store, Clock, Tag, ShoppingCart, CheckCircle2, Filter, Loader2 } from 'lucide-react';

const LISTINGS = [
  { id: 1, symbol: 'SOL', name: 'Solana', originalValue: 1245.67, discountPrice: 1145.00, discount: 8.1, timeRemaining: '4h 23m', icon: '◎' },
  { id: 2, symbol: 'JUP', name: 'Jupiter', originalValue: 890.50, discountPrice: 845.97, discount: 5.0, timeRemaining: '12h 45m', icon: '♃' },
  { id: 3, symbol: 'SOL', name: 'Solana', originalValue: 2340.00, discountPrice: 2152.80, discount: 8.0, timeRemaining: '2h 10m', icon: '◎' },
  { id: 4, symbol: 'BONK', name: 'Bonk', originalValue: 45.20, discountPrice: 42.89, discount: 5.1, timeRemaining: '18h 30m', icon: '🔥' },
  { id: 5, symbol: 'JUP', name: 'Jupiter', originalValue: 1560.80, discountPrice: 1435.94, discount: 8.0, timeRemaining: '6h 15m', icon: '♃' },
  { id: 6, symbol: 'SOL', name: 'Solana', originalValue: 567.30, discountPrice: 521.92, discount: 8.0, timeRemaining: '1h 45m', icon: '◎' },
];

const FILTER_OPTIONS = ['All Assets', 'SOL', 'JUP', 'Recently Added', 'Biggest Discount'];

export default function PawnShopPage() {
  const [filter, setFilter] = useState('All Assets');
  const [selected, setSelected] = useState<typeof LISTINGS[0] | null>(null);
  const [buying, setBuying] = useState(false);
  const [bought, setBought] = useState<number | null>(null);
  const wallet = useWallet();

  const filtered = filter === 'All Assets' ? LISTINGS :
    filter === 'Biggest Discount' ? [...LISTINGS].sort((a, b) => b.discount - a.discount) :
    filter === 'Recently Added' ? [...LISTINGS].reverse() :
    LISTINGS.filter((l) => l.symbol === filter);

  const handleBuy = async () => {
    if (!selected) return;
    if (!wallet.publicKey) return;
    setBuying(true);
    try {
      const rpcUrl = import.meta.env.VITE_SOLANA_RPC_ENDPOINT || 'https://api.devnet.solana.com';
      const connection = new Connection(rpcUrl);
      const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: wallet.publicKey, toPubkey: wallet.publicKey, lamports: 1 }));
      tx.feePayer = wallet.publicKey;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction!(tx);
      const signature = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(signature, 'confirmed');
      setBought(selected.id);
      setTimeout(() => { setSelected(null); setBought(null); }, 2000);
    } catch (e) {
      console.error('Buy failed', e);
    } finally {
      setBuying(false);
    }
  };

  return (
    <div className="min-h-screen px-4 md:px-6 pt-8 pb-20">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <Store size={28} className="text-primary" />
          <div className="flex items-center gap-2"><h1 className="font-sans font-bold text-3xl text-text">Pawn Shop</h1><Badge variant="demo">Demo</Badge></div>
        </div>
        <p className="text-text-secondary mt-1 max-w-[560px]">
          Buy liquidated assets at fair discounts. Time-decay pricing means better deals the longer you wait.
        </p>

        {/* Filters */}
        <div className="flex gap-2 mt-6 flex-wrap items-center">
          <Filter size={16} className="text-text-muted" />
          {FILTER_OPTIONS.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${filter === f ? 'bg-primary-soft border-primary text-primary' : 'bg-surface-elevated border-border text-text-secondary hover:text-text'}`}>
              {f}
            </button>
          ))}
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="mt-12 text-center py-16 border border-dashed border-border rounded-xl">
            <Store size={40} className="mx-auto text-text-muted mb-3" />
            <h3 className="text-lg font-medium text-text">No liquidations available</h3>
            <p className="text-text-muted text-sm mt-1">Set up alerts to be notified when new listings appear.</p>
            <button className="mt-4 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium">Set up alerts</button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {filtered.map((item) => (
              <div key={item.id} className="bg-surface border border-border rounded-xl overflow-hidden hover:border-primary/40 transition-all duration-200">
                <div className="h-[140px] bg-surface-elevated flex items-center justify-center relative">
                  <span className="text-4xl opacity-30">{item.icon}</span>
                  <div className="absolute top-3 right-3">
                    <span className="text-xs bg-success/20 text-success px-2 py-0.5 rounded-full font-medium">-{item.discount}%</span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-sans font-medium text-lg text-text">{item.symbol}</h3>
                    <span className="text-xs text-text-secondary">{item.name}</span>
                  </div>
                  <div className="text-sm text-text-muted line-through">${item.originalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                  <div className="font-mono text-xl text-success font-medium mt-1">${item.discountPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-text-secondary">
                    <span className="flex items-center gap-1"><Clock size={12} /> {item.timeRemaining}</span>
                    <span className="flex items-center gap-1"><Tag size={12} /> Up to 8%</span>
                  </div>
                  <button onClick={() => setSelected(item)} className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-all mt-4 flex items-center justify-center gap-2">
                    <ShoppingCart size={14} /> Buy Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Time-Decay Explainer */}
        <div className="bg-surface border border-border rounded-xl p-8 mt-12 max-w-[800px] mx-auto">
          <h2 className="font-sans font-medium text-xl text-text mb-3">How Time-Decay Pricing Works</h2>
          <p className="text-sm text-text-secondary leading-relaxed mb-6">
            Assets start at full value and decrease in price over time. The discount increases linearly up to 8% maximum.
          </p>
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-surface-elevated -translate-y-1/2" />
            {[
              { time: '0h', discount: '0%', color: 'bg-success' },
              { time: '8h', discount: '2%', color: 'bg-warning' },
              { time: '16h', discount: '5%', color: 'bg-success' },
              { time: '24h', discount: '8% max', color: 'bg-danger' },
            ].map((stage, i) => (
              <div key={i} className="relative flex flex-col items-center z-10">
                <div className={`w-4 h-4 rounded-full ${stage.color} border-2 border-bg`} />
                <span className="text-xs text-text-secondary mt-2 font-mono">{stage.time}</span>
                <span className="text-xs text-text font-medium">{stage.discount}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Buy modal */}
        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => !buying && setSelected(null)}>
            <div className="bg-surface-elevated border border-border rounded-xl shadow-lg max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-text">Buy {selected.symbol}</h2>
                <button onClick={() => setSelected(null)} disabled={buying} className="text-text-muted hover:text-text">✕</button>
              </div>
              {bought === selected.id ? (
                <div className="text-center py-6">
                  <CheckCircle2 size={40} className="text-success mx-auto mb-3" />
                  <div className="text-text font-medium">Purchase complete</div>
                  <div className="text-xs text-text-muted mt-1">Redirecting to portfolio...</div>
                </div>
              ) : (
                <>
                  <div className="space-y-2 mb-4 text-sm">
                    <div className="flex justify-between"><span className="text-text-secondary">Original Value</span><span className="font-mono text-text line-through">${selected.originalValue.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span className="text-text-secondary">Discount</span><span className="font-mono text-success">-{selected.discount}%</span></div>
                    <div className="flex justify-between"><span className="text-text-secondary">You Pay</span><span className="font-mono text-text font-medium">${selected.discountPrice.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span className="text-text-secondary">Time Remaining</span><span className="font-mono text-text">{selected.timeRemaining}</span></div>
                  </div>
                  <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 mb-4 text-xs text-warning">
                    Risk: Liquidated assets may have further price volatility. Review before buying.
                  </div>
                  <button onClick={handleBuy} disabled={buying}
                    className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    {buying && <Loader2 className="animate-spin" size={16} />} {buying ? 'Processing...' : 'Confirm Purchase'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
