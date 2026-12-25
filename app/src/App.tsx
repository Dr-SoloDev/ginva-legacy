import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useState, useEffect } from 'react';
import { Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import BottomNav from './components/BottomNav';
import '@solana/wallet-adapter-react-ui/styles.css';

const Hero = lazy(() => import('./pages/Hero'));
const FeatureCards = lazy(() => import('./pages/FeatureCards'));
const ProtocolParams = lazy(() => import('./pages/ProtocolParams'));
const BorrowPage = lazy(() => import('./pages/BorrowPage'));
const EarnPage = lazy(() => import('./pages/EarnPage'));
const PawnShopPage = lazy(() => import('./pages/PawnShopPage'));
const KeeperPage = lazy(() => import('./pages/KeeperPage'));
const AIAgentPage = lazy(() => import('./pages/AIAgentPage'));
const Markets = lazy(() => import('./pages/Markets'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const History = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Risk = lazy(() => import('./pages/Risk'));
const More = lazy(() => import('./pages/More'));

function Dashboard() {
  return (
    <Suspense fallback={<div className="p-8 text-text-muted">Loading...</div>}>
      <>
        <Hero />
        <FeatureCards />
        <ProtocolParams />
      </>
    </Suspense>
  );
}

function RouteFallback() {
  return <div className="p-8 text-text-muted">Loading...</div>;
}

function AppContent() {
  const { connected, publicKey } = useWallet();
  const [balance, setBalance] = useState<{ sol: string; usd: string } | null>(null);

  useEffect(() => {
    if (connected && publicKey) {
      const connection = new Connection('https://api.devnet.solana.com');
      connection.getBalance(publicKey).then((lamports) => {
        const sol = (lamports / LAMPORTS_PER_SOL).toFixed(2);
        setBalance({ sol, usd: (parseFloat(sol) * 100).toFixed(2) });
      });
    } else {
      setBalance(null);
    }
  }, [connected, publicKey]);

  return (
    <div className="min-h-screen bg-bg text-text">
      <a href="#main" className="skip-link">Skip to main content</a>
      <Navbar
        connected={connected}
        walletAddress={publicKey?.toBase58().slice(0, 6) + '...' + publicKey?.toBase58().slice(-4)}
        balance={balance}
      />
      <main id="main" className="min-h-screen pt-16 pb-20 md:pb-8">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/markets" element={<Markets />} />
            <Route path="/borrow" element={<BorrowPage />} />
            <Route path="/earn" element={<EarnPage />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/risk" element={<Risk />} />
            <Route path="/pawn" element={<Navigate to="/pawn-shop" replace />} />
            <Route path="/pawn-shop" element={<PawnShopPage />} />
            <Route path="/keeper" element={<KeeperPage />} />
            <Route path="/ai-agent" element={<AIAgentPage />} />
            <Route path="/more" element={<More />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}

function App() {
  return <AppContent />;
}

export default App;
