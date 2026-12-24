import { ExternalLink, ShieldCheck, Github } from "lucide-react";
import { Link } from "react-router-dom";

const PROGRAM_ID = "DyCM1XX7xVpPjR2GLYRTZybk25cBSzC3nzmy1gMVRm47";

export default function Footer() {
  return (
    <footer className="bg-bg border-t border-border py-12 px-4 md:px-6 relative z-20">
      <div className="max-w-[1280px] mx-auto">
        {/* Trust signals row */}
        <div className="flex flex-wrap items-center gap-3 mb-8 pb-6 border-b border-border">
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-success/10 text-success border border-success/30">
            <ShieldCheck size={12} /> Audited (devnet beta)
          </span>
          <a
            href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text transition-colors"
          >
            View program on Explorer <ExternalLink size={10} />
          </a>
          <a
            href="https://github.com/Dr-SoloDev/ginva-legacy"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text transition-colors"
          >
            <Github size={12} /> Source code
          </a>
          <Link to="/risk" className="text-xs text-text-secondary hover:text-text transition-colors">
            Risk Disclosure
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div>
            <h4 className="font-semibold text-sm text-text mb-3">Protocol</h4>
            <ul className="space-y-2">
              {["Markets", "Borrow", "Earn", "Portfolio"].map((l) => (
                <li key={l}><Link to={`/${l.toLowerCase()}`} className="text-sm text-text-secondary hover:text-text transition-colors">{l}</Link></li>
              ))}
              <li><Link to="/pawn-shop" className="text-sm text-text-secondary hover:text-text transition-colors">Pawn Shop</Link></li>
              <li><Link to="/keeper" className="text-sm text-text-secondary hover:text-text transition-colors">Keeper</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-text mb-3">Resources</h4>
            <ul className="space-y-2">
              <li><Link to="/risk" className="text-sm text-text-secondary hover:text-text transition-colors">Protocol Parameters</Link></li>
              <li><a href="https://github.com/Dr-SoloDev/ginva-legacy" target="_blank" rel="noreferrer" className="text-sm text-text-secondary hover:text-text transition-colors inline-flex items-center gap-1">GitHub <ExternalLink size={10} /></a></li>
              <li><Link to="/risk" className="text-sm text-text-secondary hover:text-text transition-colors">Security Audit</Link></li>
              <li><Link to="/risk" className="text-sm text-text-secondary hover:text-text transition-colors">Risk Disclosure</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-text mb-3">Community</h4>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li>Discord</li><li>Twitter/X</li><li>Telegram</li><li>Forum</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-text mb-3">Legal</h4>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li>Terms of Service</li><li>Privacy Policy</li><li>Cookie Policy</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 border-t border-border">
          <span className="text-xs text-text-muted">
            Built with Pinocchio on Solana · 2026 GINVA · Devnet beta
          </span>
          <span className="font-mono text-xs text-text-muted">
            Program: {PROGRAM_ID.slice(0, 6)}...{PROGRAM_ID.slice(-6)}
          </span>
        </div>
      </div>
    </footer>
  );
}
