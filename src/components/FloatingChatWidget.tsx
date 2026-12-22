import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, Sparkles, X, MessageSquare, ArrowUpRight, Send, Volume2 } from 'lucide-react';
import { SkinAnalysisResult, UserProfile } from '../types';
import { askSkincareChatbot } from '../services/geminiService';
import { TypingIndicator } from './TypingIndicator';

interface FloatingChatWidgetProps {
  onOpenFullChat: () => void;
  onNavigateTab?: (tab: string) => void;
  onOpenShop?: () => void;
  currentAnalysis: SkinAnalysisResult | null;
  analysisHistory: SkinAnalysisResult[];
  userProfile: UserProfile;
}

export const FloatingChatWidget: React.FC<FloatingChatWidgetProps> = ({
  onOpenFullChat,
  onNavigateTab,
  onOpenShop,
  currentAnalysis,
  analysisHistory,
  userProfile
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMsg, setInputMsg] = useState('');
  const [messages, setMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string; time: string }>>([
    {
      sender: 'bot',
      text: `Hello ${userProfile.name || 'there'}! 👋 I am Glowbot, your friendly AI skincare buddy. I can answer questions, look at product photos, compare your scans, or just chat with you. How's your day going? ✨`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [loading, setLoading] = useState(false);
  const isSendingRef = React.useRef(false);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputMsg).trim();
    if (!textToSend || loading || isSendingRef.current) return;
    isSendingRef.current = true;

    const userMessage = {
      sender: 'user' as const,
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMsg('');
    setLoading(true);

    try {
      const chatMessages = messages.map(m => ({
        id: String(Date.now()),
        sender: m.sender,
        text: m.text,
        timestamp: m.time
      }));

      let storedLanguage: { code: string; name: string; nativeName: string } | undefined;
      try {
        const raw = localStorage.getItem('glowai_chat_language');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.code) {
            storedLanguage = { code: parsed.code, name: parsed.name, nativeName: parsed.nativeName };
          }
        }
      } catch {}

      const botReply = await askSkincareChatbot(
        chatMessages,
        currentAnalysis,
        analysisHistory,
        userProfile,
        textToSend,
        storedLanguage
      );

      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: botReply.answer || "I'm here to help with your skincare routines, skin type diagnosis, and friendly chat! ✨",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      if (botReply.navigationIntent) {
        setTimeout(() => {
          if (botReply.navigationIntent === 'shop') {
            if (onOpenShop) onOpenShop();
            else if (onNavigateTab) onNavigateTab('shop');
          } else if (onNavigateTab) {
            onNavigateTab(botReply.navigationIntent);
          }
        }, 1200);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: "Sorry! I'm having a little connection problem right now. Please try again in a moment. 😊",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      isSendingRef.current = false;
      setLoading(false);
    }
  };

  const quickPills = [
    '🔮 Predict my skin type',
    'What skin type do I have?',
    'Build my AM/PM routine',
    'Best fruits for glowing skin'
  ];

  return (
    <>
      {/* Floating Gemini Chat Trigger Button (Bottom Right) */}
      <div className="fixed bottom-24 right-5 sm:bottom-6 sm:right-6 z-50">
        <AnimatePresence>
          {!isOpen && (
            <motion.button
              id="btn-floating-gemini-chat"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              whileHover={{ scale: 1.08, y: -2 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsOpen(true)}
              className="relative group flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-teal-400 via-emerald-400 to-cyan-400 text-slate-950 font-extrabold shadow-2xl shadow-teal-500/40 border border-white/30"
              title="Chat with Glowbot"
            >
              <div className="relative">
                <Bot className="w-5 h-5 fill-slate-950" />
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                </span>
              </div>
              <span className="text-xs sm:text-sm font-black tracking-tight">Glowbot</span>
              <Sparkles className="w-4 h-4 text-slate-950/70 group-hover:rotate-12 transition-transform" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Interactive Gemini Chat Modal / Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-32px)] sm:w-[420px] max-h-[580px] h-[520px] bg-slate-950/95 border border-slate-700/80 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl flex flex-col overflow-hidden ring-1 ring-teal-500/30"
            data-lenis-prevent
          >
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-900 to-teal-950/40 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-400 to-emerald-400 text-slate-950 flex items-center justify-center shadow-md shadow-teal-500/20">
                  <Sparkles className="w-5 h-5 fill-slate-950" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm text-white">Glowbot</h3>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-md bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      AI Buddy
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Your friendly AI skincare buddy</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenFullChat();
                  }}
                  className="p-1.5 text-slate-400 hover:text-teal-300 hover:bg-slate-800 rounded-lg transition-colors"
                  title="Expand to Full Page Chatbot"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                  title="Close Mini Chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs" data-lenis-prevent>
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'bot' && (
                    <div className="w-7 h-7 rounded-lg bg-teal-500/20 border border-teal-500/30 text-teal-300 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] p-3 rounded-2xl leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-teal-500 text-slate-950 font-medium rounded-tr-none'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none whitespace-pre-wrap'
                    }`}
                  >
                    {m.text}
                    <div className={`text-[9px] mt-1 text-right ${m.sender === 'user' ? 'text-slate-800' : 'text-slate-500'}`}>
                      {m.time}
                    </div>
                  </div>
                </div>
              ))}

              <AnimatePresence>
                {loading && (
                  <TypingIndicator size="sm" />
                )}
              </AnimatePresence>
            </div>

            {/* Quick Prompt Pills */}
            <div className="px-3 py-1.5 bg-slate-900/80 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {quickPills.map((pill, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(pill)}
                  disabled={loading}
                  className="whitespace-nowrap text-[10px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-teal-300 border border-slate-700 transition-all font-medium shrink-0"
                >
                  {pill}
                </button>
              ))}
            </div>

            {/* Input Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                placeholder="Ask Glowbot anything or type 'predict my skin type'..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                disabled={!inputMsg.trim() || loading}
                className="p-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:hover:bg-teal-500 text-slate-950 transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
