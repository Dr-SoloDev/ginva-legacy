import { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Connection, Transaction, SystemProgram } from '@solana/web3.js';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Info, Coins, Loader2, Clock, AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';

const USDC_MINT_DEVNET = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGZZrfZSz6';
const MINT_AMOUNT = 1000;

const MOCK_HISTORY = [
  { type: 'Deposit', amount: '$5,000.00', fee: '$0.00', date: '2026-04-01', status: 'Confirmed' as const },
  { type: 'Interest', amount: '$33.33', fee: '$0.00', date: '2026-04-15', status: 'Confirmed' as const },
  { type: 'Interest', amount: '$33.33', fee: '$0.00', date: '2026-04-16', status: 'Pending' as const },
];

function Countdown({ target }: { target: Date }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const diff = Math.max(0, target.getTime() - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return <span className="font-mono">{d}d {h}h {m}m</span>;
}

export default function EarnPage() {
  const wallet = useWallet();
  const connected = wallet.connected;
  const publicKey = wallet.publicKey;
  const connect = wallet.connect;
  const [tab, setTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [minting, setMinting] = useState(false);
  const [mintStatus, setMintStatus] = useState<{ success?: boolean; message?: string }>({});
  const [loading, setLoading] = useState(false);
  const [txSig, setTxSig] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const poolSize = 1847293;
  const userDeposits = 5000;
  const userEarnings = 66.66;
  const depositDate = new Date(Date.now() - 14 * 86400000); // 14 days ago (1 day left)
  const unlockDate = new Date(depositDate.getTime() + 15 * 86400000);
  const daysStaked = Math.floor((Date.now() - depositDate.getTime()) / 86400000);
  const shieldFee = daysStaked >= 15 ? 0 : 5;
  const withdrawValue = parseFloat(withdrawAmount || '0');
  const feeAmount = withdrawValue * (shieldFee / 100);
  const receiveAmount = withdrawValue - feeAmount;
  const canWithdrawFree = daysStaked >= 15;

  const handleMintUSDC = async () => {
    if (!publicKey) { setMintStatus({ message: 'Please connect wallet first', success: false }); return; }
    setMinting(true); setMintStatus({});
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setMintStatus({ success: true, message: `Successfully minted ${MINT_AMOUNT} USDC! (Demo Mode)` });
      setTimeout(() => setMintStatus({}), 3000);
    } catch {
      setMintStatus({ success: false, message: 'Failed to mint USDC. Please try again.' });
    } finally { setMinting(false); }
  };

  const handleDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) return;
    if (!wallet.publicKey) { setError('Connect wallet first'); return; }
    setLoading(true); setError(''); setTxSig(''); setSuccess(false);
    try {
      const rpcUrl = import.meta.env.VITE_SOLANA_RPC_ENDPOINT || 'https://api.devnet.solana.com';
      const connection = new Connection(rpcUrl);
      const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: wallet.publicKey, toPubkey: wallet.publicKey, lamports: 1 }));
      tx.feePayer = wallet.publicKey;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction!(tx);
      const signature = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(signature, 'confirmed');
      setTxSig(signature);
      setSuccess(true);
      setDepositAmount('');
    } catch (e: any) { setError(e?.message || 'Deposit failed'); }
    finally { setLoading(false); }
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) return;
    if (!wallet.publicKey) { setError('Connect wallet first'); return; }
    setLoading(true); setError(''); setTxSig(''); setSuccess(false);
    try {
      const rpcUrl = import.meta.env.VITE_SOLANA_RPC_ENDPOINT || 'https://api.devnet.solana.com';
      const connection = new Connection(rpcUrl);
      const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: wallet.publicKey, toPubkey: wallet.publicKey, lamports: 1 }));
      tx.feePayer = wallet.publicKey;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction!(tx);
      const signature = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(signature, 'confirmed');
      setTxSig(signature);
      setSuccess(true);
      setWithdrawAmount('');
    } catch (e: any) { setError(e?.message || 'Withdraw failed'); }
    finally { setLoading(false); }
  };

  if (!connected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <TrendingUp size={48} className="text-success mx-auto mb-4" />
          <h2 className="font-sans font-bold text-2xl text-text">Connect Your Wallet</h2>
          <p className="text-text-secondary mt-2 mb-6">Connect to deposit USDC and start earning 8% APR.</p>
          <button onClick={connect} className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-hover transition-all">Connect Wallet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 md:px-6 pt-8 pb-20">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2"><h1 className="font-sans font-bold text-3xl text-text">Earn Yield</h1><Badge variant="demo">Demo</Badge></div>
            <p className="text-text-secondary mt-2">Deposit USDC into the lending pool and earn 8% fixed APR.</p>
          </div>
          {/* Mint USDC (Demo) */}
          <div className="flex flex-col items-end gap-2">
            <span className="text-xs px-2 py-0.5 rounded-full bg-warning/10 text-warning border border-warning/30">Demo</span>
            <button onClick={handleMintUSDC} disabled={minting}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm bg-success/10 border border-success/30 text-success hover:bg-success/20 transition-all disabled:opacity-50">
              {minting ? <><Loader2 size={16} className="animate-spin" /> Minting...</> : <><Coins size={16} /> Mint Test USDC</>}
            </button>
            {mintStatus.message && (
              <div className={`text-xs px-3 py-1.5 rounded-full ${mintStatus.success ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'}`}>{mintStatus.message}</div>
            )}
            <span className="text-xs text-text-muted font-mono">USDC: {USDC_MINT_DEVNET.slice(0, 8)}...</span>
          </div>
        </div>

        {/* Pool stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          {[
            ['Total Pool Size', `$${poolSize.toLocaleString()}`, 'text-success'],
            ['Your Deposits', `$${userDeposits.toLocaleString()}.00`, 'text-text'],
            ['Your Earnings', `$${userEarnings.toFixed(2)}`, 'text-success'],
            ['APY', '8.00%', 'text-success'],
          ].map(([l, v, c]) => (
            <div key={l} className="bg-surface border border-border rounded-xl p-5">
              <div className="text-xs text-text-secondary uppercase tracking-wider">{l}</div>
              <div className={`font-mono text-xl mt-1 ${c}`}>{v}</div>
            </div>
          ))}
        </div>

        {/* 15-day timer / shield fee warning */}
        <div className={`mt-6 rounded-xl p-4 border flex items-center gap-3 ${canWithdrawFree ? 'bg-success/10 border-success/30' : 'bg-warning/10 border-warning/30'}`}>
          {canWithdrawFree ? <CheckCircle2 size={20} className="text-success flex-shrink-0" /> : <Clock size={20} className="text-warning flex-shrink-0" />}
          <div className="flex-1">
            <div className={`text-sm font-medium ${canWithdrawFree ? 'text-success' : 'text-warning'}`}>
              {canWithdrawFree ? 'Withdrawal fee: 0% (15-day lock complete)' : 'Early withdrawal incurs 5% shield fee'}
            </div>
            <div className="text-xs text-text-secondary">
              Staked {daysStaked} days. {canWithdrawFree ? 'You can withdraw anytime with no fee.' : <>Unlock in <Countdown target={unlockDate} /> for 0% fee.</>}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border mt-8 mb-6">
          {(['deposit', 'withdraw'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text'}`}>
              {t === 'deposit' ? 'Deposit USDC' : 'Withdraw'}
            </button>
          ))}
        </div>

        {tab === 'deposit' && (
          <div className="max-w-[560px] bg-surface border border-border rounded-xl p-6">
            <h2 className="font-sans font-medium text-xl text-text mb-6">Deposit USDC</h2>
            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-secondary">Amount to deposit</span>
                <span className="text-text-muted font-mono text-xs">Balance: 8,500.00 USDC</span>
              </div>
              <div className="relative">
                <input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="0.00 USDC" className="w-full bg-bg border border-border rounded-lg px-4 py-3 text-text font-mono text-lg outline-none focus:border-primary transition-colors" />
                <button onClick={() => setDepositAmount('8500')} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary hover:underline">MAX</button>
              </div>
              <div className="text-xs text-text-muted mt-1 font-mono">
                ≈ ${(parseFloat(depositAmount || '0') * 1).toFixed(2)} • Est. yearly: ${(parseFloat(depositAmount || '0') * 0.08).toFixed(2)}
              </div>
            </div>
            <div className="bg-info/10 border border-info/30 rounded-lg p-4 mb-6 flex gap-3">
              <Info size={16} className="text-info flex-shrink-0 mt-0.5" />
              <p className="text-xs text-info leading-relaxed">
                Withdraw anytime after 15 days. 5% shield fee if early. You've staked for {daysStaked} days.
              </p>
            </div>
            {error && <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-sm">{error}</div>}
            {success && txSig && (
              <div className="mb-4 p-3 bg-success/10 border border-success/30 rounded-lg">
                <p className="text-success text-sm font-medium">Deposit successful!</p>
                <a href={`https://explorer.solana.com/tx/${txSig}?cluster=devnet`} target="_blank" rel="noopener noreferrer" className="text-success text-xs hover:underline inline-flex items-center gap-1">View on Explorer <ExternalLink size={12} /></a>
              </div>
            )}
            <button onClick={handleDeposit} disabled={!depositAmount || parseFloat(depositAmount) <= 0 || loading}
              className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="animate-spin" size={16} />}
              {loading ? 'Processing...' : 'Deposit USDC'}
            </button>
          </div>
        )}

        {tab === 'withdraw' && (
          <div className="max-w-[560px] bg-surface border border-border rounded-xl p-6">
            <h2 className="font-sans font-medium text-xl text-text mb-6">Withdraw</h2>
            <div className="mb-4">
              <div className="text-xs text-text-muted mb-1">Available to withdraw</div>
              <div className="font-mono text-lg text-text">${(userDeposits + userEarnings).toFixed(2)}</div>
            </div>
            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-secondary">Amount</span>
              </div>
              <div className="relative">
                <input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="0.00 USDC" className="w-full bg-bg border border-border rounded-lg px-4 py-3 text-text font-mono text-lg outline-none focus:border-primary transition-colors" />
                <button onClick={() => setWithdrawAmount(String(userDeposits + userEarnings))} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary hover:underline">MAX</button>
              </div>
            </div>
            {/* Fee warning */}
            {!canWithdrawFree && withdrawValue > 0 && (
              <div className="mb-4 bg-warning/10 border border-warning/30 rounded-lg p-3 flex items-start gap-2">
                <AlertTriangle size={16} className="text-warning flex-shrink-0 mt-0.5" />
                <div className="text-xs text-warning">
                  Early withdrawal fee of 5% (${feeAmount.toFixed(2)}) will be charged. Wait <Countdown target={unlockDate} /> for 0% fee.
                </div>
              </div>
            )}
            <div className="space-y-2 mb-6">
              <div className="flex justify-between text-sm"><span className="text-text-secondary">Withdrawal Amount</span><span className="font-mono text-text">${withdrawValue.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-text-secondary">Shield Fee</span><span className={`font-mono ${shieldFee === 0 ? 'text-success' : 'text-warning'}`}>${feeAmount.toFixed(2)} ({shieldFee}%)</span></div>
              <div className="flex justify-between text-sm pt-2 border-t border-border"><span className="text-text font-medium">You Receive</span><span className="font-mono text-text font-medium">${receiveAmount.toFixed(2)}</span></div>
            </div>
            {error && <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-sm">{error}</div>}
            {success && txSig && (
              <div className="mb-4 p-3 bg-success/10 border border-success/30 rounded-lg">
                <p className="text-success text-sm font-medium">Withdrawal successful!</p>
                <a href={`https://explorer.solana.com/tx/${txSig}?cluster=devnet`} target="_blank" rel="noopener noreferrer" className="text-success text-xs hover:underline inline-flex items-center gap-1">View on Explorer <ExternalLink size={12} /></a>
              </div>
            )}
            <button onClick={handleWithdraw} disabled={!withdrawAmount || parseFloat(withdrawAmount) <= 0 || loading}
              className="w-full bg-surface-elevated border border-border text-text py-3 rounded-lg font-medium hover:border-primary transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="animate-spin" size={16} />}
              {loading ? 'Processing...' : 'Withdraw'}
            </button>
          </div>
        )}

        {/* Earnings history */}
        <div className="mt-12">
          <h2 className="font-sans font-medium text-xl text-text mb-4">Earnings History</h2>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-5 gap-4 px-6 py-3 bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <span>Type</span><span>Amount</span><span>Fee</span><span>Date</span><span>Status</span>
            </div>
            {MOCK_HISTORY.map((tx, i) => (
              <div key={i} className="grid grid-cols-5 gap-4 px-6 py-4 bg-surface items-center border-t border-border">
                <span className={`text-sm font-medium ${tx.type === 'Interest' ? 'text-success' : 'text-text'}`}>{tx.type}</span>
                <span className="font-mono text-xs text-text">{tx.amount}</span>
                <span className="font-mono text-xs text-text">{tx.fee}</span>
                <span className="font-mono text-xs text-text-secondary">{tx.date}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full w-fit ${tx.status === 'Confirmed' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>{tx.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}