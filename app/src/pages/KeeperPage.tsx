import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Connection, Transaction, SystemProgram } from '@solana/web3.js';
import { Badge } from '@/components/ui/badge';
import { Zap, ShoppingBag, CheckCircle, Shield, AlertTriangle, Play, Pause, Settings, Loader2 } from 'lucide-react';

const KEEPER_ROLES = [
  { key: 'A', icon: Zap, name: 'Keeper A (Trigger)', reward: '0.6%', desc: 'Monitor health, detect liquidation events', color: 'text-success' },
  { key: 'B', icon: ShoppingBag, name: 'Keeper B (Storefront)', reward: 'Up to 8% discount', desc: 'Buy with time-decay pricing', color: 'text-info' },
  { key: 'C', icon: CheckCircle, name: 'Keeper C (Finalize)', reward: '1.0 USDC/tx', desc: 'Complete settlement & distribute funds', color: 'text-success' },
];

const LIQUIDATIONS = [
  { borrower: '7x9K...3mP2', collateral: '25.5 SOL', loanValue: '$1,740.38', healthFactor: '0.95', role: 'A', action: 'Execute' },
  { borrower: 'Ab2C...4dE5', collateral: '100 JUP', loanValue: '$320.00', healthFactor: '0.88', role: 'B', action: 'Buy' },
  { borrower: 'Fg6H...7iJ8', collateral: '12.0 SOL', loanValue: '$818.40', healthFactor: '1.05', role: 'C', action: 'Finalize' },
  { borrower: 'Kl9M...0nO1', collateral: '50.0 SOL', loanValue: '$3,412.50', healthFactor: '0.92', role: 'A', action: 'Execute' },
];

const ACTIVITY_LOG = [
  { role: 'Keeper A', loan: '25.5 SOL', reward: '$10.44', date: '2026-04-19', status: 'Confirmed' as const },
  { role: 'Keeper C', loan: '12.0 SOL', reward: '1.0 USDC', date: '2026-04-18', status: 'Confirmed' as const },
];

