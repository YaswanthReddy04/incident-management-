import { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Loader2, Sparkles, Terminal, Shield, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import { ChatMessage, Incident } from '../types';
import { collection, addDoc, query, orderBy, onSnapshot, limit, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import ReactMarkdown from 'react-markdown';

interface ChatOpsProps {
  incidents: Incident[];
}

export default function ChatOps({ incidents }: ChatOpsProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const q = query(
      collection(db, 'chat_messages'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      })) as unknown as ChatMessage[];
      setMessages(msgs);
      scrollToBottom();
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !auth.currentUser) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    try {
      // 1. Save user message to Firestore
      await addDoc(collection(db, 'chat_messages'), {
        text: userMessage,
        sender: 'user',
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'User',
        createdAt: serverTimestamp(),
      });

      // 2. Get AI response from the server proxy.
      const response = await fetch('/api/chatOps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          incidents: incidents.map((i) => ({
            severity: i.severity,
            title: i.title,
            status: i.status,
            service: i.service,
          })),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'AI proxy request failed.');
      }

      const payload = await response.json();
      const aiText = payload.text || "I'm sorry, I couldn't process that request.";

      // 3. Save AI response to Firestore
      await addDoc(collection(db, 'chat_messages'), {
        text: aiText,
        sender: 'ai',
        userId: 'ai-bot',
        userName: 'Incidental AI',
        createdAt: serverTimestamp(),
      });

    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      // Add error message to chat
      await addDoc(collection(db, 'chat_messages'), {
        text: `Sorry, I encountered an error while processing your request: ${errorMessage}`,
        sender: 'ai',
        userId: 'ai-bot',
        userName: 'Incidental AI',
        createdAt: serverTimestamp(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">ChatOps Assistant</h2>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Powered • Online</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all">
            <Terminal className="w-5 h-5" />
          </button>
          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all">
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-4">
            <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
              <Sparkles className="w-10 h-10 text-blue-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Welcome to ChatOps</h3>
              <p className="text-slate-500 text-sm mt-1">
                I can help you analyze incidents, check system health, and suggest remediation steps.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 w-full">
              <button 
                onClick={() => setInput("What's the status of the current critical incidents?")}
                className="text-xs font-bold text-slate-600 bg-white border border-slate-200 py-2 px-4 rounded-xl hover:border-blue-300 hover:text-blue-600 transition-all text-left"
              >
                "What's the status of critical incidents?"
              </button>
              <button 
                onClick={() => setInput("Suggest remediation for database connection issues.")}
                className="text-xs font-bold text-slate-600 bg-white border border-slate-200 py-2 px-4 rounded-xl hover:border-blue-300 hover:text-blue-600 transition-all text-left"
              >
                "Suggest remediation for DB issues"
              </button>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={cn(
              "flex gap-4 max-w-[85%]",
              msg.sender === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
              msg.sender === 'user' ? "bg-slate-900 text-white" : "bg-blue-600 text-white"
            )}>
              {msg.sender === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            <div className={cn(
              "space-y-1",
              msg.sender === 'user' ? "text-right" : "text-left"
            )}>
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{msg.userName}</span>
                <span className="text-[10px] font-medium text-slate-300 uppercase tracking-wider">
                  {msg.createdAt ? msg.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </span>
              </div>
              <div className={cn(
                "p-4 rounded-2xl shadow-sm border text-sm leading-relaxed",
                msg.sender === 'user' 
                  ? "bg-white border-slate-200 text-slate-800 rounded-tr-none" 
                  : "bg-blue-600 border-blue-500 text-white rounded-tl-none"
              )}>
                <div className="markdown-body prose prose-sm max-w-none prose-invert">
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-4 mr-auto animate-pulse">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-400">
              <Bot className="w-5 h-5" />
            </div>
            <div className="space-y-2 pt-2">
              <div className="h-2 w-24 bg-slate-200 rounded-full" />
              <div className="h-10 w-48 bg-slate-100 rounded-2xl" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 border-t border-slate-100 bg-white">
        <form onSubmit={handleSend} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Incidental AI anything..."
            className="w-full pl-6 pr-16 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-700"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-200"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </form>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center mt-3">
          Press Enter to send • AI may generate inaccurate info
        </p>
      </div>
    </div>
  );
}
