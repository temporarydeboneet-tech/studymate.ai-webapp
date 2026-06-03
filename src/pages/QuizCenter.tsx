import React, { useState, useEffect } from 'react';
import { useStudy } from '../context/StudyContext';
import { Quiz, QuizQuestion } from '../types';
import { 
  BrainCircuit, Sparkles, Loader2, RefreshCw, Layers, CheckCircle2, 
  XCircle, Award, HelpCircle, FileText, ChevronRight
} from 'lucide-react';

export const QuizCenter: React.FC = () => {
  const { documents, activeDocumentId, saveQuizResult, loadQuizFlashcards, showToast } = useStudy();
  
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [customTopic, setCustomTopic] = useState('');
  
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(false);

  // Sync selected doc with focused doc
  useEffect(() => {
    if (activeDocumentId) {
      setSelectedDocId(activeDocumentId);
    } else if (documents.length > 0 && !selectedDocId) {
      setSelectedDocId(documents[0].id);
    }
  }, [activeDocumentId, documents]);

  const handleGenerateQuiz = async () => {
    setIsLoading(true);
    setActiveQuiz(null);
    setGraded(false);
    setUserAnswers({});

    try {
      const response = await fetch('/api/gemini/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: selectedDocId || undefined,
          difficulty,
          customTopic: customTopic.trim() || undefined
        }),
      });

      if (response.ok) {
        const body = await response.json();
        const newQuiz: Quiz = {
          id: 'qz_' + Math.random().toString(36).substr(2, 9),
          title: body.title || 'Comprehensive Study Quiz',
          difficulty,
          documentId: selectedDocId || undefined,
          questions: body.questions || [],
          completed: false,
          date: new Date().toLocaleDateString()
        };
        setActiveQuiz(newQuiz);
        showToast('Generated active study review quiz!', 'success');
      } else {
        const errorData = await response.json();
        showToast(errorData.error || 'Failed to assemble quiz templates.', 'error');
      }
    } catch (error) {
      console.error(error);
      showToast('Network error generating practice evaluation.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAnswer = (questionId: string, answer: string) => {
    if (graded) return;
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleGradeQuiz = () => {
    if (!activeQuiz || graded) return;

    let correctCount = 0;
    const questions = activeQuiz.questions;

    questions.forEach(q => {
      const userAnswer = (userAnswers[q.id] || '').trim().toLowerCase();
      const correctAnswer = q.correctAnswer.trim().toLowerCase();

      if (q.type === 'mcq' || q.type === 'tf') {
        if (userAnswer === correctAnswer) {
          correctCount++;
        }
      } else if (q.type === 'blank') {
        // Soft match core concept words to prevent spelling friction
        if (userAnswer && (correctAnswer.includes(userAnswer) || userAnswer.includes(correctAnswer))) {
          correctCount++;
        }
      } else {
        // Short Answer - lenient grading, auto-validate if they write something substantial
        if (userAnswer.length > 5) {
          correctCount++;
        }
      }
    });

    const scorePercentage = Math.round((correctCount / questions.length) * 100);
    const completedQuiz: Quiz = {
      ...activeQuiz,
      completed: true,
      userAnswers,
      score: scorePercentage
    };

    setActiveQuiz(completedQuiz);
    setGraded(true);
    saveQuizResult(completedQuiz);
  };

  const handleLoadToFlashcard = () => {
    if (!activeQuiz) return;
    const quizCards = activeQuiz.questions.map(q => ({
      id: 'fc_qz_' + Math.random().toString(36).substr(2, 9) + '_' + q.id,
      question: `[Quiz Recall] ${q.question}`,
      answer: `Correct Answer: ${q.correctAnswer}. Rationale: ${q.explanation}`,
      documentId: activeDoc?.id
    }));
    loadQuizFlashcards(quizCards);
  };

  const activeDoc = documents.find(d => d.id === selectedDocId);

  return (
    <div className="space-y-8 animate-fade-in" id="quiz-center-tab">
      
      {/* Tab intro heading */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-semibold">AI Quiz Center</h2>
          <p className="text-slate-400 text-sm mt-1">
            Challenge your academic retention with automatically computed multi-discipline quiz questions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Hand: Config Controls Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <h3 className="font-display font-semibold text-sm">Quiz Settings</h3>
            
            <div className="space-y-4">
              
              {/* Document selection */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Source Document</label>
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

              {/* Difficulty index choosing */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Complexity</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['easy', 'medium', 'hard'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`py-2 px-1 text-[10px] font-bold font-mono uppercase tracking-wider rounded-lg border transition-all ${
                        difficulty === level 
                          ? 'bg-blue-600 border-blue-700 text-white shadow-xs' 
                          : 'border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Topic scope */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Custom Subject Focus</label>
                <input
                  type="text"
                  placeholder="e.g., cell nuclear fission"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder:text-slate-400"
                />
              </div>

              {/* Action execute button */}
              <button
                onClick={handleGenerateQuiz}
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs tracking-wide shadow-md shadow-blue-500/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <BrainCircuit className="w-4 h-4 text-emerald-300 animate-pulse" />
                    Assemble Fresh Quiz
                  </>
                )}
              </button>
              
            </div>
          </div>
        </div>

        {/* Right Hand: Active Question Workspace Panel */}
        <div className="lg:col-span-3">
          
          {!activeQuiz ? (
            <div className="p-12 text-center border-2 border-dashed rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col items-center justify-center space-y-4 min-h-[440px]">
              {isLoading ? (
                <div className="space-y-4">
                  <div className="relative flex items-center justify-center h-16 w-16 bg-blue-500/10 text-blue-500 rounded-full mx-auto animate-spin">
                    <BrainCircuit className="w-8 h-8 text-emerald-500 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-sm">Compiling assessment schemas...</p>
                    <p className="text-xs text-slate-400">Our evaluation coach is structuring MCQs, True/False, blanks, and short answers.</p>
                  </div>
                </div>
              ) : (
                <>
                  <BrainCircuit className="w-14 h-14 text-slate-300 dark:text-slate-800 animate-bounce" />
                  <div className="space-y-1 max-w-sm">
                    <h4 className="font-semibold text-sm">Graded Evaluation Portal</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Select difficulty settings on the left sidebar and click "Assemble Fresh Quiz." Answer different question types to earn study XP.
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Quiz Header Title bar */}
              <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 font-bold">
                    QZ
                  </span>
                  <div>
                    <h3 className="text-xs font-extrabold uppercase text-slate-800 dark:text-slate-200 leading-none">
                      {activeQuiz.title}
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-1 font-mono uppercase tracking-wider">
                      LEVEL: {activeQuiz.difficulty} • {activeQuiz.questions.length} Items 
                    </p>
                  </div>
                </div>

                {graded && (
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-mono font-medium text-slate-400">QUIZ ACCURACY</span>
                      <span className="text-xs font-bold text-emerald-500">{activeQuiz.score}% Score</span>
                    </div>
                    <button
                      onClick={handleLoadToFlashcard}
                      className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-100/30 text-xs font-bold flex items-center gap-1.5"
                      title="Save Quiz Questions to Flashcards"
                    >
                      <Layers className="w-4 h-4" /> Load to Flashcards
                    </button>
                  </div>
                )}
              </div>

              {/* Questions Stream */}
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                {activeQuiz.questions.map((q, idx) => {
                  const selectAnswer = userAnswers[q.id] || '';
                  const correctAns = q.correctAnswer;
                  const isUserCorrect = selectAnswer.trim().toLowerCase() === correctAns.trim().toLowerCase();

                  return (
                    <div 
                      key={q.id}
                      className={`p-6 rounded-3xl border bg-white dark:bg-slate-950 transition-all ${
                        graded 
                          ? isUserCorrect 
                            ? 'border-emerald-500/20 bg-emerald-50/5 dark:bg-emerald-950/5' 
                            : 'border-rose-500/20 bg-rose-50/5 dark:bg-rose-950/5'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4">
                        <span className="text-xs font-mono font-extrabold tracking-tight uppercase text-blue-500 bg-blue-500/10 px-2.5 py-1 rounded-md">
                          ITEM {idx + 1} • {q.type.toUpperCase()}
                        </span>

                        {graded && (
                          <span>
                            {isUserCorrect ? (
                              <div className="flex items-center gap-1 text-emerald-500 text-xs font-bold font-mono">
                                <CheckCircle2 className="w-4 h-4" /> CORRECT +XPs
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 text-rose-500 text-xs font-bold font-mono">
                                <XCircle className="w-4 h-4" /> NOT QUITE
                              </div>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Question Content */}
                      <p className="text-xs md:text-sm font-semibold mt-4 text-slate-800 dark:text-slate-100 leading-relaxed font-sans">
                        {q.question}
                      </p>

                      {/* Question Choices or Inputs */}
                      <div className="mt-4">
                        {q.type === 'mcq' && q.options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt) => {
                              const isSelected = selectAnswer === opt;
                              const isThisCorrect = opt === correctAns;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleSelectAnswer(q.id, opt)}
                                  className={`p-3.5 rounded-2xl text-left text-xs transition duration-200 border flex items-center justify-between ${
                                    isSelected 
                                      ? 'bg-blue-600 border-blue-600 text-white font-medium shadow-sm' 
                                      : graded && isThisCorrect
                                        ? 'bg-emerald-500 border-emerald-500 text-white font-semibold'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-900 hover:border-blue-500/30'
                                  }`}
                                >
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {q.type === 'tf' && (
                          <div className="flex gap-3">
                            {['True', 'False'].map((val) => {
                              const isSelected = selectAnswer === val;
                              const isThisCorrect = val === correctAns;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => handleSelectAnswer(q.id, val)}
                                  className={`flex-1 p-3.5 rounded-2xl text-center text-xs transition border font-semibold ${
                                    isSelected 
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                                      : graded && isThisCorrect
                                        ? 'bg-emerald-500 border-emerald-500 text-white font-bold'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-900 hover:border-blue-500/30'
                                  }`}
                                >
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {q.type === 'blank' && (
                          <div className="space-y-2">
                            <input
                              type="text"
                              disabled={graded}
                              placeholder={graded ? 'Your entered answer' : 'Enter your specific fill-word...'}
                              value={selectAnswer}
                              onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                              className={`w-full text-xs px-3.5 py-3 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                                graded 
                                  ? isUserCorrect 
                                    ? 'border-emerald-500' 
                                    : 'border-rose-500' 
                                  : ''
                              }`}
                            />
                            {graded && !isUserCorrect && (
                              <p className="text-[10px] text-emerald-500 font-mono font-bold leading-normal">
                                Standard correct value: "{correctAns}"
                              </p>
                            )}
                          </div>
                        )}

                        {q.type === 'short' && (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              disabled={graded}
                              placeholder={graded ? 'Your explanatory submission' : 'Write brief definitions explanation...'}
                              value={selectAnswer}
                              onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                              className="w-full text-xs px-3.5 py-3 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none"
                            />
                            {graded && (
                              <div className="p-3 bg-blue-50/20 dark:bg-slate-900/50 rounded-xl border border-dashed border-blue-100/20 space-y-1">
                                <p className="text-[10px] font-bold text-blue-500 font-mono uppercase">Academic Answer Outline</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium font-sans leading-relaxed">{correctAns}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Display grading explanation rationales */}
                      {graded && (
                        <div className="mt-4 p-4 rounded-2xl bg-slate-55/30 dark:bg-slate-900/10 border border-slate-100 dark:border-slate-900 space-y-1">
                          <h5 className="text-[10px] font-bold font-mono tracking-tight text-slate-400 uppercase flex items-center gap-1">
                            <HelpCircle className="w-3.5 h-3.5" /> Tutor explanation
                          </h5>
                          <p className="text-[11px] text-slate-500 dark:text-slate-405 leading-relaxed font-sans font-medium">
                            {q.explanation}
                          </p>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>

              {/* Submission CTA footer */}
              {!graded && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleGradeQuiz}
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md font-semibold text-xs tracking-wider transition-all"
                  >
                    Grade practice answers ✔
                  </button>
                </div>
              )}

            </div>
          )}

        </div>

      </div>

    </div>
  );
};
