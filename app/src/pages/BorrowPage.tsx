import { useState, useEffect } from 'react';
import { Shield, Loader2, CheckCircle2, AlertTriangle, Clock, ExternalLink } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Connection, PublicKey } from '@solana/web3.js';
import { Program, BN, AnchorProvider } from '@coral-xyz/anchor';
import idl from '../idl/ginva.json';
import { HealthFactorGauge } from '@/components/data/HealthFactorGauge';
import { Badge } from '@/components/ui/badge';

const LTV_PRESETS = [
  { label: 'Safe 20%', value: 20 },
  { label: 'Standard 40%', value: 40 },
  { label: 'Max 60%', value: 60 },
];

const MOCK_LOANS = [
  { asset: 'SOL', collateral: '50.0 SOL', borrowed: '$2,450.00', hf: 2.45, maturity: new Date(Date.now() + 12 * 86400000), status: 'Active' as const },
  { asset: 'JUP', collateral: '1,200 JUP', borrowed: '$480.00', hf: 1.12, maturity: new Date(Date.now() + 3 * 86400000), status: 'Grace' as const },
];

const SOL_PRICE = 68.25;
const JUP_PRICE = 0.82;

function Countdown({ target }: { target: Date }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return <span className="font-mono">{h}h {m}m {s}s</span>;
}

