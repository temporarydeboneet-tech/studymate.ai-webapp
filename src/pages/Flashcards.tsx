import React, { useState, useEffect } from 'react';
import { useStudy } from '../context/StudyContext';
import { Flashcard } from '../types';
import { 
  Layers, Sparkles, Loader2, RefreshCw, CheckCircle, 
  Plus, Trash2, ArrowLeft, ArrowRight, HelpCircle, FileText
} from 'lucide-react';

export const Flashcards: React.FC = () => {
  const { 
    documents, activeDocumentId, flashcards, addFlashcard, 
    toggleFlashcardMastered, deleteFlashcard, loadQuizFlashcards, showToast 
  } = useStudy();

  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [generationCount, setGenerationCount] = useState<number>(8);
  const [topic, setTopic] = useState('');
  
  // Quiz Active index track
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Manual Card Creation Modal
  const [isAddingManual, setIsAddingManual] = useState(false);
  const [manualQ, setManualQ] = useState('');
  const [manualA, setManualA] = useState('');

  // Sync selection with global focused unit
  useEffect(() => {
    if (activeDocumentId) {
      setSelectedDocId(activeDocumentId);
    } else if (documents.length > 0 && !selectedDocId) {
      setSelectedDocId(documents[0].id);
    }
  }, [activeDocumentId, documents]);

  // Sync index on collection changes
  useEffect(() => {
    if (currentIndex >= flashcards.length && flashcards.length > 0) {
      setCurrentIndex(flashcards.length - 1);
    }
  }, [flashcards, currentIndex]);

  const handleGenerateCards = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/gemini/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: selectedDocId || undefined,
          count: generationCount,
          topic: topic.trim() || undefined
        }),
      });

      if (response.ok) {
        const body = await response.json();
        const inbound = (body.flashcards || []).map((fc: any) => ({
          id: 'fc_gn_' + Math.random().toString(36).substr(2, 9),
          question: fc.question,
          answer: fc.answer,
          documentId: selectedDocId || undefined,
          mastered: false
        }));

        loadQuizFlashcards(inbound);
        setCurrentIndex(0);
        setIsFlipped(false);
        setTopic('');
      } else {
        const errorData = await response.json();
        showToast(errorData.error || 'Failed to generate flashcards.', 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast('Network error assembling memory flashcards.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateManualCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQ.trim() || !manualA.trim()) return;

    addFlashcard(manualQ.trim(), manualA.trim(), selectedDocId || undefined);
    setManualQ('');
    setManualA('');
    setIsAddingManual(false);
    setCurrentIndex(0);
  };

  const handleNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 150);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(prev => prev - 1);
      }, 150);
    }
  };

  const activeCard = flashcards[currentIndex];
  const activeDocName = documents.find(d => d.id === selectedDocId)?.name || 'Study Units';

  return (
    <div className="space-y-8 animate-fade-in" id="flashcards-deck-tab">
      
      {/* Tab Header title */}
      <div>
        <h2 className="text-2xl font-display font-semibold">Study Flashcards</h2>
        <p className="text-slate-400 text-sm mt-1">
          Perform retrieval-testing spaced repetitions using automatic revision cards compiled from lecture slides.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side: Generative Config Options */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <h3 className="font-display font-semibold text-sm">Flashcard Generator</h3>
            
            <div className="space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Source Notes File</label>
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="w-full text-xs font-semibold py-2.5 px-3 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">📚 All Uploads Context</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.type === 'pdf' ? '📄' : '📝'} {doc.name.slice(0, 18)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Card Count</label>
                <select
                  value={generationCount}
                  onChange={(e) => setGenerationCount(Number(e.target.value))}
                  className="w-full text-xs font-semibold py-2.5 px-3 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {[5, 8, 10, 15, 20].map(c => (
                    <option key={c} value={c}>{c} Study Cards</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Filter Theme / Focus</label>
                <input
                  type="text"
                  placeholder="e.g., metabolic pathways"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder:text-slate-400 animate-pulse-slow"
                />
              </div>

              <button
                onClick={handleGenerateCards}
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs tracking-wide shadow-md shadow-blue-500/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Assembling...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    Load AI Study Cards
                  </>
                )}
              </button>

              <button
                onClick={() => setIsAddingManual(true)}
                className="w-full py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-450 hover:bg-slate-50 dark:hover:bg-slate-900 border border-dashed rounded-xl transition"
              >
                Create Manual Card +
              </button>

            </div>
          </div>
        </div>

        {/* Right Side: Visual recall swiper cards */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Form to insert manual cards */}
          {isAddingManual && (
            <div className="p-6 rounded-3xl border border-dashed border-blue-500/30 bg-blue-50/10 dark:bg-slate-950/20 space-y-4 animate-fade-in">
              <div className="flex justify-between items-center">
                <h4 className="font-display font-semibold text-xs uppercase text-blue-500">Custom Memory Flashcard</h4>
                <button 
                  onClick={() => setIsAddingManual(false)}
                  className="text-xs text-slate-400 hover:underline"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleCreateManualCard} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 font-mono tracking-wider uppercase">Front side (Question)</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="e.g., What is cellular respiration?"
                    value={manualQ}
                    onChange={(e) => setManualQ(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-white dark:bg-slate-900 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 font-mono tracking-wider uppercase">Back side (Answer)</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="e.g., The process cells use to generate ATP from oxygen and glucose."
                    value={manualA}
                    onChange={(e) => setManualA(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-white dark:bg-slate-900 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="md:col-span-2 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-xs tracking-wider hover:bg-blue-700 transition"
                >
                  Save Card to Study Deck
                </button>
              </form>
            </div>
          )}

          {flashcards.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col items-center justify-center space-y-4 min-h-[380px]">
              {isLoading ? (
                <div className="space-y-4">
                  <div className="relative flex items-center justify-center h-16 w-16 bg-blue-500/10 text-blue-500 rounded-full mx-auto animate-spin">
                    <Layers className="w-8 h-8 text-indigo-500 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-sm">Structuring flashcards index...</p>
                    <p className="text-xs text-slate-400">Our tutor system is drafting question prompts on card front and key descriptions on back.</p>
                  </div>
                </div>
              ) : (
                <>
                  <Layers className="w-14 h-14 text-slate-350 dark:text-slate-800 animate-bounce" />
                  <div className="space-y-1 max-w-sm">
                    <h4 className="font-semibold text-sm">Spaced Memory Collection Is Empty</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Select notes source files on the left sidebar and click "Load AI Study Cards." Complete quizzes to automatically import testing inquiries.
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-6 max-w-xl mx-auto">
              
              {/* Cards Counter Dashboard */}
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-400 uppercase">
                <span>CARD {currentIndex + 1} OF {flashcards.length}</span>
                <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md text-[10px]">
                  {activeCard.mastered ? '🟢 MASTERED' : '🟡 IN REVIEW'}
                </span>
              </div>

              {/* 3D Flipping Card Body Container */}
              <div 
                className="w-full h-[280px] perspective-1000 cursor-pointer"
                onClick={() => setIsFlipped(!isFlipped)}
              >
                <div className={`relative w-full h-full duration-500 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                  
                  {/* FRONT SIDE CARD (Question) */}
                  <div className="absolute inset-0 w-full h-full p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-md flex flex-col justify-between backface-hidden">
                    <div className="flex items-center gap-2 text-indigo-500 font-mono font-bold text-[10px] uppercase tracking-wider">
                      <HelpCircle className="w-4 h-4" /> Recall Question prompt
                    </div>
                    
                    <p className="text-sm md:text-base font-extrabold text-slate-800 dark:text-slate-50 text-center leading-relaxed font-sans select-none">
                      {activeCard.question}
                    </p>

                    <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider text-center flex items-center justify-center gap-1.5 border-t border-slate-100 dark:border-slate-900 pt-3">
                      <span>Click card to reveal answer</span>
                    </div>
                  </div>

                  {/* BACK SIDE CARD (Answer) */}
                  <div className="absolute inset-0 w-full h-full p-8 rounded-3xl border border-blue-500/30 dark:border-blue-500/20 bg-blue-50/5 dark:bg-slate-950 shadow-md flex flex-col justify-between rotate-y-180 backface-hidden">
                    <div className="flex items-center gap-2 text-emerald-500 font-mono font-bold text-[10px] uppercase tracking-wider">
                      <CheckCircle className="w-4 h-4" /> Synthesis validation answer
                    </div>

                    <p className="text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 text-center leading-relaxed font-sans max-h-[160px] overflow-y-auto pr-1">
                      {activeCard.answer}
                    </p>

                    <div className="text-[10px] text-slate-405 font-mono uppercase tracking-wider text-center border-t dark:border-slate-900 pt-3 flex items-center justify-center">
                      <span>Click to flip back</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Spaced learning controls below cards */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                
                {/* Delete and Mastery quick tags */}
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const docIdToDelete = activeCard.id;
                      deleteFlashcard(docIdToDelete);
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-rose-500 dark:hover:border-rose-500 hover:text-rose-600 transition bg-white dark:bg-slate-950"
                    title="Delete card"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleFlashcardMastered(activeCard.id)}
                    className={`px-4 py-2 text-xs font-bold rounded-xl border transition ${
                      activeCard.mastered 
                        ? 'bg-emerald-100 dark:bg-emerald-950/20 border-emerald-500/30 text-emerald-600' 
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-blue-500'
                    }`}
                  >
                    {activeCard.mastered ? '✔ Mastered' : 'Mark Mastered'}
                  </button>
                </div>

                {/* Swiping direction buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:text-blue-500 bg-white dark:bg-slate-950 disabled:opacity-40"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNext}
                    disabled={currentIndex === flashcards.length - 1}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:text-blue-500 bg-white dark:bg-slate-950 disabled:opacity-40"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
};
