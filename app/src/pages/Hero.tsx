import { Link } from 'react-router-dom';
import { Shield, TrendingUp, Store, Clock, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const STATS = [
  { label: 'Total Value Locked', value: '—', demo: true },
  { label: 'Active Loans', value: '—', demo: true },
  { label: 'Fixed APR', value: '8%', demo: false },
  { label: 'Grace Period', value: '72h', demo: false },
];

export default function Hero() {
  return (
    <section className="relative px-4 md:px-6 pt-12 pb-8">
      <div className="max-w-[1280px] mx-auto w-full">
        <div className="max-w-[640px]">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/30">Devnet beta</span>
            <span className="text-xs text-text-muted">Unaudited · Code is law</span>
          </div>
          <h1 className="font-semibold text-text" style={{ fontSize: 'clamp(30px, 5vw, 48px)', lineHeight: 1.1, letterSpacing: '-1px' }}>
            Borrow USDC without selling your crypto
          </h1>
          <p className="mt-4 text-base text-text-secondary leading-relaxed max-w-[520px]">
            Deposit SOL or JUP as collateral, borrow USDC at a fixed 8% APR. Earn yield by supplying USDC. Built on Solana with Pinocchio.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to="/borrow" className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-md text-sm font-medium hover:bg-primary-hover transition-colors">
              <Shield size={16} /> Start Borrowing
            </Link>
            <Link to="/earn" className="inline-flex items-center gap-2 border border-border text-text px-5 py-2.5 rounded-md text-sm font-medium hover:border-border-strong transition-colors">
              <TrendingUp size={16} /> Start Earning
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">
          {[
            { icon: Shield, label: 'Borrow', desc: 'Collateral → USDC', to: '/borrow' },
            { icon: TrendingUp, label: 'Earn', desc: 'Deposit → Yield', to: '/earn' },
            { icon: Store, label: 'Pawn Shop', desc: 'Buy at discount', to: '/pawn-shop' },
            { icon: Sparkles, label: 'Keeper', desc: 'Liquidations', to: '/keeper' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.to} className="bg-surface border border-border p-4 rounded-lg hover:border-border-strong transition-colors">
                <Icon size={20} className="text-text-secondary" />
                <div className="mt-2 font-medium text-text text-sm">{item.label}</div>
                <div className="text-xs text-text-muted mt-0.5">{item.desc}</div>
              </Link>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-8">
          <div className="bg-surface border border-border rounded-lg p-5">
            <div className="flex items-center gap-2 text-text-secondary mb-2">
              <Sparkles size={14} /> <span className="text-xs font-medium uppercase tracking-wider">Fixed Rate</span>
            </div>
            <div className="font-mono text-3xl font-semibold text-text">8% <span className="text-base font-normal text-text-muted">APR</span></div>
            <p className="text-sm text-text-secondary mt-1">No variable rates. Predictable returns.</p>
          </div>
          <div className="bg-surface border border-border rounded-lg p-5">
            <div className="flex items-center gap-2 text-text-secondary mb-2">
              <Clock size={14} /> <span className="text-xs font-medium uppercase tracking-wider">Grace Period</span>
            </div>
            <div className="font-mono text-3xl font-semibold text-text">72h <span className="text-base font-normal text-text-muted">buffer</span></div>
            <p className="text-sm text-text-secondary mt-1">Time to top up before liquidation.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="bg-surface border border-border p-3 rounded-lg">
              <div className="text-xs text-text-muted uppercase tracking-wider">{stat.label}</div>
              <div className="font-mono text-lg font-medium mt-1 text-text flex items-center gap-2">
                {stat.value}
                {stat.demo && <Badge variant="demo">Demo</Badge>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