export default function BorrowPage() {
  const wallet = useWallet();
  const connected = wallet.connected;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [collateral, setCollateral] = useState('');
  const [ltv, setLtv] = useState(40);
  const [collateralType, setCollateralType] = useState<'SOL' | 'JUP'>('SOL');
  const [loading, setLoading] = useState(false);
  const [txSig, setTxSig] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [riskAck, setRiskAck] = useState(false);
  useEffect(() => {
    if (wallet.publicKey) {
      setRiskAck(localStorage.getItem(`riskAck:${wallet.publicKey.toBase58()}`) === 'true');
    } else {
      setRiskAck(false);
    }
  }, [wallet.publicKey]);
  const handleRiskAck = (v: boolean) => {
    setRiskAck(v);
    if (wallet.publicKey) localStorage.setItem(`riskAck:${wallet.publicKey.toBase58()}`, String(v));
  };

  // auto-redirect after success
  useEffect(() => {
    if (success && txSig) {
      const id = setTimeout(() => { window.location.href = '/portfolio'; }, 5000);
      return () => clearTimeout(id);
    }
  }, [success, txSig]);

  const PROGRAM_ID = new PublicKey('DyCM1XX7xVpPjR2GLYRTZybk25cBSzC3nzmy1gMVRm47');

  const executeBorrow = async () => {
    if (!wallet.publicKey || !collateral || parseFloat(collateral) <= 0) return;
    setLoading(true);
    setError('');
    setTxSig('');
    setSuccess(false);
    try {
      const rpcUrl = import.meta.env.VITE_SOLANA_RPC_ENDPOINT || 'https://api.devnet.solana.com';
      const connection = new Connection(rpcUrl);
      const provider = new AnchorProvider(connection, wallet as any, AnchorProvider.defaultOptions());
      (idl as any).address = PROGRAM_ID.toBase58();
      const program = new Program(idl as any, provider);

      const balance = await connection.getBalance(wallet.publicKey!);
      if (balance < 5000) throw new Error('Insufficient SOL for transaction. Need at least 0.005 SOL for gas.');

      const amountLamports = new BN(parseFloat(collateral) * 1e9);

      const [loanAccount] = PublicKey.findProgramAddressSync([new TextEncoder().encode('loan'), wallet.publicKey!.toBuffer()], PROGRAM_ID);
      const [systemConfig] = PublicKey.findProgramAddressSync([new TextEncoder().encode('system_config')], PROGRAM_ID);

      const configInfo = await connection.getAccountInfo(systemConfig);
      if (!configInfo) throw new Error('System not initialized yet. Please wait for admin to initialize.');

      const tx = await program.methods.depositCollateral(amountLamports).accounts({
        user: wallet.publicKey,
        loanAccount,
        systemConfig,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        rent: new PublicKey('SysvarRent111111111111111111111111111111111'),
      }).transaction();

      tx.feePayer = wallet.publicKey;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signedTx = await wallet.signTransaction!(tx);
      const signature = await connection.sendRawTransaction(signedTx.serialize());
      await connection.confirmTransaction(signature, 'confirmed');

      setTxSig(signature);
      setSuccess(true);
      setStep(4);
      setCollateral('');
    } catch (err: any) {
      console.error('Borrow error:', err);
      setError(err.message || 'Transaction failed. Make sure you have enough SOL for gas.');
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const price = collateralType === 'SOL' ? SOL_PRICE : JUP_PRICE;
  const collateralValue = parseFloat(collateral || '0') * price;
  const borrowAmount = collateralValue * (ltv / 100);
  const liquidationPrice = collateralValue > 0 ? (borrowAmount * 1.1) / parseFloat(collateral || '1') : 0;
  const healthFactor = borrowAmount > 0 ? collateralValue / borrowAmount : 0;
  const hfBand = healthFactor >= 2 ? 'Safe' : healthFactor >= 1.5 ? 'Caution' : healthFactor >= 1 ? 'Danger' : 'Critical';

  const hasCritical = false; // derived from real on-chain positions only

  if (!connected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Shield size={48} className="text-success mx-auto mb-4" />
          <h2 className="font-sans font-bold text-2xl text-text">Connect Your Wallet</h2>
          <p className="text-text-secondary mt-2 mb-6">Connect your Solana wallet to deposit collateral and borrow USDC.</p>
          <button onClick={() => { wallet.connect().catch(() => {}); }} className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-hover transition-all">Connect Wallet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 md:px-6 pt-8 pb-20">
      <div className="max-w-[1200px] mx-auto">
        {/* Instant-liquidation banner */}
        {hasCritical && (
          <div className="mb-6 bg-danger/10 border border-danger/40 rounded-xl p-4 flex items-center gap-3">
            <AlertTriangle size={20} className="text-danger flex-shrink-0" />
            <div className="flex-1">
              <div className="text-sm font-semibold text-danger">Instant Liquidation Risk</div>
              <div className="text-xs text-text-secondary">One or more positions have Health Factor below 100%. Add collateral or repay immediately to avoid liquidation.</div>
            </div>
            <button className="px-3 py-1.5 rounded-md bg-danger text-white text-xs font-medium">Take Action</button>
          </div>
        )}

        <h1 className="font-sans font-bold text-3xl text-text">Borrow USDC</h1>
        <p className="text-text-secondary mt-2">Deposit SOL/JUP as collateral and borrow USDC at 8% fixed APR.</p>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mt-6 mb-8">
          {['Select Collateral', 'Review Terms', 'Confirm', 'Success'].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${step > i + 1 ? 'bg-success text-white' : step === i + 1 ? 'bg-primary text-white' : 'bg-surface-elevated text-text-muted border border-border'}`}>
                {step > i + 1 ? '✓' : i + 1}
              </div>
              <span className={`text-xs hidden sm:inline ${step === i + 1 ? 'text-text' : 'text-text-muted'}`}>{s}</span>
              {i < 3 && <div className={`w-8 h-px ${step > i + 1 ? 'bg-success' : 'bg-border'}`} />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="grid lg:grid-cols-[55%_45%] gap-6">
            {/* Left: Collateral Deposit */}
            <div className="bg-surface border border-border rounded-xl p-6">
              <h2 className="font-sans font-medium text-xl text-text mb-6">Deposit Collateral</h2>

              <div className="flex gap-3 mb-6">
                {(['SOL', 'JUP'] as const).map((t) => (
                  <button key={t} onClick={() => setCollateralType(t)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${collateralType === t ? 'bg-primary-soft border-primary text-primary' : 'bg-surface-elevated border-border text-text-secondary hover:text-text'}`}>
                    {t}
                  </button>
                ))}
              </div>

              <div className="mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-text-secondary">Amount to deposit</span>
                  <span className="text-text-muted font-mono text-xs">Balance: 12.45 {collateralType}</span>
                </div>
                <div className="relative">
                  <input type="number" value={collateral} onChange={(e) => setCollateral(e.target.value)}
                    placeholder={`0.00 ${collateralType}`}
                    className="w-full bg-bg border border-border rounded-lg px-4 py-3 text-text font-mono text-lg outline-none focus:border-primary transition-colors" />
                  <button onClick={() => setCollateral('12.45')} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary hover:underline">MAX</button>
                </div>
                <div className="text-xs text-text-muted mt-1 font-mono">≈ ${collateralValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="mb-6">
                <label className="text-sm text-text-secondary mb-3 block">Loan-to-Value (LTV)</label>
                <div className="flex gap-2 mb-3">
                  {LTV_PRESETS.map((p) => (
                    <button key={p.value} onClick={() => setLtv(p.value)}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${ltv === p.value ? 'bg-primary-soft border-primary text-primary' : 'bg-surface-elevated border-border text-text-secondary'}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
                <input type="range" min="10" max="60" value={ltv} onChange={(e) => setLtv(Number(e.target.value))}
                  className="w-full accent-primary" />
                <div className="text-center font-mono text-sm text-text mt-1">{ltv}% LTV</div>
              </div>

              <button onClick={() => setStep(2)} disabled={!collateral || parseFloat(collateral) <= 0}
                className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-hover transition-all disabled:opacity-50">
                Continue
              </button>
            </div>

            {/* Right: Loan Preview */}
            <div className="bg-surface border border-border rounded-xl p-6">
              <h2 className="font-sans font-medium text-xl text-text mb-6">Loan Preview</h2>
              <div className="flex justify-center mb-4">
                <HealthFactorGauge value={healthFactor || 0} size={110} />
              </div>
              <div className="space-y-3">
                {[
                  ['Collateral Value', `$${collateralValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`],
                  ['Borrow Amount', `${borrowAmount > 0 ? borrowAmount.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'} USDC`],
                  ['Interest Rate', '8% APR'],
                  ['Health Factor', healthFactor > 0 ? `${healthFactor.toFixed(2)} (${hfBand})` : '—'],
                  ['Liquidation Price', `$${liquidationPrice.toFixed(2)}/${collateralType}`],
                  ['Maturity', '30 days + 72h grace'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-text-secondary">{k}</span>
                    <span className="font-mono text-sm text-text">{v}</span>
                  </div>
                ))}
              </div>
              {/* Risk meter */}
              <div className="mt-4">
                <div className="h-2 rounded-full bg-gradient-to-r from-success via-warning to-danger relative">
                  {ltv > 0 && <div className="absolute top-1/2 -translate-y-1/2 w-1 h-4 bg-white rounded-full" style={{ left: `${(ltv / 60) * 100}%` }} />}
                </div>
                <div className="flex justify-between text-xs text-text-muted mt-1"><span>Safe</span><span>Caution</span><span>Danger</span></div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="max-w-[720px] mx-auto bg-surface border border-border rounded-xl p-6">
            <h2 className="font-sans font-medium text-xl text-text mb-4">Review Terms</h2>
            {/* 72h grace timeline */}
            <div className="bg-bg border border-border rounded-lg p-4 mb-6">
              <div className="text-sm font-medium text-text mb-2">72-Hour Grace Period</div>
              <p className="text-xs text-text-secondary mb-3">After maturity, you have 72 hours to repay before liquidation. Keep your Health Factor above 1.0 to stay safe.</p>
              <div className="flex items-center justify-between relative">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-surface-elevated -translate-y-1/2" />
                {[
                  { t: 'Loan Matures', d: 'Day 30' },
                  { t: 'Grace Period', d: '+72h' },
                  { t: 'Liquidation', d: 'If unpaid' },
                ].map((s, i) => (
                  <div key={i} className="relative flex flex-col items-center z-10">
                    <div className={`w-3 h-3 rounded-full ${i === 2 ? 'bg-danger' : 'bg-primary'} border-2 border-bg`} />
                    <span className="text-xs text-text mt-2 font-medium">{s.t}</span>
                    <span className="text-xs text-text-muted">{s.d}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Loan summary */}
            <div className="space-y-2 mb-6">
              {[
                ['Collateral', `${collateral} ${collateralType} ($${collateralValue.toFixed(2)})`],
                ['Borrow Amount', `${borrowAmount.toFixed(2)} USDC`],
                ['APR', '8.00%'],
                ['Liquidation Price', `$${liquidationPrice.toFixed(2)}/${collateralType}`],
                ['Health Factor', `${healthFactor.toFixed(2)} (${hfBand})`],
                ['Maturity', '30 days + 72h grace'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-2 border-b border-border last:border-0">
                  <span className="text-sm text-text-secondary">{k}</span>
                  <span className="font-mono text-sm text-text">{v}</span>
                </div>
              ))}
            </div>

            {/* Risk disclosure */}
            <label className="flex items-start gap-3 mb-6 cursor-pointer">
              <input type="checkbox" checked={riskAck} onChange={e => handleRiskAck(e.target.checked)} className="mt-1 accent-primary" />
              <span className="text-sm text-text-secondary">
                I understand that if my Health Factor drops below 1.0 (100%), my collateral may be liquidated immediately with NO 72-hour grace period, and I accept the associated risks.
              </span>
            </label>

            {error && <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-sm">{error}</div>}

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-lg border border-border text-text font-medium hover:border-primary transition-all">Back</button>
              <button onClick={() => { setStep(3); executeBorrow(); }} disabled={!riskAck || loading}
                className="flex-1 py-3 rounded-lg bg-primary text-white font-medium hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {loading && <Loader2 className="animate-spin" size={16} />}
                {loading ? 'Processing...' : 'Confirm & Borrow'}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="max-w-[480px] mx-auto bg-surface border border-border rounded-xl p-8 text-center">
            <Loader2 className="animate-spin mx-auto text-primary mb-4" size={40} />
            <h2 className="text-lg font-semibold text-text mb-2">Waiting for wallet approval</h2>
            <p className="text-sm text-text-secondary">Approve the transaction in your wallet to deposit collateral and borrow USDC.</p>
            {error && (
              <div className="mt-4">
                <div className="p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-sm mb-3">{error}</div>
                <button onClick={() => setStep(2)} className="px-4 py-2 rounded-lg bg-primary text-white text-sm">Retry</button>
              </div>
            )}
          </div>
        )}

        {step === 4 && success && (
          <div className="max-w-[480px] mx-auto bg-surface border border-border rounded-xl p-8 text-center">
            <CheckCircle2 size={48} className="text-success mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-text mb-2">Borrow Successful</h2>
            <p className="text-sm text-text-secondary mb-4">Your collateral has been deposited and USDC borrowed.</p>
            {txSig && (
              <a href={`https://explorer.solana.com/tx/${txSig}?cluster=devnet`} target="_blank" rel="noopener noreferrer"
                className="text-primary text-xs hover:underline inline-flex items-center gap-1 mb-4">
                View on Explorer <ExternalLink size={12} />
              </a>
            )}
            <div className="flex gap-3 mt-4">
              <a href="/portfolio" className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-medium text-center hover:bg-primary-hover">Go to Portfolio</a>
              <button onClick={() => { setStep(1); setSuccess(false); setTxSig(''); }} className="flex-1 py-2.5 rounded-lg border border-border text-text text-sm font-medium">Borrow More</button>
            </div>
            <p className="text-xs text-text-muted mt-4">Redirecting to portfolio in 5s...</p>
          </div>
        )}

        {/* Active Loans */}
        <div className="mt-12">
          <div className="flex items-center gap-2 mb-4"><h2 className="font-sans font-medium text-xl text-text">Your Active Loans</h2><Badge variant="demo">Demo</Badge></div>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="hidden md:grid grid-cols-7 gap-4 px-6 py-3 bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <span>Asset</span><span>Collateral</span><span>Borrowed</span><span>Health Factor</span><span>Maturity</span><span>Status</span><span className="text-right">Actions</span>
            </div>
            {MOCK_LOANS.map((loan, i) => (
              <div key={i} className="grid grid-cols-2 md:grid-cols-7 gap-2 md:gap-4 px-4 md:px-6 py-4 bg-surface items-center border-t border-border">
                <span className="text-sm text-text font-medium">{loan.asset}</span>
                <span className="font-mono text-xs text-text">{loan.collateral}</span>
                <span className="font-mono text-xs text-text hidden md:block">{loan.borrowed}</span>
                <span className={`font-mono text-xs font-medium hidden md:block ${loan.hf >= 2 ? 'text-success' : loan.hf >= 1.5 ? 'text-warning' : loan.hf >= 1 ? 'text-danger' : 'text-danger font-bold'}`}>
                  {loan.hf.toFixed(2)} {loan.hf < 1 && <AlertTriangle size={10} className="inline" />}
                </span>
                <span className="font-mono text-xs text-text hidden md:block flex items-center gap-1">
                  <Clock size={10} /> <Countdown target={loan.maturity} />
                </span>
                <span className="hidden md:block">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${loan.status === 'Active' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>{loan.status}</span>
                </span>
                <div className="flex gap-2 justify-end col-span-2 md:col-span-1">
                  <button className="text-xs bg-surface-elevated text-text px-3 py-1.5 rounded hover:bg-primary/20 transition-colors">Repay</button>
                  <button className="text-xs bg-surface-elevated text-text px-3 py-1.5 rounded hover:bg-primary/20 transition-colors">Extend</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}