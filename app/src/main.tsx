import { Buffer } from 'buffer';
(globalThis as any).Buffer = Buffer;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).Buffer = Buffer;

import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { GinvaWalletProvider } from './context/WalletProvider'
import '@solana/wallet-adapter-react-ui/styles.css'
import './styles/tokens.css'
import './index.css'
import App from './App.tsx'

try { if (localStorage.getItem('ginva-theme') === 'light') document.documentElement.classList.add('light'); } catch {}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <GinvaWalletProvider>
      <App />
    </GinvaWalletProvider>
  </BrowserRouter>
)
