import { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Wallet, Bell, Shield, Sliders, Moon, Sun, Check } from 'lucide-react';

export default function Settings() {
  const { connected, publicKey, disconnect } = useWallet();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const stored = localStorage.getItem('ginva-theme');
    return stored === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') root.classList.add('light'); else root.classList.remove('light');
    localStorage.setItem('ginva-theme', theme);
  }, [theme]);
  const [notifications, setNotifications] = useState({ email: true, tx: true, liquidation: true, marketing: false });
  const [riskTolerance, setRiskTolerance] = useState(40);
  const [slippage, setSlippage] = useState(0.5);
  const [autoApprove, setAutoApprove] = useState(false);
  const [showDemo, setShowDemo] = useState(true);
  const [saved, setSaved] = useState(false);

  const toggleNotif = (k: keyof typeof notifications) => setNotifications(n => ({ ...n, [k]: !n[k] }));

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const walletLabel = connected && publicKey
    ? `${publicKey.toBase58().slice(0, 4)}...${publicKey.toBase58().slice(-4)}`
    : 'Not connected';

  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-8">
      <h1 className="text-2xl font-semibold text-text mb-1">Settings</h1>
      <p className="text-text-secondary text-sm mb-6">Wallet, network, and preferences.</p>

      {/* Wallet */}
      <section className="bg-surface border border-border rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Wallet size={18} className="text-primary" />
          <h2 className="text-lg font-semibold text-text">Wallet</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-text-muted mb-1">Connected Wallet</div>
            <div className="font-mono text-text">{walletLabel}</div>
          </div>
          <div>
            <div className="text-xs text-text-muted mb-1">Network</div>
            <div className="text-text">Solana Devnet</div>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          {connected ? (
            <button onClick={() => disconnect()} className="px-4 py-2 rounded-lg border border-border text-text text-sm hover:border-primary transition-colors">Disconnect Wallet</button>
          ) : (
            <WalletMultiButton className="!bg-primary !text-white !border-none !rounded-md !font-medium !text-sm !px-4 !py-2 !h-auto" />
          )}
        </div>
      </section>

      {/* Appearance */}
      <section className="bg-surface border border-border rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          {theme === 'dark' ? <Moon size={18} className="text-primary" /> : <Sun size={18} className="text-primary" />}
          <h2 className="text-lg font-semibold text-text">Appearance</h2>
        </div>
        <div className="flex gap-3">
          {(['dark', 'light'] as const).map(t => (
            <button key={t} onClick={() => setTheme(t)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${theme === t ? 'bg-primary-soft border-primary text-primary' : 'bg-surface-elevated border-border text-text-secondary hover:text-text'}`}>
              {t === 'dark' ? 'Dark' : 'Light'}
            </button>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section className="bg-surface border border-border rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Bell size={18} className="text-primary" />
          <h2 className="text-lg font-semibold text-text">Notifications</h2>
        </div>
        <div className="space-y-3">
          {[
            { key: 'email', label: 'Email notifications' },
            { key: 'tx', label: 'Transaction confirmations' },
            { key: 'liquidation', label: 'Liquidation alerts' },
            { key: 'marketing', label: 'Marketing & updates' },
          ].map(({ key, label }) => {
            const checked = notifications[key as keyof typeof notifications];
            return (
              <div key={key} className="flex items-center justify-between">
                <span className="text-sm text-text">{label}</span>
                <button
                  role="switch"
                  aria-checked={checked}
                  aria-label={label}
                  onClick={() => toggleNotif(key as any)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${checked ? 'bg-primary' : 'bg-surface-elevated'}`}>
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Risk tolerance */}
      <section className="bg-surface border border-border rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={18} className="text-primary" />
          <h2 className="text-lg font-semibold text-text">Risk Tolerance</h2>
        </div>
        <div className="mb-3">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-text-secondary">Default LTV preference</span>
            <span className="font-mono text-text">{riskTolerance}%</span>
          </div>
          <input
            type="range" min="10" max="60" value={riskTolerance}
            aria-label="Default LTV preference"
            onChange={e => setRiskTolerance(Number(e.target.value))}
            className="w-full accent-primary" />
          <div className="flex justify-between text-xs text-text-muted mt-1"><span>Safe 20%</span><span>Max 60%</span></div>
        </div>
        <div className="mb-3">
          <label htmlFor="slippage" className="text-sm text-text-secondary mb-2 block">Slippage tolerance</label>
          <select id="slippage" value={slippage} onChange={e => setSlippage(Number(e.target.value))}
            aria-label="Slippage tolerance"
            className="bg-surface-elevated border border-border rounded-lg px-3 py-2 text-text text-sm">
            {[0.1, 0.5, 1.0, 2.0].map(v => <option key={v} value={v}>{v}%</option>)}
          </select>
        </div>
      </section>

      {/* Advanced */}
      <section className="bg-surface border border-border rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Sliders size={18} className="text-primary" />
          <h2 className="text-lg font-semibold text-text">Advanced</h2>
        </div>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-text">Auto-approve transactions under $100</span>
            <button
              role="switch"
              aria-checked={autoApprove}
              aria-label="Auto-approve transactions under $100"
              onClick={() => setAutoApprove(v => !v)}
              className={`w-11 h-6 rounded-full transition-colors relative ${autoApprove ? 'bg-primary' : 'bg-surface-elevated'}`}>
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${autoApprove ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-text">Show demo data</span>
            <button
              role="switch"
              aria-checked={showDemo}
              aria-label="Show demo data"
              onClick={() => setShowDemo(v => !v)}
              className={`w-11 h-6 rounded-full transition-colors relative ${showDemo ? 'bg-primary' : 'bg-surface-elevated'}`}>
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${showDemo ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        </div>
      </section>

      <button onClick={save} className="w-full md:w-auto px-6 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2">
        {saved ? <><Check size={14} /> Saved</> : 'Save Changes'}
      </button>
    </div>
  );
}
