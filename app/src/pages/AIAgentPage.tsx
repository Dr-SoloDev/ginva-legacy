import { useState, useRef, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Bot, Pause, Settings, FileText, Activity, Send, Loader2, Shield, AlertTriangle } from 'lucide-react';

const AI_CHAT_API = 'https://ai-chat-cloudflare.achaisirum.workers.dev/api/chat';

interface ChatMessage { role: 'user' | 'assistant' | 'system'; content: string; }

const MONITORED_POSITIONS = [
  { borrower: '7x9K...3mP2', collateral: '25.5 SOL', hf: 0.95, status: 'Liquidating' },
  { borrower: 'Ab2C...4dE5', collateral: '100 JUP', hf: 0.88, status: 'Liquidating' },
  { borrower: 'Fg6H...7iJ8', collateral: '12.0 SOL', hf: 1.42, status: 'Watching' },
  { borrower: 'Kl9M...0nO1', collateral: '50.0 SOL', hf: 2.10, status: 'Safe' },
];

const ACTIVITY_LOG = [
  { time: '2026-04-22 14:32', action: 'Liquidated 25.5 SOL', reward: '$10.44', status: 'Confirmed' },
  { time: '2026-04-22 12:10', action: 'Monitored position 7x9K...3mP2', reward: '—', status: 'Info' },
  { time: '2026-04-21 09:45', action: 'Finalized settlement 12.0 SOL', reward: '1.0 USDC', status: 'Confirmed' },
  { time: '2026-04-20 18:20', action: 'Alert: HF dropped below 1.1', reward: '—', status: 'Warning' },
];

