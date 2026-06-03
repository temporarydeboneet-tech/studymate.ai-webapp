import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { StudyPlan } from '../types';
import { 
  CalendarRange, Sparkles, Loader2, Clock, CheckCircle, 
  ChevronRight, Calendar, Bookmark, HelpCircle
} from 'lucide-react';

export const StudyPlanner: React.FC = () => {
  const { activeStudyPlan, saveStudyPlan, addXP, showToast } = useStudy();

  const [examDate, setExamDate] = useState('');
  const [subjectsText, setSubjectsText] = useState('');
  const [availableHours, setAvailableHours] = useState<number>(3);
  
  const [isLoading, setIsLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<StudyPlan | null>(null);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examDate || !subjectsText.trim()) {
      showToast('Please state your exam date and list subjects.', 'info');
      return;
    }

    setIsLoading(true);
    setGeneratedPlan(null);

    const parsedSubjects = subjectsText
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    try {
      const response = await fetch('/api/gemini/planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examDate,
          subjects: parsedSubjects,
          availableHours
        }),
      });

      if (response.ok) {
        const body = await response.json();
        const plan: StudyPlan = {
          id: 'pl_' + Math.random().toString(36).substr(2, 9),
          examDate,
          subjects: parsedSubjects,
          availableHours,
          schedule: body.schedule || [],
          createdDate: new Date().toLocaleDateString()
        };
        setGeneratedPlan(plan);
        showToast('Created specialized study calendar roadmap!', 'success');
      } else {
        const errorData = await response.json();
        showToast(errorData.error || 'Failed to trigger schedule algorithm.', 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast('Network error assembling plan.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyRoadmap = () => {
    if (!generatedPlan) return;
    saveStudyPlan(generatedPlan);
    setGeneratedPlan(null);
  };

  const currentPlan = activeStudyPlan;

  return (
    <div className="space-y-8 animate-fade-in" id="study-planner-tab">
      
      {/* Tab headings */}
      <div>
        <h2 className="text-2xl font-display font-semibold">Study Schedule Planner</h2>
        <p className="text-slate-400 text-sm mt-1">
          Coordinate study subjects fairly based on your personal hours availability and dynamic evaluation schedules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Hand: Custom preferences parameters */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4 shadow-xs">
            <h3 className="font-display font-semibold text-sm">Scheduler Setup</h3>
            
            <form onSubmit={handleGeneratePlan} className="space-y-4">
              
              {/* Exam Date */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 font-mono tracking-wider uppercase">Exam Target Date</label>
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Course Subjects list */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 font-mono tracking-wider uppercase">Course Subjects list</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Biology, Calculus, Physics"
                  value={subjectsText}
                  onChange={(e) => setSubjectsText(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <p className="text-[9px] text-slate-400 font-medium">Split subjects using standard commas</p>
              </div>

              {/* Study Hours selection */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 font-mono tracking-wider uppercase">Daily Study shift length</label>
                <select
                  value={availableHours}
                  onChange={(e) => setAvailableHours(Number(e.target.value))}
                  className="w-full text-xs font-semibold py-2.5 px-3 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {[2, 3, 4, 5, 6].map(h => (
                    <option key={h} value={h}>{h} Hours / Day</option>
                  ))}
                </select>
              </div>

              {/* Action execute trigger */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs tracking-wide shadow-md shadow-blue-500/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Planning...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    Draft Study Roadmap
                  </>
                )}
              </button>

            </form>
          </div>
        </div>

        {/* Right Hand: Schedule Output Timeline */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Temporary Generated Schedule (Before Apply) */}
          {generatedPlan && (
            <div className="p-6 rounded-3xl border border-dashed border-indigo-500/40 bg-indigo-50/10 dark:bg-indigo-950/5 space-y-4 animate-fade-in shadow-md">
              <div className="flex justify-between items-center bg-indigo-100/50 dark:bg-indigo-950 px-4 py-3 rounded-2xl border">
                <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                  <CalendarRange className="w-4 h-4" /> Ready study plan preview
                </div>
                <button
                  onClick={handleApplyRoadmap}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] tracking-wider transition uppercase"
                >
                  Save & Apply Plan ✔
                </button>
              </div>

              <div className="space-y-3">
                {generatedPlan.schedule.map((shift, idx) => (
                  <div 
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-2.5"
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold font-mono tracking-wider text-indigo-600 dark:text-indigo-400 uppercase bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded-sm">
                          {shift.day}
                        </span>
                        <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase">{shift.subject}</h4>
                      </div>
                      <span className="text-xs font-bold text-slate-400 font-mono flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-300" /> {shift.timeAllocated}
                      </span>
                    </div>
                    <div className="border-t pl-3 pt-2.5 dark:border-slate-900">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">Active daily goals topics:</p>
                      <ul className="list-disc leading-relaxed text-xs text-slate-400 pl-4 space-y-1 mt-1 font-medium font-sans">
                        {shift.tasks.map((task, ti) => (
                          <li key={ti}>{task}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Render Active applied plan */}
          {!generatedPlan && currentPlan && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border bg-slate-55/35 dark:bg-indigo-950/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex justify-between items-center flex-wrap gap-3">
                <div>
                  <h3 className="text-xs font-extrabold flex items-center gap-2">
                    <CalendarRange className="w-4 h-4 fill-current text-indigo-500" /> ACTIVE STUDY AGENDA
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Exam Date: {currentPlan.examDate} • Hours/Day: {currentPlan.availableHours}h</p>
                </div>
                <span className="text-[10px] font-bold font-mono tracking-wider bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 rounded-md uppercase">
                  ACTIVE SCHEDULE
                </span>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {currentPlan.schedule.map((shift, idx) => (
                  <div 
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3 shadow-xs"
                    id={`schedule-shift-${idx}`}
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2 border-b dark:border-slate-900 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold font-mono tracking-wider text-blue-600 dark:text-blue-400 uppercase bg-blue-50 dark:bg-blue-950/20 px-1.5 py-0.5 rounded-sm">
                          {shift.day}
                        </span>
                        <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase">{shift.subject}</h4>
                      </div>
                      <span className="text-xs font-bold text-slate-450 font-mono flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-350" /> {shift.timeAllocated}
                      </span>
                    </div>

                    <div className="space-y-1 font-sans font-medium text-xs text-slate-550 dark:text-slate-350">
                      <p className="text-blue-600 dark:text-blue-400 font-extrabold text-[10px] font-mono leading-none tracking-tight">Active Chapter Focus:</p>
                      <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed pl-1">{shift.topic}</p>
                    </div>

                    <div className="pl-3 space-y-2">
                      <p className="text-[10px] font-extrabold text-slate-400 font-mono uppercase tracking-widest">Shift Checklists:</p>
                      <ul className="space-y-1.5">
                        {shift.tasks.map((task, ti) => (
                          <li key={ti} className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                            <input
                              type="checkbox"
                              className="mt-0.5 text-blue-500 rounded-sm focus:ring-0"
                              onChange={(e) => {
                                if (e.target.checked) addXP(5); // Small reward for check off
                              }}
                            />
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Placeholders */}
          {!generatedPlan && !currentPlan && (
            <div className="p-12 text-center border-2 border-dashed rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col items-center justify-center space-y-4 min-h-[440px]">
              <Calendar className="w-14 h-14 text-slate-300 dark:text-slate-800 animate-bounce" />
              <div className="space-y-1 max-w-sm">
                <h4 className="font-semibold text-sm">Study Calendar Blank</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Input upcoming examinations dates and list your course topics in the settings panel to let our assessment planner balance study schedules fairly.
                </p>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
