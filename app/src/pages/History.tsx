import { useState, useMemo } from 'react';
import { Download, Search, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface Tx {
  id: string;
  type: 'Borrow' | 'Repay' | 'Deposit Collateral' | 'Supply' | 'Withdraw' | 'Interest' | 'Liquidation';
  asset: string;
  amount: string;
  amountNum: number;
  date: string;
  status: 'Confirmed' | 'Pending' | 'Failed';
  txSig: string;
}

const TXS: Tx[] = [
  { id: '1', type: 'Deposit Collateral', asset: 'SOL', amount: '+50.00 SOL', amountNum: 3412.5, date: '2026-04-20', status: 'Confirmed', txSig: '5Kx...9mP' },
  { id: '2', type: 'Borrow', asset: 'USDC', amount: '+2,450.00 USDC', amountNum: 2450, date: '2026-04-20', status: 'Confirmed', txSig: '7Ab...3dE' },
  { id: '3', type: 'Supply', asset: 'USDC', amount: '-5,000.00 USDC', amountNum: -5000, date: '2026-04-18', status: 'Confirmed', txSig: '9Fg...1iJ' },
  { id: '4', type: 'Interest', asset: 'USDC', amount: '+33.33 USDC', amountNum: 33.33, date: '2026-04-19', status: 'Pending', txSig: '2Kl...0nO' },
  { id: '5', type: 'Repay', asset: 'USDC', amount: '-500.00 USDC', amountNum: -500, date: '2026-04-21', status: 'Confirmed', txSig: '4Mn...5pQ' },
  { id: '6', type: 'Liquidation', asset: 'JUP', amount: '-1,200 JUP', amountNum: -984, date: '2026-04-22', status: 'Confirmed', txSig: '6Rs...7tU' },
];

const TYPES = ['All', 'Borrow', 'Repay', 'Deposit Collateral', 'Supply', 'Withdraw', 'Interest', 'Liquidation'];

export default function History() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(() => {
    return TXS.filter(t => {
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (search && !t.asset.toLowerCase().includes(search.toLowerCase()) && !t.type.toLowerCase().includes(search.toLowerCase())) return false;
      if (dateFrom && t.date < dateFrom) return false;
      if (dateTo && t.date > dateTo) return false;
      return true;
    });
  }, [search, typeFilter, dateFrom, dateTo]);

  const exportCsv = () => {
    const header = 'Type,Asset,Amount,Date,Status,TxSig\n';
    const rows = filtered.map(t => `${t.type},${t.asset},${t.amount},${t.date},${t.status},${t.txSig}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ginva-history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-text mb-1">Transaction History</h1>
          <p className="text-text-secondary text-sm">All your on-chain activity.</p>
        </div>
        <button onClick={exportCsv} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
            aria-label="Search transactions"
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2.5 text-text text-sm outline-none focus:border-primary" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          aria-label="Filter by transaction type"
          className="bg-surface border border-border rounded-lg px-3 py-2.5 text-text text-sm outline-none focus:border-primary">
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
          aria-label="Filter from date"
          className="bg-surface border border-border rounded-lg px-3 py-2.5 text-text text-sm outline-none focus:border-primary" />
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
          aria-label="Filter to date"
          className="bg-surface border border-border rounded-lg px-3 py-2.5 text-text text-sm outline-none focus:border-primary" />
      </div>

      {/* Table desktop */}
      <div className="hidden md:block border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface text-xs text-text-secondary uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Asset</th>
              <th className="text-right px-4 py-3">Amount</th>
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Tx</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(t => (
              <tr key={t.id} className="border-t border-border hover:bg-surface/50">
                <td className="px-4 py-3 text-text flex items-center gap-1">
                  {t.amountNum >= 0 ? <ArrowDownLeft size={12} className="text-success" /> : <ArrowUpRight size={12} className="text-warning" />}
                  {t.type}
                </td>
                <td className="px-4 py-3 font-mono text-text">{t.asset}</td>
                <td className={`px-4 py-3 text-right font-mono ${t.amountNum >= 0 ? 'text-success' : 'text-text'}`}>{t.amount}</td>
                <td className="px-4 py-3 font-mono text-text-muted">{t.date}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${t.status === 'Confirmed' ? 'bg-success/20 text-success' : t.status === 'Pending' ? 'bg-warning/20 text-warning' : 'bg-danger/20 text-danger'}`}>{t.status}</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-primary">{t.txSig}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-text-muted">No transactions match your filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.map(t => (
          <div key={t.id} className="bg-surface border border-border rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text">{t.type}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${t.status === 'Confirmed' ? 'bg-success/20 text-success' : t.status === 'Pending' ? 'bg-warning/20 text-warning' : 'bg-danger/20 text-danger'}`}>{t.status}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">{t.asset}</span>
              <span className={`font-mono ${t.amountNum >= 0 ? 'text-success' : 'text-text'}`}>{t.amount}</span>
            </div>
            <div className="flex justify-between text-xs mt-1">
              <span className="text-text-muted">{t.date}</span>
              <span className="font-mono text-primary">{t.txSig}</span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-center text-text-muted py-8">No transactions match your filters.</div>}
      </div>
    </div>
  );
}