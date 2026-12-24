import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { cn } from "@/lib/utils";
import NetworkSwitcher from "./NetworkSwitcher";
import { LayoutGrid, DollarSign, Zap, Briefcase, MoreHorizontal, ChevronDown } from "lucide-react";

interface NavbarProps {
  connected?: boolean;
  walletAddress?: string;
  balance?: { sol: string; usd: string } | null;
  onConnect?: () => void;
}

export function Navbar({ connected, walletAddress, balance }: NavbarProps) {
  void walletAddress;
  const [scrolled, setScrolled] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!showMore) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowMore(false); };
    const onClick = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setShowMore(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [showMore]);

  const isActive = (path: string) => location.pathname.startsWith(path);

  const navItems = [
    { label: "Markets", icon: LayoutGrid, path: "/markets" },
    { label: "Borrow", icon: DollarSign, path: "/borrow" },
    { label: "Earn", icon: Zap, path: "/earn" },
    { label: "Portfolio", icon: Briefcase, path: "/portfolio" },
  ];
  const moreItems = [
    { label: "Pawn Shop", path: "/pawn-shop" },
    { label: "Keeper", path: "/keeper" },
    { label: "AI Agent", path: "/ai-agent" },
    { label: "History", path: "/history" },
    { label: "Settings", path: "/settings" },
    { label: "Risk", path: "/risk" },
  ];

  return (
    <nav
      className={cn(
        "sticky top-0 z-20 transition-all duration-200 border-b border-border",
        scrolled ? "bg-bg/90 backdrop-blur-md h-14" : "bg-bg/80 backdrop-blur-md h-16"
      )}
    >
      <div className="max-w-[1280px] mx-auto w-full h-full px-4 md:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
          <span className="w-2 h-2 rounded-full bg-primary" />
          <span className="text-text font-semibold text-lg">GINVA</span>
          <span className="hidden sm:inline text-xs px-2 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/30">Devnet</span>
        </div>

        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive(item.path)
                    ? "text-primary bg-primary-soft"
                    : "text-text-secondary hover:text-text hover:bg-surface"
                )}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
          <div className="relative" ref={moreRef}>
            <button
              onClick={() => setShowMore(!showMore)}
              aria-expanded={showMore}
              aria-haspopup="menu"
              aria-label="More navigation"
              className="flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium text-text-secondary hover:text-text hover:bg-surface transition-colors"
            >
              <MoreHorizontal size={16} /> More <ChevronDown size={14} />
            </button>
            {showMore && (
              <div role="menu" className="absolute top-full right-0 mt-2 py-2 min-w-[180px] rounded-lg bg-surface-elevated border border-border shadow-lg z-50">
                {moreItems.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => { navigate(item.path); setShowMore(false); }}
                    role="menuitem"
                    className="flex items-center gap-2.5 w-full px-3.5 py-2 text-sm text-text hover:bg-surface transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 min-w-0 max-w-full overflow-hidden">
          <NetworkSwitcher />
          {connected && balance && (
            <div className="hidden lg:block text-sm text-text-secondary">
              <span className="text-text font-mono">{balance.sol}</span> SOL
            </div>
          )}
          <WalletMultiButton className="!bg-primary !text-white !border-none !rounded-md !font-medium !text-sm !px-4 !py-2 !h-auto" />
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
