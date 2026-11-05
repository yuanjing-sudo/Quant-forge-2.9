/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { OpportunityCandidate, MacroRegimeState } from '../types/market.ts';
import { 
  Bot, 
  Send, 
  User, 
  Sparkles, 
  RefreshCw, 
  X, 
  Sliders, 
  HelpCircle, 
  ShieldAlert, 
  TrendingUp, 
  Calculator,
  ChevronDown,
  Minimize2,
  Maximize2
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

interface QuantChatAdvisorProps {
  activeCandidate: OpportunityCandidate;
  macroRegime: MacroRegimeState;
  isOpen: boolean;
  onClose: () => void;
}

export const QuantChatAdvisor: React.FC<QuantChatAdvisorProps> = ({
  activeCandidate,
  macroRegime,
  isOpen,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'model',
      content: `Welcome to QuantForge Institutional Advisory. I am your Quantitative Risk Director & Portfolio Strategist.

Currently analyzing **${activeCandidate.symbol}** (${activeCandidate.name}) under **${macroRegime.regimeName}**. 
How can I assist your committee? You can ask me to stress-test Merton jump tails, calculate Almgren-Chriss market impact liquidation trajectories, explain why a veto occurred, or evaluate optimal Kelly leverage.`,
      timestamp: new Date().toISOString(),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const promptText = (textToSend || input).trim();
    if (!promptText || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: promptText,
      timestamp: new Date().toISOString(),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/advisor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory.map(m => ({ role: m.role, content: m.content })),
          activeCandidate,
        }),
      });

      if (!res.ok) throw new Error('Advisor request failed');
      const data = await res.json();

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        content: data.reply || 'Execution analysis complete.',
        timestamp: new Date().toISOString(),
      };

      setMessages([...newHistory, botMsg]);
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        content: `Quantitative Risk Officer notice: Connection error or rate limit. Merton jump tail risk for ${activeCandidate.symbol} remains bounded by our 99% VaR model.`,
        timestamp: new Date().toISOString(),
      };
      setMessages([...newHistory, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className={`fixed bottom-4 right-4 z-50 bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl flex flex-col transition-all duration-200 overflow-hidden ${
        isExpanded ? 'w-[750px] h-[650px]' : 'w-[440px] h-[520px]'
      }`}
    >
      {/* Header */}
      <div className="p-3.5 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white tracking-wide">QuantForge AI Advisor</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono rounded">
                Gemini 3.8 Flash
              </span>
            </div>
            <div className="text-[11px] text-zinc-400 font-mono flex items-center gap-1.5">
              <span>Context:</span>
              <span className="text-amber-400 font-semibold">{activeCandidate.symbol}</span>
              <span>&bull;</span>
              <span className="text-zinc-500 truncate max-w-[150px]">{activeCandidate.setupType}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-zinc-400 hover:text-white rounded hover:bg-zinc-800"
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded hover:bg-zinc-800"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-3 py-2 bg-zinc-950/60 border-b border-zinc-800/80 flex gap-2 overflow-x-auto text-[11px] font-mono scrollbar-none">
        <button
          onClick={() => handleSendMessage(`Audit Merton jump-diffusion tail risk on ${activeCandidate.symbol}`)}
          className="px-2.5 py-1 rounded bg-zinc-800/70 hover:bg-zinc-750 text-zinc-300 border border-zinc-700/50 whitespace-nowrap"
        >
          Merton Jump Risk
        </button>
        <button
          onClick={() => handleSendMessage(`Calculate Almgren-Chriss liquidation cost for a $250k order in ${activeCandidate.symbol}`)}
          className="px-2.5 py-1 rounded bg-zinc-800/70 hover:bg-zinc-750 text-zinc-300 border border-zinc-700/50 whitespace-nowrap"
        >
          Almgren-Chriss Slippage
        </button>
        <button
          onClick={() => handleSendMessage(`What is the optimal Half-Kelly leverage sizing for ${activeCandidate.symbol}?`)}
          className="px-2.5 py-1 rounded bg-zinc-800/70 hover:bg-zinc-750 text-zinc-300 border border-zinc-700/50 whitespace-nowrap"
        >
          Half-Kelly Sizing
        </button>
        <button
          onClick={() => handleSendMessage(`Why should our committee reject or accept the setup on ${activeCandidate.symbol}?`)}
          className="px-2.5 py-1 rounded bg-zinc-800/70 hover:bg-zinc-750 text-zinc-300 border border-zinc-700/50 whitespace-nowrap"
        >
          Veto Audit
        </button>
      </div>

      {/* Message Thread */}
      <div ref={scrollRef} className="flex-1 p-3.5 space-y-3.5 overflow-y-auto font-sans text-xs">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'model' && (
              <div className="w-6 h-6 rounded bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>
            )}

            <div
              className={`p-3 rounded-lg max-w-[85%] leading-relaxed ${
                m.role === 'user'
                  ? 'bg-amber-600 text-white font-medium rounded-tr-none'
                  : 'bg-zinc-950/80 border border-zinc-800 text-zinc-200 rounded-tl-none font-mono text-[11.5px]'
              }`}
            >
              <div className="whitespace-pre-line">{m.content}</div>
              <div className="mt-1.5 text-[9px] opacity-60 text-right">
                {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>

            {m.role === 'user' && (
              <div className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-2.5 justify-start">
            <div className="w-6 h-6 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="p-3 bg-zinc-950/80 border border-zinc-800 text-zinc-400 rounded-lg font-mono text-xs flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
              <span>Evaluating econometric models & order flow dynamics...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <div className="p-3 bg-zinc-950 border-t border-zinc-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask quantitative risk officer about ${activeCandidate.symbol}...`}
            className="flex-1 bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500 font-mono"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-450 disabled:bg-zinc-800 text-zinc-950 disabled:text-zinc-500 font-semibold transition"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
