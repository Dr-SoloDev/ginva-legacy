import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { LayoutGrid, DollarSign, Zap, Briefcase, MoreHorizontal } from "lucide-react";

const tabs = [
  { label: "Markets", icon: LayoutGrid, path: "/markets" },
  { label: "Borrow", icon: DollarSign, path: "/borrow" },
  { label: "Earn", icon: Zap, path: "/earn" },
  { label: "Portfolio", icon: Briefcase, path: "/portfolio" },
  { label: "More", icon: MoreHorizontal, path: "/more" },
];

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-surface border-t border-border pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16">
        {tabs.map((t) => {
          const active = location.pathname.startsWith(t.path);
          const Icon = t.icon;
          return (
            <button
              key={t.path}
              onClick={() => navigate(t.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-xs transition-colors",
                active ? "text-primary" : "text-text-muted hover:text-text"
              )}
            >
              <Icon size={20} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
