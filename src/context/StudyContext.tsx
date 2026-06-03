import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  AppDocument, ChatMessage, Quiz, Flashcard, StudyPlan, 
  StudentProfile, Bookmark, SavedState 
} from '../types';

interface StudyContextType {
  documents: AppDocument[];
  addDocument: (doc: { name: string; type: string; size: string; text?: string; base64?: string }) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  isLoadingDocs: boolean;
  
  quizHistory: Quiz[];
  saveQuizResult: (quiz: Quiz) => void;
  
  flashcards: Flashcard[];
  addFlashcard: (question: string, answer: string, documentId?: string) => void;
  toggleFlashcardMastered: (id: string) => void;
  deleteFlashcard: (id: string) => void;
  loadQuizFlashcards: (themeFlashcards: Flashcard[]) => void;
  
  activeStudyPlan: StudyPlan | null;
  saveStudyPlan: (plan: StudyPlan) => void;
  
  profile: StudentProfile;
  addXP: (amount: number) => void;
  incrementStreak: () => void;
  addBookmark: (bookmark: Omit<Bookmark, 'id' | 'date'>) => void;
  removeBookmark: (id: string) => void;
  
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  
  activeDocumentId: string | null;
  setActiveDocumentId: (id: string | null) => void;

  infoMessage: { text: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;

  currentTab: string;
  setCurrentTab: (tab: string) => void;
  theme: 'dark' | 'light';
}

const defaultProfile: StudentProfile = {
  name: "Alex StudyMate",
  streak: 2,
  totalXP: 320,
  currentLevel: 1,
  lastActiveDate: new Date().toISOString().split('T')[0],
  bookmarks: []
};

const StudyContext = createContext<StudyContextType | undefined>(undefined);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  
  const [quizHistory, setQuizHistory] = useState<Quiz[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [activeStudyPlan, setActiveStudyPlan] = useState<StudyPlan | null>(null);
  const [profile, setProfile] = useState<StudentProfile>(defaultProfile);
  const [darkMode, setDarkModeState] = useState(false);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const theme = darkMode ? 'dark' : 'light';
  const [infoMessage, setInfoMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Initialize and load persistent data from local storage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('studymate_pref_theme');
      if (savedTheme) {
        setDarkModeState(savedTheme === 'dark');
      } else {
        // Default to dark mode is false, but check system preference
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setDarkModeState(systemPrefersDark);
      }

      const savedQuizzes = localStorage.getItem('studymate_quizzes');
      if (savedQuizzes) setQuizHistory(JSON.parse(savedQuizzes));

      const savedFlashcards = localStorage.getItem('studymate_flashcards');
      if (savedFlashcards) setFlashcards(JSON.parse(savedFlashcards));

      const savedPlan = localStorage.getItem('studymate_active_plan');
      if (savedPlan) setActiveStudyPlan(JSON.parse(savedPlan));

      const savedProfile = localStorage.getItem('studymate_profile');
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile) as StudentProfile;
        // Check for daily streak continuity
        const todayStr = new Date().toISOString().split('T')[0];
        if (parsed.lastActiveDate !== todayStr) {
          const lastDate = new Date(parsed.lastActiveDate);
          const todayDate = new Date(todayStr);
          const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          if (diffDays === 1) {
            // Consecutive day, boost streak is maintained
            parsed.streak += 0; 
          } else if (diffDays > 1) {
            // Streak broken
            parsed.streak = 1;
          }
          parsed.lastActiveDate = todayStr;
          localStorage.setItem('studymate_profile', JSON.stringify(parsed));
        }
        setProfile(parsed);
      } else {
        localStorage.setItem('studymate_profile', JSON.stringify(defaultProfile));
      }
    } catch (e) {
      console.error('Error loading client configuration', e);
    }
  }, []);

  // Sync documents list with Express storage on mount
  useEffect(() => {
    fetchDocuments();
  }, []);

  // Update dark class on body element
  const setDarkMode = (dark: boolean) => {
    setDarkModeState(dark);
    localStorage.setItem('studymate_pref_theme', dark ? 'dark' : 'light');
    const root = window.document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setInfoMessage({ text, type });
    setTimeout(() => {
      setInfoMessage(null);
    }, 4500);
  };

  const fetchDocuments = async () => {
    setIsLoadingDocs(true);
    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      } else {
        showToast('Could not synchronize document vault with server.', 'error');
      }
    } catch (error) {
      console.error('Sync failure:', error);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const addDocument = async (doc: { name: string; type: string; size: string; text?: string; base64?: string }) => {
    const id = 'doc_' + Math.random().toString(36).substr(2, 9);
    const newDoc: AppDocument = {
      id,
      name: doc.name,
      type: doc.type,
      size: doc.size,
      uploadDate: new Date().toISOString().split('T')[0],
      isProcessing: false,
    };

    // Optimistically update list
    setDocuments(prev => [newDoc, ...prev]);

    try {
      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          ...doc,
          uploadDate: newDoc.uploadDate
        }),
      });

      if (response.ok) {
        showToast(`"${doc.name}" loaded successfully into AI study vault!`, 'success');
        addXP(25); // Gain XP for studying documents!
        fetchDocuments();
      } else {
        const err = await response.json();
        showToast(err.error || 'Failed to analyze notes.', 'error');
        // Rollback
        setDocuments(prev => prev.filter(d => d.id !== id));
      }
    } catch (error) {
      console.error(error);
      showToast('Network error uploading study notes.', 'error');
      setDocuments(prev => prev.filter(d => d.id !== id));
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      const docName = documents.find(d => d.id === id)?.name || 'Document';
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setDocuments(prev => prev.filter(d => d.id !== id));
        if (activeDocumentId === id) {
          setActiveDocumentId(null);
        }
        showToast(`Removed "${docName}" from workspace.`, 'info');
      } else {
        showToast('Failed to wipe study notes on the server.', 'error');
      }
    } catch (error) {
      console.error(error);
      showToast('Connection to server severed.', 'error');
    }
  };

  const saveQuizResult = (completedQuiz: Quiz) => {
    const updated = [completedQuiz, ...quizHistory.filter(q => q.id !== completedQuiz.id)];
    setQuizHistory(updated);
    localStorage.setItem('studymate_quizzes', JSON.stringify(updated));
    showToast(`Quiz completed! Grade: ${completedQuiz.score}%`, 'success');
    addXP(50 + (completedQuiz.score || 0)); // Points for completion + score accuracy!
  };

  const addFlashcard = (question: string, answer: string, documentId?: string) => {
    const newCard: Flashcard = {
      id: 'fc_' + Math.random().toString(36).substr(2, 9),
      question,
      answer,
      documentId,
      mastered: false
    };
    const updated = [newCard, ...flashcards];
    setFlashcards(updated);
    localStorage.setItem('studymate_flashcards', JSON.stringify(updated));
    showToast('Saved flashcard to study collection.', 'success');
  };

  const toggleFlashcardMastered = (id: string) => {
    const updated = flashcards.map(fc => {
      if (fc.id === id) {
        const nextState = !fc.mastered;
        if (nextState) addXP(10); // Reward mastery
        return { ...fc, mastered: nextState };
      }
      return fc;
    });
    setFlashcards(updated);
    localStorage.setItem('studymate_flashcards', JSON.stringify(updated));
  };

  const deleteFlashcard = (id: string) => {
    const updated = flashcards.filter(fc => fc.id !== id);
    setFlashcards(updated);
    localStorage.setItem('studymate_flashcards', JSON.stringify(updated));
  };

  const loadQuizFlashcards = (themeFlashcards: Flashcard[]) => {
    // Append auto-generated ones from AI module
    const filteredInbound = themeFlashcards.filter(inFc => 
      !flashcards.some(fc => fc.question.toLowerCase() === inFc.question.toLowerCase())
    );
    const updated = [...filteredInbound, ...flashcards];
    setFlashcards(updated);
    localStorage.setItem('studymate_flashcards', JSON.stringify(updated));
    showToast(`Loaded ${themeFlashcards.length} new cards to collection!`, 'success');
  };

  const saveStudyPlan = (plan: StudyPlan) => {
    setActiveStudyPlan(plan);
    localStorage.setItem('studymate_active_plan', JSON.stringify(plan));
    addXP(40);
    showToast('Applied custom AI weekly study schedule.', 'success');
  };

  const addXP = (amount: number) => {
    setProfile(prev => {
      const nextXP = prev.totalXP + amount;
      const nextLevel = Math.floor(nextXP / 400) + 1; // 400 XP per level
      
      const updated = {
        ...prev,
        totalXP: nextXP,
        currentLevel: nextLevel > prev.currentLevel ? nextLevel : prev.currentLevel
      };
      
      if (nextLevel > prev.currentLevel) {
        setTimeout(() => {
          showToast(`🎉 Academic Level Up! Welcome to Level ${nextLevel}!`, 'success');
        }, 800);
      }
      
      localStorage.setItem('studymate_profile', JSON.stringify(updated));
      return updated;
    });
  };

  const incrementStreak = () => {
    setProfile(prev => {
      const updated = {
        ...prev,
        streak: prev.streak + 1
      };
      localStorage.setItem('studymate_profile', JSON.stringify(updated));
      return updated;
    });
  };

  const addBookmark = (bookmark: Omit<Bookmark, 'id' | 'date'>) => {
    const id = 'bm_' + Math.random().toString(36).substr(2, 9);
    const newBookmark: Bookmark = {
      id,
      ...bookmark,
      date: new Date().toLocaleDateString()
    };
    
    setProfile(prev => {
      const updated = {
        ...prev,
        bookmarks: [newBookmark, ...prev.bookmarks]
      };
      localStorage.setItem('studymate_profile', JSON.stringify(updated));
      return updated;
    });
    showToast('Academic resource bookmarked.', 'success');
    addXP(15);
  };

  const removeBookmark = (id: string) => {
    setProfile(prev => {
      const updated = {
        ...prev,
        bookmarks: prev.bookmarks.filter(bm => bm.id !== id)
      };
      localStorage.setItem('studymate_profile', JSON.stringify(updated));
      return updated;
    });
    showToast('Bookmark removed.', 'info');
  };

  return (
    <StudyContext.Provider value={{
      documents,
      addDocument,
      deleteDocument,
      isLoadingDocs,
      
      quizHistory,
      saveQuizResult,
      
      flashcards,
      addFlashcard,
      toggleFlashcardMastered,
      deleteFlashcard,
      loadQuizFlashcards,
      
      activeStudyPlan,
      saveStudyPlan,
      
      profile,
      addXP,
      incrementStreak,
      addBookmark,
      removeBookmark,
      
      darkMode,
      setDarkMode,
      
      activeDocumentId,
      setActiveDocumentId,

      infoMessage,
      showToast,

      currentTab,
      setCurrentTab,
      theme
    }}>
      {children}
    </StudyContext.Provider>
  );
};

export const useStudy = () => {
  const context = useContext(StudyContext);
  if (!context) {
    throw new Error('useStudy must be used inside active StudyProvider context wrapper');
  }
  return context;
};
