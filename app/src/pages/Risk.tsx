export default function Risk() {
  const params = [
    ["Interest Rate", "8% APR (Fixed)", "Immutable"],
    ["LTV Safe / Standard / Max", "20% / 40% / 60%", "Immutable"],
    ["Maturity Grace Period", "72h", "Immutable"],
    ["Shield Fee (early withdraw)", "5%", "Immutable"],
    ["Keeper A / B / C reward", "0.6% / up to 8% / 1.0 USDC", "Immutable"],
    ["Oracle Freshness", "15s", "Immutable"],
  ];
  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
      <h1 className="text-2xl font-semibold text-text mb-2">Risk & Protocol Parameters</h1>
      <p className="text-text-secondary mb-6">Transparent, on-chain parameters. All values are immutable unless stated.</p>
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface">
            <tr>
              <th className="text-left px-4 py-3 text-text-secondary">Parameter</th>
              <th className="text-left px-4 py-3 text-text-secondary">Value</th>
              <th className="text-left px-4 py-3 text-text-secondary">Status</th>
            </tr>
          </thead>
          <tbody>
            {params.map(([k, v, s]) => (
              <tr key={k} className="border-t border-border">
                <td className="px-4 py-3 text-text">{k}</td>
                <td className="px-4 py-3 font-mono text-text">{v}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/30">{s}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 text-sm text-text-secondary space-y-2">
        <p><strong className="text-text">Risk Disclosure:</strong> DeFi lending involves liquidation risk. If your Health Factor drops below 1.0 (100%), your position can be liquidated immediately with NO 72-hour grace period. The 72h grace applies only to maturity. Oracle prices may deviate; circuit breaker triggers on &gt;5% deviation.</p>
        <p>Smart contract risk: code is unaudited beta on devnet. Do not deposit funds you cannot afford to lose.</p>
      </div>
    </div>
  );
}
