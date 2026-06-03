import React, { useState, useEffect, useRef } from 'react';
import { useStudy } from '../context/StudyContext';
import { ChatMessage } from '../types';
import { 
  Send, MessageCircle, AlertCircle, BookOpen, Volume2, 
  VolumeX, Mic, MicOff, BookMarked, HelpCircle, ArrowRight,
  HelpCircle as DoubtIcon, Sparkles, Loader2, Sparkle
} from 'lucide-react';

interface DoubtState {
  basic: string;
  detailed: string;
  example: string;
}

export const AIChat: React.FC = () => {
  const { documents, activeDocumentId, addXP, addBookmark, showToast } = useStudy();
  
  // Interactive mode
  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'doubt'>('chat');

  // Chat States
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isAiAnswering, setIsAiAnswering] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  
  // Doubt Solver States
  const [doubtInput, setDoubtInput] = useState('');
  const [isSolvingDoubt, setIsSolvingDoubt] = useState(false);
  const [doubtResult, setDoubtResult] = useState<DoubtState | null>(null);

  // TTS State
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [audioElements, setAudioElements] = useState<Record<string, HTMLAudioElement>>({});
  
  // Voice State
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);

  const activeDocName = documents.find(d => d.id === activeDocumentId)?.name || 'All Unit Contexts';

  // Setup sample suggestions on load
  useEffect(() => {
    if (activeDocumentId) {
      setSuggestedQuestions([
        "Summarize the key core objective of this study unit?",
        "What are the most important equations/theories defined?",
        "Explain the hardest paragraph or logical concepts simple?"
      ]);
    } else {
      setSuggestedQuestions([
        "Explain photosynthesis using a real-world restaurant analogy.",
        "What is the difference between Mitosis and Meiosis?",
        "How do I set up a balanced daily study routine?"
      ]);
    }
  }, [activeDocumentId]);

  // Handle native web voice recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (activeSubTab === 'chat') {
          setInputText(prev => prev + (prev ? ' ' : '') + transcript);
        } else {
          setDoubtInput(prev => prev + (prev ? ' ' : '') + transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }
  }, [activeSubTab]);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      showToast('Speech Recognition is not fully supported in your browser.', 'info');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const speakAnswer = async (message: ChatMessage) => {
    // If already playing this message, pause it
    if (playingMessageId === message.id) {
      const audio = audioElements[message.id];
      if (audio) {
        audio.pause();
        setPlayingMessageId(null);
      }
      return;
    }

    // Stop any other active speaker
    if (playingMessageId && audioElements[playingMessageId]) {
      audioElements[playingMessageId].pause();
    }

    // If audio is already fetched, play it
    if (audioElements[message.id]) {
      try {
        await audioElements[message.id].play();
        setPlayingMessageId(message.id);
      } catch (e) {
        console.error(e);
      }
      return;
    }

    showToast('Synthesizing speech via Gemini TTS...', 'info');
    try {
      const response = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message.text }),
      });

      if (response.ok) {
        const { audioData } = await response.json();
        const audioSrc = `data:audio/wav;base64,${audioData}`;
        const newAudio = new Audio(audioSrc);
        
        newAudio.onended = () => {
          setPlayingMessageId(null);
        };

        setAudioElements(prev => ({ ...prev, [message.id]: newAudio }));
        setPlayingMessageId(message.id);
        await newAudio.play();
      } else {
        showToast('Speech endpoint is temporarily sleeping or key unavailable.', 'error');
      }
    } catch (error) {
      console.error(error);
      showToast('Network error during speech generation.', 'error');
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const rawText = textToSend || inputText;
    if (!rawText.trim() || isAiAnswering) return;

    if (!textToSend) setInputText('');

    const userMessage: ChatMessage = {
      id: 'msg_u_' + Math.random().toString(36).substr(2, 9),
      role: 'user',
      text: rawText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsAiAnswering(true);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.text,
          history: chatHistory,
          documentId: activeDocumentId,
        }),
      });

      if (res.ok) {
        const body = await res.json();
        
        const botMessage: ChatMessage = {
          id: 'msg_b_' + Math.random().toString(36).substr(2, 9),
          role: 'assistant',
          text: body.text || 'I analyzed your notes, but got a blank synthesis. Please try to rephrase.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          citations: body.citations || [],
        };

        setMessages(prev => [...prev, botMessage]);
        addXP(10); // Reward active chatting
      } else {
        const err = await res.json();
        const errorMessage: ChatMessage = {
          id: 'msg_err_' + Math.random().toString(36).substr(2, 9),
          role: 'assistant',
          text: `⚠️ StudyMate AI could not solve this: **${err.error || 'Unknown server error'}**. Please make sure you have fully configured your GEMINI_API_KEY inside the Settings/Secrets tab!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (e: any) {
      const netError: ChatMessage = {
        id: 'msg_err_' + Math.random().toString(36).substr(2, 9),
        role: 'assistant',
        text: `Network failure connecting to the server. Ensure your connection is online.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, netError]);
    } finally {
      setIsAiAnswering(false);
    }
  };

  const handleResolveDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtInput.trim() || isSolvingDoubt) return;

    setIsSolvingDoubt(true);
    setDoubtResult(null);

    try {
      const res = await fetch('/api/gemini/doubt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: doubtInput.trim() }),
      });

      if (res.ok) {
        const body = await res.json();
        setDoubtResult({
          basic: body.basic || 'No simplified description saved.',
          detailed: body.detailed || 'No detailed structured logs saved.',
          example: body.example || 'No application analogy stored.'
        });
        addXP(20); // Reward doubt resolution
        showToast('Doubt resolved in step-by-step layouts!', 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to analyze complex concepts.', 'error');
      }
    } catch (error) {
      console.error(error);
      showToast('Network error while resolving doubt.', 'error');
    } finally {
      setIsSolvingDoubt(false);
    }
  };

  const handleBookmarkDoubt = () => {
    if (!doubtResult) return;
    addBookmark({
      title: `Concept doubts: ${doubtInput.slice(0, 30)}...`,
      content: `[Question]: ${doubtInput}\n\n[Simplified]: ${doubtResult.basic}\n\n[Detailed]: ${doubtResult.detailed}\n\n[Example]: ${doubtResult.example}`,
      type: 'doubt'
    });
  };

  const handleBookmarkAnswer = (msg: ChatMessage) => {
    addBookmark({
      title: `Q&A Archive on: "${msg.text.slice(0, 35)}..."`,
      content: msg.text,
      type: 'qna'
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 min-h-[calc(100vh-170px)] animate-fade-in" id="chat-notes-tab">
      
      {/* Messages Feed or Doubt Resolver Area */}
      <div className="lg:col-span-3 flex flex-col h-full bg-white dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        
        {/* Toggle Headings */}
        <div className="px-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-wrap items-center justify-between gap-4 py-2.5">
          <div className="flex gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActiveSubTab('chat')}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition ${
                activeSubTab === 'chat'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900'
              }`}
            >
              Conversational AI Tutor
            </button>
            <button
              onClick={() => setActiveSubTab('doubt')}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition ${
                activeSubTab === 'doubt'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900'
              }`}
            >
              🎓 Doubt Solver (Analogies + Examples)
            </button>
          </div>
          <p className="text-[10px] text-slate-400 font-mono hidden md:block">Active Context: <span className="text-blue-500 font-bold">{activeDocName}</span></p>
        </div>

        {/* Dynamic Mode Switcher */}
        {activeSubTab === 'chat' ? (
          /* CONVERSATIONAL CHAT MODE */
          <>
            {/* Messaging Container */}
            <div className="flex-1 p-6 overflow-y-auto space-y-6 max-h-[500px] min-h-[300px]">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4 max-w-md mx-auto my-12">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-500/10 text-blue-500 rounded-2xl animate-bounce">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-sm">Ask your StudyMate AI anything</h4>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      "Explain thermodynamic entropy simply." Or upload chapters files in the sidebar and trigger bound context reviews.
                    </p>
                  </div>
                  
                  {/* Suggestions */}
                  <div className="pt-4 w-full space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-mono font-bold text-left">Suggested queries</p>
                    <div className="grid grid-cols-1 gap-2">
                      {suggestedQuestions.map((q, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(q)}
                          className="p-2.5 rounded-xl text-left text-xs bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-350 hover:bg-blue-50 dark:hover:bg-slate-905 hover:border-blue-500/20 transition-all text-ellipsis overflow-hidden whitespace-nowrap"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {messages.map((msg) => {
                    const isBot = msg.role === 'assistant';
                    return (
                      <div 
                        key={msg.id}
                        className={`flex ${isBot ? 'justify-start' : 'justify-end'} gap-3 animate-fade-in`}
                      >
                        {isBot && (
                          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-500 text-xs font-semibold flex-shrink-0">
                            SM
                          </span>
                        )}

                        <div className="max-w-[85%] space-y-1.5 min-w-0">
                          <div className={`p-4 rounded-3xl text-xs md:text-sm shadow-xs ${
                            isBot 
                              ? 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100' 
                              : 'bg-blue-600 text-white font-medium'
                          }`}>
                            <div className="space-y-2 whitespace-pre-line leading-relaxed">
                              {msg.text}
                            </div>

                            {/* Bot speech/save triggers */}
                            {isBot && !msg.id.includes('msg_err') && (
                              <div className="flex border-t dark:border-slate-800/80 mt-3 pt-3 flex-wrap items-center gap-4">
                                <button
                                  onClick={() => speakAnswer(msg)}
                                  className={`flex items-center gap-1.5 text-[10px] font-bold font-mono transition-colors ${
                                    playingMessageId === msg.id 
                                      ? 'text-amber-500' 
                                      : 'text-slate-400 hover:text-blue-500'
                                  }`}
                                >
                                  {playingMessageId === msg.id ? (
                                    <><VolumeX className="w-3.5 h-3.5 animate-pulse" /> Stop speech</>
                                  ) : (
                                    <><Volume2 className="w-3.5 h-3.5" /> Text to voice</>
                                  )}
                                </button>

                                <button
                                  onClick={() => handleBookmarkAnswer(msg)}
                                  className="flex items-center gap-1.5 text-[10px] font-bold font-mono text-slate-400 hover:text-indigo-500 transition-colors"
                                >
                                  <BookMarked className="w-3.5 h-3.5" /> Save notes
                                </button>
                              </div>
                            )}
                          </div>
                          <span className="block text-[9px] text-slate-400 font-mono text-right tracking-tight">{msg.timestamp}</span>
                        </div>
                      </div>
                    );
                  })}

                  {isAiAnswering && (
                    <div className="flex justify-start gap-3 animate-pulse">
                      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-500 text-xs font-semibold">
                        SM
                      </span>
                      <div className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-900 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce delay-100" />
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce delay-200" />
                        <span className="text-xs text-slate-400 font-medium">Researching notes...</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Input area */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                className="flex items-center gap-2.5 bg-white dark:bg-slate-950 border rounded-2xl border-slate-200 dark:border-slate-800 px-3.5 py-1.5 focus-within:ring-1 focus-within:ring-blue-500 shadow-xs"
              >
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`p-2 rounded-xl border transition-all ${
                    isRecording 
                      ? 'bg-rose-500 border-rose-600 text-white animate-pulse' 
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:text-blue-500'
                  }`}
                  title="Voice dictation"
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <input
                  type="text"
                  placeholder={isRecording ? 'Listening to voice...' : `Ask Tutor AI on ${activeDocName}...`}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 text-xs md:text-sm bg-transparent outline-none border-none py-1.5 text-slate-800 dark:text-slate-100 focus:ring-0 placeholder:text-slate-400"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim() || isAiAnswering}
                  className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          /* DOUBT SOLVER MODE (DENSE BENTO GRIDS OF ANALOGIES+EXAMPLES) */
          <div className="p-6 flex flex-col h-full space-y-6">
            
            {/* Query Form */}
            <form onSubmit={handleResolveDoubt} className="space-y-3">
              <p className="text-xs text-slate-400 leading-normal font-sans">
                Type any complex textbook formula, concept, or term you are stuck on. Our system divides the logic into intuitive analogies & live examples.
              </p>
              
              <div className="flex gap-2 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 items-center">
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`p-1.5 rounded-lg border transition ${
                    isRecording ? 'bg-rose-500 text-white border-rose-600 animate-pulse' : 'hover:text-blue-500 bg-white dark:bg-slate-950'
                  }`}
                  title="Voice input"
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>

                <input
                  type="text"
                  placeholder={isRecording ? 'Listening to doubt...' : "e.g., Explain Quantum Superposition with an analogy..."}
                  value={doubtInput}
                  onChange={(e) => setDoubtInput(e.target.value)}
                  className="flex-1 text-xs md:text-sm py-1.5 bg-transparent border-none outline-none focus:ring-0"
                />

                <button
                  type="submit"
                  disabled={isSolvingDoubt || !doubtInput.trim()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSolvingDoubt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Unpack doubt
                </button>
              </div>
            </form>

            {/* Empty block or results bento grids */}
            {!doubtResult ? (
              <div className="py-16 text-center border border-dashed rounded-2xl flex flex-col items-center justify-center space-y-3">
                {isSolvingDoubt ? (
                  <>
                    <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
                    <p className="text-xs text-slate-400 font-medium">Assembling analogies, structured blueprints and applications...</p>
                  </>
                ) : (
                  <>
                    <DoubtIcon className="w-12 h-12 text-slate-300 dark:text-slate-800 animate-pulse" />
                    <p className="text-xs italic text-slate-400">Input your doubt above to visualize structured bento breakdowns</p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4 animate-fade-in max-h-[460px] overflow-y-auto pr-1">
                
                {/* Save doubt trigger */}
                <div className="flex justify-end">
                  <button
                    onClick={handleBookmarkDoubt}
                    className="px-3.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 border border-indigo-100/30 text-[10px] font-bold uppercase rounded-lg flex items-center gap-1.5"
                  >
                    <BookMarked className="w-3.5 h-3.5" /> Bookmark Resolved Doubt
                  </button>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Basic analogizing block */}
                  <div className="p-4 rounded-2xl border border-blue-500/10 bg-blue-50/5 dark:bg-slate-900 space-y-2.5 md:col-span-1">
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                      <Sparkle className="w-3.5 h-3.5 animate-pulse" /> Simple Analogy
                    </h4>
                    <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed leading-relaxed font-sans font-medium whitespace-pre-line">
                      {doubtResult.basic}
                    </p>
                  </div>

                  {/* Scientific theory detailed breakdown block */}
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-910 space-y-2.5 md:col-span-2">
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      👨‍🔬 Academic Blueprint
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans whitespace-pre-line">
                      {doubtResult.detailed}
                    </p>
                  </div>

                  {/* Real-world experimental case study */}
                  <div className="p-4 rounded-2xl border border-emerald-500/10 bg-emerald-50/5 dark:bg-slate-900 space-y-2.5 md:col-span-3">
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      💡 Real-Life application case
                    </h4>
                    <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed font-sans whitespace-pre-line">
                      {doubtResult.example}
                    </p>
                  </div>

                </div>

              </div>
            )}

          </div>
        )}

      </div>

      {/* Citations Dashboard Panel on Right side */}
      <div className="space-y-6">
        
        {/* Citations Unit */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
          <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
            <h3 className="font-display font-semibold text-sm">Notes Citations</h3>
            <span className="p-1.5 bg-blue-100 text-blue-600 dark:bg-blue-955 dark:text-blue-400 rounded-md text-[9px] font-bold font-mono">LIVE MATCH</span>
          </div>

          {activeSubTab === 'doubt' || messages.length === 0 || !messages[messages.length - 1]?.citations || messages[messages.length - 1]?.citations?.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-sans space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-xs italic">Citations appear here during material synthesis</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
              {messages[messages.length - 1]?.citations?.map((cite, idx) => (
                <div 
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-900 space-y-2 text-[11px]"
                >
                  <p className="font-semibold text-blue-600 dark:text-blue-400 text-[10px] font-mono uppercase tracking-wider">
                    [REF: {cite.source}]
                  </p>
                  <blockquote className="italic border-l-2 border-slate-200 dark:border-slate-800 pl-2.5 text-slate-500 dark:text-slate-400 leading-relaxed">
                    "{cite.text}"
                  </blockquote>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Studying guidelines advice */}
        <div className="p-6 rounded-3xl border border-blue-500/10 dark:border-blue-900/30 bg-blue-50/10 dark:bg-blue-955/5 p-6 space-y-3">
          <h4 className="text-xs font-bold font-display text-blue-600 dark:text-blue-400">Tutor Active Advice</h4>
          <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
            Active Analogies translate <strong className="text-blue-500">dense theoretical nomenclature</strong> into strong neural memories. Use the Doubt Solver for atomic structures, physics properties, or computer science schemas!
          </p>
        </div>

      </div>

    </div>
  );
};
