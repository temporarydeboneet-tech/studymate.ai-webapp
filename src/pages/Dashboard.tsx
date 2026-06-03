import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { 
  Flame, Award, BookOpen, BrainCircuit, Layers, 
  Calendar, CheckCircle, Search, ArrowRight, ShieldQuestion, Sparkles
} from 'lucide-react';

interface DashboardProps {
  setActiveTab?: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ setActiveTab: propSetActiveTab }) => {
  const { profile, documents, quizHistory, flashcards, activeStudyPlan, setCurrentTab } = useStudy();
  const setActiveTab = propSetActiveTab !== undefined ? propSetActiveTab : setCurrentTab;
  const [searchQuery, setSearchQuery] = useState('');

  // Calculate stats
  const totalDocs = documents.length;
  const quizzesAttempted = quizHistory.length;
  const streak = profile.streak;
  const cardsCount = flashcards.length;

  const masteredCardsCount = flashcards.filter(c => c.mastered).length;
  const averageScore = quizHistory.length > 0 
    ? Math.round(quizHistory.reduce((acc, curr) => acc + (curr.score || 0), 0) / quizHistory.length)
    : 0;

  // Filter content
  const filteredDocs = documents.filter(doc => 
    doc.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in" id="dashboard-tab">
      
      {/* 1. Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 p-8 text-white shadow-xl shadow-blue-500/10">
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-4 translate-y-4">
          <BookOpen className="w-96 h-96" />
        </div>
        <div className="relative max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-300" /> StudyMate AI Platform Active
          </span>
          <h2 className="font-display font-semibold text-3xl md:text-4xl tracking-tight">
            Howdy, {profile.name}! Let's ace our courses today.
          </h2>
          <p className="text-blue-100 text-sm md:text-base leading-relaxed">
            Upload notes, lecture PPT slides, or course outlines, and let custom generative models extract study outlines, create quizzes, and prepare active-recall review guides tailored specifically to your learning style.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => setActiveTab('upload')}
              className="px-5 py-2.5 rounded-xl bg-white text-blue-700 hover:bg-slate-100 font-semibold text-sm transition-all shadow-md"
            >
              Upload Material
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-semibold text-sm transition-all text-white backdrop-blur-md"
            >
              Chat With Tutor
            </button>
          </div>
        </div>
      </div>

      {/* 2. Global Bento Core Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-dashboard-grid">
        {/* Streak Stat */}
        <div className="p-6 rounded-2xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <span className="p-3.5 rounded-xl bg-amber-500/10 text-amber-500">
            <Flame className="w-6 h-6 fill-current" />
          </span>
          <div>
            <p className="text-2xl font-bold font-display">{streak} Days</p>
            <p className="text-xs text-slate-400 font-medium">Daily study streak</p>
          </div>
        </div>

        {/* Documents Stat */}
        <div className="p-6 rounded-2xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <span className="p-3.5 rounded-xl bg-blue-500/10 text-blue-500">
            <BookOpen className="w-6 h-6" />
          </span>
          <div>
            <p className="text-2xl font-bold font-display">{totalDocs} Items</p>
            <p className="text-xs text-slate-400 font-medium font-sans">Materials uploaded</p>
          </div>
        </div>

        {/* Quizzes Stat */}
        <div className="p-6 rounded-2xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <span className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-500">
            <BrainCircuit className="w-6 h-6" />
          </span>
          <div>
            <p className="text-2xl font-bold font-display">{quizzesAttempted} Units</p>
            <p className="text-xs text-slate-400 font-medium">Quizzes attempted</p>
          </div>
        </div>

        {/* Level Stats */}
        <div className="p-6 rounded-2xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <span className="p-3.5 rounded-xl bg-indigo-500/10 text-indigo-500">
            <Award className="w-6 h-6" />
          </span>
          <div>
            <p className="text-2xl font-bold font-display">Level {profile.currentLevel}</p>
            <p className="text-xs text-slate-400 font-medium">{profile.totalXP} lifetime XP</p>
          </div>
        </div>
      </div>

      {/* 3. Primary Dashboard Layout Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Section - Recent Materials & Active Plan */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Study Document Vault Search and List */}
          <div className="p-6 rounded-3xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-display font-semibold">Workspace Study Deck</h3>
                <p className="text-xs text-slate-400">Search and navigate through study units</p>
              </div>
              <div className="relative min-w-[200px]">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter materials..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-9 pr-4 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            {filteredDocs.length === 0 ? (
              <div className="py-10 text-center border border-dashed rounded-2xl border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-3">
                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-700 animate-pulse" />
                <p className="text-sm text-slate-400 font-medium">No learning units registered yet</p>
                <button
                  onClick={() => setActiveTab('upload')}
                  className="px-4 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-semibold transition"
                >
                  Load your first note +
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[280px] overflow-y-auto pr-1">
                {filteredDocs.slice(0, 4).map((doc) => (
                  <div 
                    key={doc.id}
                    className="p-4 rounded-xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/30 hover:border-blue-500/30 transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-500">
                        {doc.type === 'pdf' ? '📄' : '📝'}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate max-w-[140px] text-slate-800 dark:text-slate-200">
                          {doc.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">{doc.type} • {doc.size}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('chat')}
                      className="opacity-0 group-hover:opacity-100 p-2 rounded-lg bg-white dark:bg-slate-950 hover:bg-blue-600 dark:hover:bg-blue-600 hover:text-white border border-slate-200 dark:border-slate-800 shadow-xs transition-all"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active AI Study Plan Schedule Card */}
          <div className="p-6 rounded-3xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-display font-semibold">Active AI Revision Roadmap</h3>
                <p className="text-xs text-slate-400">Weekly scheduling progress outline</p>
              </div>
              <button
                onClick={() => setActiveTab('planner')}
                className="text-xs text-blue-500 hover:underline font-semibold"
              >
                Configure schedule
              </button>
            </div>

            {activeStudyPlan ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 border border-indigo-100/30">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-semibold">Exam Target: {activeStudyPlan.examDate}</span>
                  </div>
                  <span className="text-[10px] font-mono tracking-wider bg-indigo-200/50 dark:bg-indigo-950 px-2 py-0.5 rounded-md uppercase font-bold">
                    ACTIVE PLAN
                  </span>
                </div>
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {activeStudyPlan.schedule.slice(0, 3).map((shift, i) => (
                    <div 
                      key={i}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-900 flex flex-col sm:flex-row justify-between sm:items-center gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold font-mono tracking-wider text-blue-500 dark:text-blue-400 uppercase bg-blue-50 dark:bg-blue-950 px-1.5 py-0.5 rounded-sm">
                            {shift.day}
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{shift.subject}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Topic: {shift.topic}</p>
                      </div>
                      <span className="text-xs font-semibold text-slate-400 font-mono text-right">{shift.timeAllocated}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed rounded-2xl border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-3">
                <Calendar className="w-10 h-10 text-slate-300 dark:text-slate-700 animate-pulse" />
                <p className="text-sm text-slate-400 font-medium">No schedules configured</p>
                <button
                  onClick={() => setActiveTab('planner')}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold transition shadow-xs"
                >
                  Generate My Study Schedule
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Right Section - Progress Statistics, Streaks, Flashcards, Shortcuts */}
        <div className="space-y-8">
          
          {/* Study Shortcuts */}
          <div className="p-6 rounded-3xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-lg font-display font-semibold">Tutor AI Actions</h3>
            <div className="grid grid-cols-1 gap-2.5">
              
              <button
                onClick={() => setActiveTab('quiz')}
                className="p-3.5 rounded-xl text-left border border-slate-100 dark:border-slate-900 hover:border-blue-500 dark:hover:border-blue-500/30 hover:bg-blue-50/20 dark:hover:bg-slate-905 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-500/10 text-emerald-500 p-2.5 rounded-lg">
                    <BrainCircuit className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Start Active Review Quiz</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Let AI test your understanding</p>
                  </div>
                </div>
                <ChevronRightIcon className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </button>

              <button
                onClick={() => setActiveTab('chat')}
                className="p-3.5 rounded-xl text-left border border-slate-100 dark:border-slate-900 hover:border-blue-500 dark:hover:border-blue-500/30 hover:bg-blue-50/20 dark:hover:bg-slate-905 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-500/10 text-indigo-500 p-2.5 rounded-lg">
                    <ShieldQuestion className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Doubt Resolver</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Explain concepts step-by-step</p>
                  </div>
                </div>
                <ChevronRightIcon className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </button>

              <button
                onClick={() => setActiveTab('flashcards')}
                className="p-3.5 rounded-xl text-left border border-slate-100 dark:border-slate-900 hover:border-blue-500 dark:hover:border-blue-500/30 hover:bg-blue-50/20 dark:hover:bg-slate-905 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-blue-500/10 text-blue-500 p-2.5 rounded-lg">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Spaced Recalls Collection</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Flip cards to test memory retention</p>
                  </div>
                </div>
                <ChevronRightIcon className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </button>

            </div>
          </div>

          {/* Study Metrics / Performance Card */}
          <div className="p-6 rounded-3xl border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-lg font-display font-semibold">Active Metrics Dashboard</h3>
            <div className="space-y-4">
              
              <div className="space-y-1.5 animate-pulse-slow">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-500 dark:text-slate-400">Card Recall Mastery</span>
                  <span className="font-semibold text-slate-950 dark:text-slate-50">
                    {cardsCount > 0 ? Math.round((masteredCardsCount / cardsCount) * 100) : 0}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${cardsCount > 0 ? (masteredCardsCount / cardsCount) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400 font-mono text-right font-medium">
                  {masteredCardsCount}/{cardsCount} cards mastered
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-500 dark:text-slate-400">Average Quiz Accuracy</span>
                  <span className="font-semibold text-slate-950 dark:text-slate-50">{averageScore}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${averageScore}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400 font-mono text-right font-medium">
                  Across {quizzesAttempted} completions
                </p>
              </div>

            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

// Inline Chevron helper to prevent missing icons issues
const ChevronRightIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.5" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    {...props}
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
