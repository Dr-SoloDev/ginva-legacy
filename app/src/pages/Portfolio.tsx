import { useState } from 'react';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { HealthFactorGauge } from '@/components/data/HealthFactorGauge';

const POSITIONS = [
  { type: 'collateral', asset: 'SOL', amount: 50.0, valueUsd: 3412.50, hf: 2.45, status: 'Active' },
  { type: 'collateral', asset: 'JUP', amount: 1200, valueUsd: 984.00, hf: 1.12, status: 'Grace' },
  { type: 'earned', asset: 'USDC', amount: 5000.00, valueUsd: 5000.00, apy: 8.0, earned: 66.66 },
];

const TXS = [
  { type: 'Deposit Collateral', asset: 'SOL', amount: '+50.00 SOL', date: '2026-04-20', status: 'Confirmed' },
  { type: 'Borrow', asset: 'USDC', amount: '+2,450.00 USDC', date: '2026-04-20', status: 'Confirmed' },
  { type: 'Supply', asset: 'USDC', amount: '-5,000.00 USDC', date: '2026-04-18', status: 'Confirmed' },
  { type: 'Interest', asset: 'USDC', amount: '+33.33 USDC', date: '2026-04-19', status: 'Pending' },
];

export default function Portfolio() {
  const [tab, setTab] = useState<'positions' | 'history'>('positions');

  const totalCollateral = POSITIONS.filter(p => p.type === 'collateral').reduce((s, p) => s + p.valueUsd, 0);
  const totalBorrowed = 2930.00;
  const totalEarned = POSITIONS.filter(p => p.type === 'earned').reduce((s, p) => s + (p as any).earned, 0);
  const minHf = Math.min(...POSITIONS.filter(p => p.type === 'collateral').map((p: any) => p.hf)) || 2.45;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
      <h1 className="text-2xl font-semibold text-text mb-1">Portfolio</h1>
      <p className="text-text-secondary text-sm mb-6">Your positions, health factor, and earnings.</p>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted">Total Collateral</div>
          <div className="font-mono text-lg text-text mt-1">${totalCollateral.toLocaleString()}</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted">Total Borrowed</div>
          <div className="font-mono text-lg text-text mt-1">${totalBorrowed.toLocaleString()}</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted">Earned (APY)</div>
          <div className="font-mono text-lg text-success mt-1">${totalEarned.toFixed(2)}</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 flex items-center gap-3">
          <HealthFactorGauge value={minHf || 2.45} size={64} />
          <div>
            <div className="text-xs text-text-muted">Lowest HF</div>
            <div className={`font-mono text-sm font-medium ${minHf >= 2 ? 'text-success' : minHf >= 1.5 ? 'text-warning' : 'text-danger'}`}>
              {minHf.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border mb-6">
        {(['positions', 'history'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text'}`}>
            {t === 'positions' ? 'Positions' : 'Transaction History'}
          </button>
        ))}
      </div>

      {tab === 'positions' && (
        <>
          {/* Collateral positions */}
          <h2 className="text-lg font-semibold text-text mb-3">Collateral Positions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {POSITIONS.filter(p => p.type === 'collateral').map((p, i) => (
              <div key={i} className="bg-surface border border-border rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-primary-soft flex items-center justify-center text-primary font-bold text-xs">{p.asset.slice(0, 2)}</div>
                    <div>
                      <div className="font-medium text-text">{p.asset}</div>
                      <div className="text-xs text-text-muted">Collateral</div>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'Active' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>{p.status}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                  <div><span className="text-text-muted text-xs">Amount</span><div className="font-mono text-text">{p.amount} {p.asset}</div></div>
                  <div><span className="text-text-muted text-xs">Value (USD)</span><div className="font-mono text-text">${p.valueUsd.toLocaleString()}</div></div>
                </div>
                <div className="flex items-center justify-between">
                  <HealthFactorGauge value={(p as any).hf} size={72} />
                  <div className="flex flex-col gap-2">
                    <button className="px-3 py-1.5 rounded-md bg-primary text-white text-xs font-medium hover:bg-primary-hover">Add Collateral</button>
                    <button className="px-3 py-1.5 rounded-md border border-border text-text text-xs font-medium hover:border-primary">Repay</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Earned positions */}
          <h2 className="text-lg font-semibold text-text mb-3">Earning Positions</h2>
          {POSITIONS.filter(p => p.type === 'earned').map((p, i) => (
            <div key={i} className="bg-surface border border-border rounded-xl p-5 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-full bg-success/20 flex items-center justify-center text-success font-bold text-xs">U</div>
                  <div>
                    <div className="font-medium text-text">USDC Lending Pool</div>
                    <div className="text-xs text-text-muted">{(p as any).apy}% APY</div>
                  </div>
                </div>
                <span className="font-mono text-success font-medium">${(p as any).earned.toFixed(2)} earned</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                <div><span className="text-text-muted text-xs">Deposited</span><div className="font-mono text-text">${p.amount.toLocaleString()}</div></div>
                <div><span className="text-text-muted text-xs">Value</span><div className="font-mono text-text">${p.valueUsd.toLocaleString()}</div></div>
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 rounded-md bg-primary text-white text-xs font-medium hover:bg-primary-hover">Withdraw</button>
                <button className="px-3 py-1.5 rounded-md border border-border text-text text-xs font-medium hover:border-primary">Claim Rewards</button>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'history' && (
        <div className="border border-border rounded-xl overflow-hidden">
          <div className="grid grid-cols-5 gap-3 px-4 py-3 bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
            <span>Type</span><span>Asset</span><span>Amount</span><span>Date</span><span>Status</span>
          </div>
          {TXS.map((tx, i) => (
            <div key={i} className="grid grid-cols-5 gap-3 px-4 py-3 bg-surface items-center border-t border-border">
              <span className="text-sm text-text flex items-center gap-1">
                {tx.type === 'Borrow' ? <ArrowUpRight size={12} className="text-warning" /> : <ArrowDownLeft size={12} className="text-success" />}
                {tx.type}
              </span>
              <span className="font-mono text-xs text-text">{tx.asset}</span>
              <span className="font-mono text-xs text-text">{tx.amount}</span>
              <span className="font-mono text-xs text-text-muted">{tx.date}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full w-fit ${tx.status === 'Confirmed' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>{tx.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}