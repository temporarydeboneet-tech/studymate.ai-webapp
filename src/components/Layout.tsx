import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { 
  BookOpen, UploadCloud, MessageSquare, Sparkles, 
  BrainCircuit, Layers, CalendarRange, UserCircle, 
  Menu, X, Moon, Sun, Flame, Award, Trash2
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab: propActiveTab, setActiveTab: propSetActiveTab }) => {
  const { 
    darkMode, setDarkMode, profile, documents, 
    activeDocumentId, setActiveDocumentId, infoMessage,
    currentTab: contextCurrentTab, setCurrentTab: contextSetCurrentTab
  } = useStudy();
  
  const activeTab = propActiveTab !== undefined ? propActiveTab : contextCurrentTab;
  const setActiveTab = propSetActiveTab !== undefined ? propSetActiveTab : contextSetCurrentTab;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: BookOpen },
    { id: 'upload', name: 'Upload Study Pack', icon: UploadCloud },
    { id: 'chat', name: 'AI Tutor Chat', icon: MessageSquare },
    { id: 'summaries', name: 'Key Summaries', icon: Sparkles },
    { id: 'quiz', name: 'Quiz Center', icon: BrainCircuit },
    { id: 'flashcards', name: 'Flashcards', icon: Layers },
    { id: 'planner', name: 'Study Planner', icon: CalendarRange },
    { id: 'profile', name: 'My Profile & Saved', icon: UserCircle },
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const activeDocName = documents.find(d => d.id === activeDocumentId)?.name || 'Default (All Context)';

  return (
    <div className={`min-h-screen font-sans transition-colors duration-200 ${darkMode ? 'bg-slate-900 text-slate-100 dark-theme-override' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* Dynamic Floating Toast System */}
      {infoMessage && (
        <div 
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-bounce ${
            infoMessage.type === 'success' 
              ? 'bg-emerald-500 border-emerald-600 text-white' 
              : infoMessage.type === 'error' 
                ? 'bg-rose-500 border-rose-600 text-white' 
                : 'bg-indigo-600 border-indigo-700 text-white'
          }`}
          id="toast-notification"
        >
          <div className="text-sm font-medium">{infoMessage.text}</div>
        </div>
      )}

      {/* Primary Desktop Sidebar Layout */}
      <aside 
        className={`fixed inset-y-0 left-0 z-30 w-64 border-r transition-transform duration-250 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${darkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}
        id="desktop-sidebar"
      >
        <div className="flex flex-col h-full">
          {/* Main Logo Card */}
          <div className="p-6 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 bg-[#2563EB] rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 dark:shadow-none">
              <BrainCircuit className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-[#1E293B] dark:text-slate-100">
              StudyMate<span className="text-[#2563EB] dark:text-blue-400">AI</span>
            </span>
          </div>

          {/* Nav Items Directory */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-lg transition-all ${
                    isActive 
                      ? 'bg-[#2563EB]/10 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-400 font-bold' 
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-850 dark:hover:text-slate-100'
                  }`}
                  id={`nav-${item.id}`}
                >
                  <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-[#2563EB] dark:text-blue-400' : 'text-slate-405'}`} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>

          {/* Document Helper Context Select Dropdown */}
          <div className={`p-4 mx-4 mb-4 rounded-2xl border ${darkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <label className="block text-[10px] font-bold font-mono tracking-wider uppercase text-slate-400 mb-2">
              Focus Study Unit
            </label>
            {documents.length === 0 ? (
              <div className="text-xs text-slate-400 italic">No notes uploaded yet.</div>
            ) : (
              <div className="space-y-2">
                <select
                  value={activeDocumentId || ''}
                  onChange={(e) => setActiveDocumentId(e.target.value || null)}
                  className={`w-full text-xs font-semibold py-2 px-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                    darkMode ? 'bg-slate-950 border-slate-750 text-slate-200' : 'bg-white border-slate-250 text-slate-850'
                  }`}
                >
                  <option value="">📚 All Uploads Context</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.type === 'pdf' ? '📄' : '📝'} {doc.name.slice(0, 20)}{doc.name.length > 20 ? '...' : ''}
                    </option>
                  ))}
                </select>
                {activeDocumentId && (
                  <button 
                    onClick={() => setActiveDocumentId(null)}
                    className="w-full text-center text-[10px] text-blue-500 hover:underline font-mono"
                  >
                    Clear Focus Selection
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Study Profile Summary Base */}
          <div className="p-6 mt-auto border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-blue-500/10 dark:bg-purple-950/20 text-blue-600 dark:text-blue-400 text-xs font-bold border border-slate-200 dark:border-slate-800 flex-shrink-0 uppercase">
                  {profile.name.slice(0, 2)}
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow-sm">
                    {profile.streak}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{profile.name}</p>
                  <p className="text-xs text-slate-400">Level {profile.currentLevel} • {profile.totalXP} XP</p>
                </div>
              </div>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2 rounded-lg transition-all border flex-shrink-0 ${
                  darkMode ? 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-650 hover:bg-slate-100'
                }`}
                title="Toggle Theme"
                id="theme-toggler"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backing Filter */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-20 bg-slate-950/30 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area Container */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        
        {/* Simple Header Bar */}
        <header className={`sticky top-0 z-10 h-16 border-b flex items-center justify-between px-8 shrink-0 ${
          darkMode ? 'bg-slate-950/80 backdrop-blur-md border-slate-800' : 'bg-white/80 backdrop-blur-md border-slate-200'
        }`}>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 -ml-2 rounded-xl lg:hidden hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div className="flex items-center gap-3">
              <h2 className="font-display font-bold text-lg leading-none first-letter:uppercase text-slate-950 dark:text-white">
                {activeTab === 'chat' ? 'AI Personal Tutor' : activeTab === 'upload' ? 'Upload Notes' : activeTab}
              </h2>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block"></span>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                Focus Unit: <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">{activeDocName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded-full text-xs font-bold border border-amber-100 dark:border-amber-900/30">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {profile.streak} DAY STREAK
            </div>
            
            <button className="relative text-slate-400 hover:text-slate-600">
              <svg className="w-6 h-6 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-950"></span>
            </button>
          </div>
        </header>

        {/* Dynamic Study Content View port */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
};