export default function AIAgentPage() {
  const wallet = useWallet();
  const connected = wallet.connected;
  const connect = wallet.connect;
  const [agentStatus, setAgentStatus] = useState<'online' | 'paused'>('online');
  const [keeperRole, setKeeperRole] = useState<'A' | 'B' | 'C'>('A');
  const [hfThreshold, setHfThreshold] = useState(1.1);
  const [autoExecute, setAutoExecute] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Hello! I'm your AI Agent. Ask me about GINVA protocol, liquidation strategies, or keeper configuration." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMessage: ChatMessage = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    try {
      const response = await fetch(AI_CHAT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMessage] })
      });
      if (!response.ok) throw new Error('API request failed');
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream');
      const decoder = new TextDecoder();
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        setMessages(prev => {
          const updated = [...prev];
          const lastMsg = updated[updated.length - 1];
          if (lastMsg?.role === 'assistant') lastMsg.content += text;
          return updated;
        });
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally { setLoading(false); }
  };

  if (!connected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Bot size={48} className="text-success mx-auto mb-4" />
          <h2 className="font-sans font-bold text-2xl text-text">Connect Your Wallet</h2>
          <p className="text-text-secondary mt-2 mb-6">Connect to deploy and manage your AI Agent Keeper.</p>
          <button onClick={connect} className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-hover transition-all">Connect Wallet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 md:px-6 pt-8 pb-20">
      <div className="max-w-[1100px] mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <Bot size={28} className="text-primary" />
          <h1 className="font-sans font-bold text-3xl text-text">AI Agent Keeper</h1>
        </div>
        <p className="text-text-secondary mt-1 max-w-[600px]">
          Deploy human-controlled AI agents that earn income for you. You own the wallet, you authorize actions, you receive rewards.
        </p>

        {/* Agent status */}
        <div className="bg-surface border border-border rounded-xl p-6 mt-8">
          <div className="flex items-center gap-3 mb-6">
            <div className={`w-3 h-3 rounded-full ${agentStatus === 'online' ? 'bg-success animate-pulse' : 'bg-warning animate-pulse'}`} />
            <span className={`text-sm font-medium ${agentStatus === 'online' ? 'text-success' : 'text-warning'}`}>
              {agentStatus === 'online' ? 'Agent Online' : 'Agent Paused'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-6">
            <div><div className="text-xs text-text-secondary uppercase tracking-wider">Events Processed</div><div className="font-mono text-2xl text-text mt-1">47</div></div>
            <div><div className="text-xs text-text-secondary uppercase tracking-wider">Rewards Earned</div><div className="font-mono text-2xl text-success mt-1">$28.20</div></div>
            <div><div className="text-xs text-text-secondary uppercase tracking-wider">Uptime</div><div className="font-mono text-2xl text-text mt-1">99.7%</div></div>
          </div>
          <div className="flex gap-3 mt-6 flex-wrap">
            <button onClick={() => setAgentStatus(agentStatus === 'online' ? 'paused' : 'online')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${agentStatus === 'online' ? 'bg-warning/20 border-warning/50 text-warning' : 'bg-success/20 border-success/50 text-success'}`}>
              <Pause size={14} /> {agentStatus === 'online' ? 'Pause Agent' : 'Resume Agent'}
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-surface-elevated border border-border text-text hover:border-primary transition-all">
              <Settings size={14} /> Configure
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-surface-elevated border border-border text-text hover:border-primary transition-all">
              <FileText size={14} /> View Logs
            </button>
          </div>
        </div>

        {/* Position monitoring */}
        <div className="bg-surface border border-border rounded-xl p-6 mt-6">
          <h2 className="font-sans font-medium text-xl text-text mb-4 flex items-center gap-2">
            <Shield size={18} className="text-primary" /> Position Monitoring
          </h2>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-4 gap-4 px-4 py-3 bg-surface-elevated text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <span>Borrower</span><span>Collateral</span><span>Health Factor</span><span>Status</span>
            </div>
            {MONITORED_POSITIONS.map((p, i) => (
              <div key={i} className="grid grid-cols-4 gap-4 px-4 py-3 bg-surface items-center border-t border-border">
                <span className="font-mono text-xs text-text">{p.borrower}</span>
                <span className="font-mono text-xs text-text">{p.collateral}</span>
                <span className={`font-mono text-xs font-medium ${p.hf < 1 ? 'text-danger' : p.hf < 1.5 ? 'text-warning' : 'text-success'}`}>
                  {p.hf < 1 && <AlertTriangle size={10} className="inline mr-1" />}{p.hf.toFixed(2)}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full w-fit ${p.status === 'Liquidating' ? 'bg-danger/20 text-danger' : p.status === 'Watching' ? 'bg-warning/20 text-warning' : 'bg-success/20 text-success'}`}>{p.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Chat */}
        <div className="bg-surface border border-border rounded-xl p-6 mt-6">
          <h2 className="font-sans font-medium text-xl text-text mb-4">AI Assistant</h2>
          <div className="h-[280px] overflow-y-auto space-y-4 mb-4 p-4 bg-bg rounded-lg border border-border">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-surface-elevated text-text'}`}>
                  {msg.content}
                  {msg.role === 'assistant' && idx === messages.length - 1 && loading && <Loader2 size={14} className="animate-spin inline ml-2" />}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="flex gap-2">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask about GINVA..." disabled={loading}
              className="flex-1 bg-bg border border-border rounded-lg px-4 py-2.5 text-text text-sm outline-none focus:border-primary transition-colors" />
            <button onClick={handleSendMessage} disabled={loading || !input.trim()}
              className="bg-primary text-white px-4 py-2.5 rounded-lg hover:bg-primary-hover transition-all disabled:opacity-50">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </div>
        </div>

        {/* Revenue share */}
        <div className="bg-surface border border-border rounded-xl p-6 mt-6">
          <h2 className="font-sans font-medium text-xl text-text mb-4">Revenue Sharing</h2>
          <p className="text-sm text-text-secondary mb-4">$100 Liquidation Event Distribution</p>
          <div className="h-8 rounded-full overflow-hidden flex">
            <div className="bg-success flex items-center justify-center text-xs text-white font-medium" style={{ width: '45%' }}>You 45%</div>
            <div className="bg-info flex items-center justify-center text-xs text-white font-medium" style={{ width: '35%' }}>Agent 35%</div>
            <div className="bg-purple-500 flex items-center justify-center text-xs text-white font-medium" style={{ width: '20%' }}>Protocol 20%</div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center"><div className="font-mono text-lg text-success">$2.70</div><div className="text-xs text-text-secondary">10 events/mo</div></div>
            <div className="text-center"><div className="font-mono text-lg text-success">$27.00</div><div className="text-xs text-text-secondary">100 events/mo</div></div>
            <div className="text-center"><div className="font-mono text-lg text-success">$270+</div><div className="text-xs text-text-secondary">1000+ events/mo</div></div>
          </div>
        </div>

        {/* Activity log */}
        <div className="bg-surface border border-border rounded-xl p-6 mt-6">
          <h2 className="font-sans font-medium text-xl text-text mb-4 flex items-center gap-2">
            <Activity size={18} className="text-primary" /> Liquidation Activity Log
          </h2>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-4 gap-4 px-4 py-3 bg-surface-elevated text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <span>Time</span><span>Action</span><span>Reward</span><span>Status</span>
            </div>
            {ACTIVITY_LOG.map((a, i) => (
              <div key={i} className="grid grid-cols-4 gap-4 px-4 py-3 bg-surface items-center border-t border-border">
                <span className="font-mono text-xs text-text-muted">{a.time}</span>
                <span className="text-sm text-text">{a.action}</span>
                <span className="font-mono text-xs text-success">{a.reward}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full w-fit ${a.status === 'Confirmed' ? 'bg-success/20 text-success' : a.status === 'Warning' ? 'bg-warning/20 text-warning' : 'bg-info/20 text-info'}`}>{a.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Config */}
        <div className="bg-surface border border-border rounded-xl p-6 mt-6">
          <h2 className="font-sans font-medium text-xl text-text mb-6">Agent Configuration</h2>
          <div className="space-y-5">
            <div>
              <label className="text-sm text-text-secondary mb-2 block">Keeper Role</label>
              <div className="flex gap-2">
                {(['A', 'B', 'C'] as const).map((r) => (
                  <button key={r} onClick={() => setKeeperRole(r)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${keeperRole === r ? 'bg-primary-soft border-primary text-primary' : 'bg-surface-elevated border-border text-text-secondary'}`}>
                    {r === 'A' ? 'Trigger' : r === 'B' ? 'Storefront' : 'Finalize'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-secondary">Min Health Factor Threshold</span>
                <span className="font-mono text-text">{hfThreshold.toFixed(2)}</span>
              </div>
              <input type="range" min="1.0" max="1.5" step="0.01" value={hfThreshold} onChange={(e) => setHfThreshold(Number(e.target.value))} className="w-full accent-primary" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-text-secondary" />
                <span className="text-sm text-text">Auto-execute transactions</span>
              </div>
              <button onClick={() => setAutoExecute(!autoExecute)} className={`w-11 h-6 rounded-full transition-colors relative ${autoExecute ? 'bg-primary' : 'bg-surface-elevated'}`}>
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${autoExecute ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
            <div>
              <label className="text-sm text-text-secondary mb-2 block">Max Transaction Value (USDC)</label>
              <input type="number" defaultValue="10000" className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-text font-mono outline-none focus:border-primary transition-colors" />
            </div>
            <button className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-hover transition-all">Save Configuration</button>
          </div>
        </div>
      </div>
    </div>
  );
}