import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  MessageSquare,
  X,
  Send,
  CheckCircle2,
  Check,
  Sparkles,
  Bot,
  HelpCircle,
  MessageSquarePlus,
  Loader2
} from 'lucide-react';
import { solveAcademicQuery } from '../../utils/mathSolverAgent';
import defaultLogo from '../../assets/logo.jpg';

interface ChatMessage {
  id: string;
  sender: 'counselor' | 'student';
  text: string;
  time: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-welcome-1',
    sender: 'counselor',
    text: 'Namaste! 🙏 Main L.C.C. Smart Bot hoon.\nAap mujhse Courses, Fees, Admission, Study Doubts pooch sakte hain, ya upar "Send Query" tab se seedha Counseling Desk ko message bhej sakte hain!',
    time: 'Just now'
  }
];

export const LiveSupportChatModal: React.FC = () => {
  const {
    isLiveSupportChatOpen,
    setIsLiveSupportChatOpen,
    activeView,
    isAdminAuthenticated,
    currentStudent,
    courses,
    websiteSettings,
    navigateTo,
    submitAdmissionInquiry,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<'chat' | 'query'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [isResolved, setIsResolved] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Direct Query state inside Smart Bot
  const [qName, setQName] = useState('');
  const [qPhone, setQPhone] = useState('');
  const [qCourse, setQCourse] = useState('Class 9–10 (Board Target)');
  const [qMessage, setQMessage] = useState('');
  const [isQuerySubmitting, setIsQuerySubmitting] = useState(false);
  const [querySuccess, setQuerySuccess] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentStudent) {
      setQName(prev => prev || currentStudent.name || '');
      setQPhone(prev => prev || currentStudent.phone || '');
    }
  }, [currentStudent]);

  useEffect(() => {
    if (isLiveSupportChatOpen && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLiveSupportChatOpen, activeTab]);

  // Floating website Smart Bot launcher when modal is closed
  if (!isLiveSupportChatOpen) {
    if (activeView === 'admin-panel') return null;

    return (
      <button
        type="button"
        id="btn-floating-smart-bot"
        onClick={() => {
          setActiveTab('chat');
          setIsLiveSupportChatOpen(true);
        }}
        aria-label="Open L.C.C. Smart Bot and Quick Query"
        className={`fixed ${isAdminAuthenticated ? 'bottom-36 sm:bottom-20' : 'bottom-20 xl:bottom-6'} right-4 sm:right-6 z-40 group flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-gradient-to-r from-[#0066FF] to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xl shadow-blue-600/30 border border-white/25 transition-all hover:scale-105 active:scale-95 cursor-pointer`}
      >
        <div className="relative w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
          <Bot className="w-4.5 h-4.5 text-white" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0066FF] animate-pulse" />
        </div>
        <div className="text-left leading-none">
          <div className="text-xs font-black tracking-tight flex items-center gap-1">
            <span>Smart Bot</span>
            <Sparkles className="w-3 h-3 text-amber-300" />
          </div>
          <span className="text-[9px] text-blue-100 font-bold block mt-0.5">
            Ask AI • Send Query
          </span>
        </div>
      </button>
    );
  }

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isResolved) return;

    const studentMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'student',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, studentMsg]);
    setInputText('');
    setIsTyping(true);

    setTimeout(() => {
      const agentRes = solveAcademicQuery(text, { courses, websiteSettings });
      const counselorMsg: ChatMessage = {
        id: `msg-reply-${Date.now()}`,
        sender: 'counselor',
        text: agentRes.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, counselorMsg]);
      setIsTyping(false);
    }, 350);
  };

  const handleSubmitQuickQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qName.trim() || !qPhone.trim() || !qMessage.trim()) {
      showToast('Please enter your name, mobile number, and query.', 'warning');
      return;
    }

    setIsQuerySubmitting(true);
    const ok = await submitAdmissionInquiry({
      studentName: qName.trim(),
      parentName: 'Smart Bot Quick Query',
      phone: qPhone.trim(),
      email: currentStudent?.email || 'query@lcc.edu',
      currentClass: qCourse,
      targetCourse: qCourse,
      message: qMessage.trim()
    });
    setIsQuerySubmitting(false);

    if (ok) {
      setQuerySuccess(true);
      setMessages(prev => [
        ...prev,
        {
          id: `msg-query-saved-${Date.now()}`,
          sender: 'counselor',
          text: `✅ Query Saved!\nName: ${qName.trim()}\nPhone: ${qPhone.trim()}\nCourse: ${qCourse}\nQuestion: "${qMessage.trim()}"\n\nL.C.C. Counseling Desk will contact you shortly!`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setQMessage('');
    }
  };

  const handleResolve = () => {
    if (isResolved) return;
    setIsResolved(true);

    const resolutionMsg: ChatMessage = {
      id: `msg-res-${Date.now()}`,
      sender: 'counselor',
      text: '✓ Chat marked as Resolved. L.C.C. Smart Bot se judne ke liye dhanyawad! Wish you all the best in your studies.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, resolutionMsg]);

    setTimeout(() => {
      setIsLiveSupportChatOpen(false);
      setIsResolved(false);
      setMessages(INITIAL_MESSAGES);
      setInputText('');
      setActiveTab('chat');
      setQuerySuccess(false);
    }, 1200);
  };

  const handleJumpToComments = () => {
    setIsLiveSupportChatOpen(false);
    navigateTo('reviews', 'reviews-section');
  };

  const handleClose = () => {
    setIsLiveSupportChatOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-end justify-center sm:justify-end bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 p-0 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isResolved) handleClose();
      }}
    >
      <div
        id="smart-bot-dialog"
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col h-[86vh] sm:h-[620px] border border-slate-200 overflow-hidden animate-in slide-in-from-bottom-4"
        style={{ color: '#1e293b' }}
      >
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={websiteSettings?.logoUrl || defaultLogo}
                alt={websiteSettings?.instituteName || 'L.C.C.'}
                className="w-9 h-9 rounded-xl object-contain bg-white border border-slate-200 p-0.5 shadow-xs"
                onError={(e: any) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = defaultLogo;
                }}
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-tight truncate flex items-center gap-1">
                <span>L.C.C. Smart Bot</span>
                <Sparkles className="w-3.5 h-3.5 text-[#0066FF] shrink-0" />
              </h3>
              <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                24×7 AI Assistant &amp; Query Desk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              id="btn-resolve-chat"
              onClick={handleResolve}
              disabled={isResolved}
              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                isResolved
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isResolved ? <Check className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{isResolved ? 'Resolved' : 'Resolve'}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Smart Bot"
              className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Switcher Bar: AI Bot Chat | Send Query | Comment */}
        <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            id="tab-smartbot-chat"
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-[#0066FF] text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Smart Chat</span>
          </button>

          <button
            type="button"
            id="tab-smartbot-query"
            onClick={() => {
              setQuerySuccess(false);
              setActiveTab('query');
            }}
            className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'query'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Send Query</span>
          </button>

          <button
            type="button"
            id="btn-smartbot-comment"
            onClick={handleJumpToComments}
            className="py-1.5 px-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-all cursor-pointer shrink-0"
            title="Go to Public Comments & Reviews"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Comment</span>
          </button>
        </div>

        {activeTab === 'chat' ? (
          <>
            {/* Messages Body */}
            <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-3 bg-slate-50/50">
              {messages.map((m) => {
                const isStudent = m.sender === 'student';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs whitespace-pre-line ${
                        isStudent
                          ? 'bg-[#0066FF] text-white rounded-br-xs font-medium'
                          : 'bg-white text-slate-800 rounded-bl-xs border border-slate-200 font-normal'
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[9px] text-slate-400 mt-1 px-1">
                      {m.time}
                    </span>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-center gap-1 text-[11px] text-slate-400 px-2 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
                  <span className="ml-1 text-[10px]">Smart Bot thinking...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            {!isResolved && messages.length <= 4 && (
              <div className="px-3 py-1.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
                <button
                  type="button"
                  onClick={() => {
                    setQuerySuccess(false);
                    setActiveTab('query');
                  }}
                  className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 hover:bg-emerald-100 text-emerald-700 whitespace-nowrap shrink-0 cursor-pointer border border-emerald-200"
                >
                  📩 Send a Query
                </button>
                <button
                  type="button"
                  onClick={handleJumpToComments}
                  className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-50 hover:bg-amber-100 text-amber-800 whitespace-nowrap shrink-0 cursor-pointer border border-amber-200"
                >
                  💬 Post a Comment
                </button>
                {[
                  '📚 Courses & Fee Structure',
                  `👨‍🏫 Director ${websiteSettings?.directorName || 'Aman Singh Gautam'}`,
                  '🎯 Admission 2026 Process',
                  '💻 Computer DCA',
                  '🗣️ Spoken English',
                  '🧮 2x + 5 = 25'
                ].map((chip, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendMessage(chip)}
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 whitespace-nowrap shrink-0 cursor-pointer transition-colors border border-slate-200"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            <div className="p-3 bg-white border-t border-slate-200 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  id="live-chat-input"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isResolved}
                  placeholder={isResolved ? 'Query resolved' : 'Ask fees, courses, math, English or grammar...'}
                  className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all disabled:opacity-50"
                />
                <button
                  type="submit"
                  id="btn-send-chat"
                  disabled={!inputText.trim() || isResolved}
                  className="w-10 h-10 rounded-2xl bg-[#0066FF] hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer shadow-sm active:scale-95 transition-all"
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          /* Direct Query / Counseling Form Tab inside Smart Bot */
          <div className="flex-1 p-4 overflow-y-auto bg-slate-50/60">
            {querySuccess ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 p-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">Query Sent to Counseling Desk!</h4>
                  <p className="text-xs text-slate-600 mt-1 max-w-xs leading-relaxed">
                    Thank you, <strong>{qName}</strong>. Our L.C.C. desk will call you on <strong>{qPhone}</strong> shortly.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuerySuccess(false)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Send Another Query
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Back to AI Chat
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuickQuery} className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                    <span>Ask Counseling Query / Callback</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Submit your question directly to L.C.C. Admin &amp; Teachers Desk.
                  </p>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Your Name *</label>
                  <input
                    id="smartbot-query-name"
                    type="text"
                    required
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    placeholder="e.g. Aarav Kumar"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0066FF]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Mobile / WhatsApp No. *</label>
                  <input
                    id="smartbot-query-phone"
                    type="tel"
                    required
                    value={qPhone}
                    onChange={(e) => setQPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0066FF]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Course / Class</label>
                  <select
                    id="smartbot-query-course"
                    value={qCourse}
                    onChange={(e) => setQCourse(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0066FF]"
                  >
                    <option>Class 1–5 (Primary)</option>
                    <option>Class 6–8 (Middle)</option>
                    <option>Class 9–10 (Board Target)</option>
                    <option>Class 11–12 (Science/PCM)</option>
                    <option>Computer (DCA/ADCA)</option>
                    <option>Spoken English</option>
                    <option>General Query / Fee Info</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Your Query / Message *</label>
                  <textarea
                    id="smartbot-query-message"
                    required
                    rows={3}
                    value={qMessage}
                    onChange={(e) => setQMessage(e.target.value)}
                    placeholder="Apna sawal likhein (e.g., Class 10 batch timings, fee details, trial class...)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  id="btn-submit-smartbot-query"
                  disabled={isQuerySubmitting}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer transition-all"
                >
                  {isQuerySubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{isQuerySubmitting ? 'Sending Query...' : 'Submit Query Now'}</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveSupportChatModal;