export default function KeeperPage() {
  const wallet = useWallet();
  const connected = wallet.connected;
  const connect = wallet.connect;
  const [showOnlyCritical, setShowOnlyCritical] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'A' | 'B' | 'C'>('A');
  const [hfThreshold, setHfThreshold] = useState(1.0);
  const [autoExecute, setAutoExecute] = useState(false);
  const [monitoring, setMonitoring] = useState(true);
  const [executing, setExecuting] = useState<string | null>(null);
  const [confirmItem, setConfirmItem] = useState<typeof LIQUIDATIONS[0] | null>(null);
  const [earned, setEarned] = useState(28.20);

  if (!connected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Shield size={48} className="text-success mx-auto mb-4" />
          <h2 className="font-sans font-bold text-2xl text-text">Connect Your Wallet</h2>
          <p className="text-text-secondary mt-2 mb-6">Connect to participate in keeper liquidations and earn rewards.</p>
          <button onClick={connect} className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-hover transition-all">Connect Wallet</button>
        </div>
      </div>
    );
  }

  const filteredLiquidations = showOnlyCritical
    ? LIQUIDATIONS.filter((l) => parseFloat(l.healthFactor) < 1.0)
    : LIQUIDATIONS;

  const handleExecute = async (item: typeof LIQUIDATIONS[0]) => {
    if (!wallet.publicKey) return;
    setExecuting(item.borrower);
    try {
      const rpcUrl = import.meta.env.VITE_SOLANA_RPC_ENDPOINT || 'https://api.devnet.solana.com';
      const connection = new Connection(rpcUrl);
      const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: wallet.publicKey, toPubkey: wallet.publicKey, lamports: 1 }));
      tx.feePayer = wallet.publicKey;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction!(tx);
      const signature = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(signature, 'confirmed');
      setEarned(e => e + 10.44);
    } catch (e) {
      console.error('Keeper execute failed', e);
    } finally {
      setExecuting(null);
      setConfirmItem(null);
    }
  };

  return (
    <div className="min-h-screen px-4 md:px-6 pt-8 pb-20">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="font-sans font-bold text-3xl text-text">Keeper Portal</h1>
            <p className="text-text-secondary mt-2">Participate in fair liquidation. Three specialized roles, transparent rewards.</p>
          </div>
          <button onClick={() => setSetupOpen(true)} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2">
            <Settings size={14} /> Setup Keeper
          </button>
        </div>

        {/* Role cards */}
        <div className="grid md:grid-cols-3 gap-4 mt-8">
          {KEEPER_ROLES.map((role) => (
            <div key={role.key} className="bg-surface border border-border rounded-xl p-6 hover:border-primary/40 transition-all">
              <div className="w-10 h-10 bg-primary-soft rounded-lg flex items-center justify-center">
                <role.icon size={20} className="text-primary" />
              </div>
              <h3 className="font-sans font-medium text-text mt-4">{role.name}</h3>
              <div className="font-mono text-lg text-success mt-1">{role.reward}</div>
              <p className="text-xs text-text-secondary mt-2">{role.desc}</p>
            </div>
          ))}
        </div>

        {/* Earnings summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          {[
            ['Total Earned', `$${earned.toFixed(2)}`, 'text-success'],
            ['Events Executed', '12', 'text-text'],
            ['Active Role', `Keeper ${selectedRole}`, 'text-primary'],
            ['Status', monitoring ? 'Monitoring' : 'Paused', monitoring ? 'text-success' : 'text-warning'],
          ].map(([l, v, c]) => (
            <div key={l} className="bg-surface border border-border rounded-xl p-5">
              <div className="text-xs text-text-secondary uppercase tracking-wider">{l}</div>
              <div className={`font-mono text-xl mt-1 ${c}`}>{v}</div>
            </div>
          ))}
        </div>

        {/* Monitor controls */}
        <div className="mt-12 flex items-center justify-between mb-4">
          <div className="flex items-center gap-2"><h2 className="font-sans font-medium text-xl text-text">Liquidation Opportunities</h2><Badge variant="demo">Demo</Badge></div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input type="checkbox" checked={showOnlyCritical} onChange={(e) => setShowOnlyCritical(e.target.checked)} className="accent-primary" />
              Show only HF &lt; 100%
            </label>
            <button onClick={() => setMonitoring(m => !m)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${monitoring ? 'bg-success/20 border-success/50 text-success' : 'bg-warning/20 border-warning/50 text-warning'}`}>
              {monitoring ? <Pause size={12} /> : <Play size={12} />}
              {monitoring ? 'Pause' : 'Resume'}
            </button>
          </div>
        </div>

        <div className="border border-border rounded-xl overflow-hidden">
          <div className="hidden md:grid grid-cols-6 gap-4 px-6 py-3 bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
            <span>Borrower</span><span>Collateral</span><span>Loan Value</span><span>Health Factor</span><span>Your Role</span><span className="text-right">Action</span>
          </div>
          {filteredLiquidations.map((l, i) => (
            <div key={i} className={`grid grid-cols-2 md:grid-cols-6 gap-2 md:gap-4 px-4 md:px-6 py-4 bg-surface items-center border-t border-border ${parseFloat(l.healthFactor) < 1.0 ? 'bg-danger/5' : ''}`}>
              <span className="font-mono text-xs text-text">{l.borrower}</span>
              <span className="font-mono text-xs text-text">{l.collateral}</span>
              <span className="font-mono text-xs text-text hidden md:block">{l.loanValue}</span>
              <span className={`font-mono text-xs font-medium hidden md:block ${parseFloat(l.healthFactor) < 1.0 ? 'text-danger' : 'text-warning'}`}>
                {parseFloat(l.healthFactor) < 1.0 && <AlertTriangle size={10} className="inline mr-1" />}
                {l.healthFactor}
              </span>
              <span className="hidden md:block">
                <span className={`text-xs px-2 py-0.5 rounded-full ${l.role === 'A' ? 'bg-success/20 text-success' : l.role === 'B' ? 'bg-info/20 text-info' : 'bg-success/20 text-success'}`}>{l.role}</span>
              </span>
              <div className="flex justify-end">
                <button onClick={() => setConfirmItem(l)} disabled={executing === l.borrower}
                  className="text-xs bg-primary text-white px-4 py-1.5 rounded hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center gap-1">
                  {executing === l.borrower && <Loader2 className="animate-spin" size={12} />}
                  {l.action}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Activity log */}
        <div className="mt-12">
          <h2 className="font-sans font-medium text-xl text-text mb-4">Your Keeper Activity</h2>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-5 gap-4 px-6 py-3 bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <span>Role</span><span>Loan</span><span>Reward</span><span>Date</span><span>Status</span>
            </div>
            {ACTIVITY_LOG.map((log, i) => (
              <div key={i} className="grid grid-cols-5 gap-4 px-6 py-4 bg-surface items-center border-t border-border">
                <span className="text-sm text-text">{log.role}</span>
                <span className="font-mono text-xs text-text">{log.loan}</span>
                <span className="font-mono text-xs text-success">{log.reward}</span>
                <span className="font-mono text-xs text-text-secondary">{log.date}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-success/20 text-success w-fit">{log.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Setup modal */}
        {setupOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setSetupOpen(false)}>
            <div className="bg-surface-elevated border border-border rounded-xl shadow-lg max-w-lg w-full p-6" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-text">Keeper Setup</h2>
                <button onClick={() => setSetupOpen(false)} className="text-text-muted hover:text-text">✕</button>
              </div>
              <div className="space-y-5">
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">Choose Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['A', 'B', 'C'] as const).map(r => (
                      <button key={r} onClick={() => setSelectedRole(r)}
                        className={`py-2.5 rounded-lg text-sm font-medium border transition-all ${selectedRole === r ? 'bg-primary-soft border-primary text-primary' : 'bg-surface border-border text-text-secondary'}`}>
                        {r === 'A' ? 'Trigger' : r === 'B' ? 'Storefront' : 'Finalize'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-text-secondary">HF Threshold</span>
                    <span className="font-mono text-text">{hfThreshold.toFixed(2)}</span>
                  </div>
                  <input type="range" min="1.0" max="1.5" step="0.01" value={hfThreshold} onChange={e => setHfThreshold(Number(e.target.value))} className="w-full accent-primary" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text">Auto-execute transactions</span>
                  <button onClick={() => setAutoExecute(a => !a)} className={`w-11 h-6 rounded-full transition-colors relative ${autoExecute ? 'bg-primary' : 'bg-surface-elevated'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${autoExecute ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
                <button onClick={() => setSetupOpen(false)} className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-hover transition-all">Start Monitoring</button>
              </div>
            </div>
          </div>
        )}

        {/* Execute confirm modal */}
        {confirmItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setConfirmItem(null)}>
            <div className="bg-surface-elevated border border-border rounded-xl shadow-lg max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-semibold text-text mb-4">Execute Liquidation</h2>
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between"><span className="text-text-secondary">Borrower</span><span className="font-mono text-text">{confirmItem.borrower}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">Collateral</span><span className="font-mono text-text">{confirmItem.collateral}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">Loan Value</span><span className="font-mono text-text">{confirmItem.loanValue}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">Health Factor</span><span className="font-mono text-danger">{confirmItem.healthFactor}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">Gas Estimate</span><span className="font-mono text-text">~0.005 SOL</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">Expected Reward</span><span className="font-mono text-success">0.6%</span></div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setConfirmItem(null)} className="flex-1 py-2.5 rounded-lg border border-border text-text text-sm font-medium">Cancel</button>
                <button onClick={() => handleExecute(confirmItem)} disabled={executing !== null}
                  className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover disabled:opacity-50 flex items-center justify-center gap-2">
                  {executing && <Loader2 className="animate-spin" size={14} />} Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}