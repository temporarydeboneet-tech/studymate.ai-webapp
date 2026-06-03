import React from 'react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { Layout } from './components/Layout';

// Pages
import { Dashboard } from './pages/Dashboard';
import { UploadNotes } from './pages/UploadNotes';
import { AIChat } from './pages/AIChat';
import { Summaries } from './pages/Summaries';
import { QuizCenter } from './pages/QuizCenter';
import { Flashcards } from './pages/Flashcards';
import { StudyPlanner } from './pages/StudyPlanner';
import { Profile } from './pages/Profile';

const AppContent: React.FC = () => {
  const { currentTab, theme } = useStudy();

  const renderActivePage = () => {
    switch (currentTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'upload':
        return <UploadNotes />;
      case 'chat':
        return <AIChat />;
      case 'summaries':
        return <Summaries />;
      case 'quiz':
        return <QuizCenter />;
      case 'flashcards':
        return <Flashcards />;
      case 'planner':
        return <StudyPlanner />;
      case 'profile':
        return <Profile />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <Layout>
          {renderActivePage()}
        </Layout>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <StudyProvider>
      <AppContent />
    </StudyProvider>
  );
}
