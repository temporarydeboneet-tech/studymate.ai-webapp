import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { 
  UserCircle, Flame, Award, BookMarked, Trash2, 
  HelpCircle, ChevronDown, CheckCircle, FileText, Calendar
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { profile, documents, quizHistory, removeBookmark, addXP, showToast } = useStudy();
  
  const [userNameInput, setUserNameInput] = useState(profile.name);
  const [isEditingName, setIsEditingName] = useState(false);
  const [activeBookmarkId, setActiveBookmarkId] = useState<string | null>(null);

  const handleUpdateName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userNameInput.trim()) return;

    profile.name = userNameInput.trim();
    localStorage.setItem('studymate_profile', JSON.stringify(profile));
    setIsEditingName(false);
    showToast('Profile identifier updated successfully!', 'success');
  };

  const nextLevelXP = 400; // 400 XP needed per level
  const currentLevelProgress = profile.totalXP % nextLevelXP;
  const progressPercent = Math.min(Math.round((currentLevelProgress / nextLevelXP) * 100), 100);

  // Check badges unlocked
  const badges = [
    { id: 'streak_1', title: 'Consistent Student', description: 'Study streak up to 2 days', unlocked: profile.streak >= 2, icon: '🔥' },
    { id: 'quiz_1', title: 'Trivia master', description: 'Attempted at least 1 practice quiz', unlocked: quizHistory.length >= 1, icon: '🧠' },
    { id: 'docs_3', title: 'Content Vault', description: 'Uploaded 3 or more textbooks pages', unlocked: documents.length >= 3, icon: '📚' },
    { id: 'xp_500', title: 'Elite Scholar', description: 'Reached 500 total XP', unlocked: profile.totalXP >= 500, icon: '👑' },
  ];

  return (
    <div className="space-y-8 animate-fade-in" id="profile-pane-tab">
      
      {/* Tab headings */}
      <div>
        <h2 className="text-2xl font-display font-semibold">My Study Profile</h2>
        <p className="text-slate-400 text-sm mt-1">
          Review academic achievements points, saved notes folders, streaks and study badges.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Avatar Details Settings */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-6 text-center">
            
            {/* Image avatar holder representation */}
            <div className="flex flex-col items-center space-y-3">
              <span className="relative flex items-center justify-center w-24 h-24 rounded-full bg-blue-500/10 text-blue-600">
                <UserCircle className="w-20 h-20" />
                <span className="absolute bottom-1 right-1 bg-amber-500 text-white rounded-full p-1.5 border-4 border-white dark:border-slate-950" title="Active Study Day Streak">
                  <Flame className="w-4 h-4 fill-current" />
                </span>
              </span>

              {isEditingName ? (
                <form onSubmit={handleUpdateName} className="flex gap-2 w-full max-w-[200px]">
                  <input
                    type="text"
                    required
                    value={userNameInput}
                    onChange={(e) => setUserNameInput(e.target.value)}
                    className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none"
                  />
                  <button type="submit" className="px-2.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold leading-none">
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-semibold text-lg">{profile.name}</h3>
                  <button 
                    onClick={() => setIsEditingName(true)}
                    className="text-[10px] text-blue-500 hover:underline font-bold"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>

            {/* Level Achievements bar */}
            <div className="space-y-2 border-t pt-4 dark:border-slate-900">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold flex items-center gap-1">
                  <Award className="w-4 h-4 text-blue-500" /> academic Level {profile.currentLevel}
                </span>
                <span className="text-slate-400 font-mono font-bold tracking-tight">{profile.totalXP} TOTAL XP</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-600 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-450 font-mono text-left font-bold tracking-tight mt-1.5">
                {nextLevelXP - currentLevelProgress} XP until Level {profile.currentLevel + 1}
              </p>
            </div>

            {/* Simple stats lists */}
            <div className="grid grid-cols-2 gap-4 border-t pt-4 dark:border-slate-900">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border">
                <p className="text-xl font-extrabold font-display">{documents.length}</p>
                <p className="text-[9px] text-slate-400 font-mono uppercase tracking-wider mt-0.5">FILES REGISTERED</p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border">
                <p className="text-xl font-extrabold font-display">{quizHistory.length}</p>
                <p className="text-[9px] text-slate-400 font-mono uppercase tracking-wider mt-0.5">QUIZZES GRADED</p>
              </div>
            </div>

          </div>
        </div>

        {/* Right Side: Saved Bookmarks & Achievements Badges */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Achievements Badges */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <h3 className="font-display font-semibold text-sm">Earned Study Badges</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {badges.map((bd) => (
                <div 
                  key={bd.id}
                  className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${
                    bd.unlocked 
                      ? 'border-emerald-500/25 bg-emerald-50/5 dark:bg-emerald-950/5 text-slate-800 dark:text-slate-100' 
                      : 'border-slate-100 dark:border-slate-900 bg-slate-50/30 dark:bg-slate-900/5 opacity-55'
                  }`}
                >
                  <span className="text-2xl">{bd.icon}</span>
                  <div>
                    <h4 className="text-xs font-bold leading-tight">{bd.title}</h4>
                    <p className="text-[10px] text-slate-405 mt-0.5 leading-relaxed">{bd.description}</p>
                    {bd.unlocked ? (
                      <span className="text-[9px] font-bold font-mono tracking-wider text-emerald-500 uppercase mt-1 block">🏆 Unlocked</span>
                    ) : (
                      <span className="text-[9px] font-bold font-mono tracking-wider text-slate-400 uppercase mt-1 block">🔒 LOCKED</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bookmarks directory list */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <div className="flex items-center gap-2 border-b pb-3 dark:border-slate-800 justify-between">
              <div className="flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-blue-500" />
                <h3 className="font-display font-semibold text-sm">Bookmarked Study Topics ({profile.bookmarks.length})</h3>
              </div>
            </div>

            {profile.bookmarks.length === 0 ? (
              <div className="py-12 text-center text-slate-405 font-sans space-y-3">
                <BookMarked className="w-12 h-12 text-slate-350 dark:text-slate-850 mx-auto animate-pulse" />
                <p className="text-xs italic font-medium">No textbook chapters or Q&As bookmarked yet</p>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Save important paragraphs or concepts during active AI Chats or Summarizations to review them prior to tests!
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {profile.bookmarks.map((bm) => {
                  const isOpened = activeBookmarkId === bm.id;
                  return (
                    <div 
                      key={bm.id}
                      className="p-4 rounded-2xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/30 space-y-3"
                    >
                      <div className="flex justify-between items-center gap-3">
                        <button
                          onClick={() => setActiveBookmarkId(isOpened ? null : bm.id)}
                          className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                        >
                          <span className="p-1 px-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-500 text-[10px] font-bold font-mono uppercase tracking-wider">
                            {bm.type}
                          </span>
                          <h4 className="text-xs font-extrabold truncate text-slate-800 dark:text-slate-100 uppercase">
                            {bm.title}
                          </h4>
                        </button>

                        <div className="flex items-center gap-3 flex-shrink-0">
                          <span className="text-[9px] text-slate-405 font-mono hidden sm:block">{bm.date}</span>
                          <button
                            onClick={() => removeBookmark(bm.id)}
                            className="p-1.5 rounded-lg border hover:border-rose-500 hover:text-rose-600 transition bg-white dark:bg-slate-950"
                            title="Delete Bookmark"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Bookmark expanded textual display */}
                      {isOpened && (
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-900 space-y-2 animate-fade-in">
                          <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-sans whitespace-pre-line">
                            {bm.content}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
