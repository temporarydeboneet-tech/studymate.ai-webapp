import React, { useState, useEffect } from 'react';
import { useStudy } from '../context/StudyContext';
import { DocumentSummary } from '../types';
import { 
  Sparkles, BookOpen, AlertCircle, Bookmark, Copy, 
  Printer, Loader2, ArrowRight, Layers, FileText
} from 'lucide-react';

export const Summaries: React.FC = () => {
  const { documents, activeDocumentId, addXP, addBookmark, showToast } = useStudy();
  
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [summaryData, setSummaryData] = useState<DocumentSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'short' | 'detailed' | 'chapters' | 'keypoints' | 'definitions'>('short');

  // Sync selection with globally focused document ID
  useEffect(() => {
    if (activeDocumentId) {
      setSelectedDocId(activeDocumentId);
    } else if (documents.length > 0 && !selectedDocId) {
      setSelectedDocId(documents[0].id);
    }
  }, [activeDocumentId, documents]);

  const handleGenerateSummary = async () => {
    const targetDocId = selectedDocId;
    if (!targetDocId) {
      showToast('Please select a reference notes document to serialize.', 'info');
      return;
    }

    setIsLoading(true);
    setSummaryData(null);

    const docName = documents.find(d => d.id === targetDocId)?.name || 'Document';

    try {
      const response = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: targetDocId }),
      });

      if (response.ok) {
        const body = await response.json();
        setSummaryData({
          documentId: targetDocId,
          shortSummary: body.shortSummary || '',
          detailedSummary: body.detailedSummary || '',
          chapters: body.chapters || [],
          keyPoints: body.keyPoints || [],
          definitions: body.definitions || [],
        });
        addXP(30); // Reward synthesis actions!
        showToast(`Summarized "${docName}" successfully!`, 'success');
      } else {
        const err = await response.json();
        showToast(err.error || 'Failed to assemble summarizing layout.', 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast('Network error generating content summaries.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyClipboard = () => {
    if (!summaryData) return;
    let textToCopy = '';
    
    if (activeSubTab === 'short') textToCopy = summaryData.shortSummary;
    else if (activeSubTab === 'detailed') textToCopy = summaryData.detailedSummary;
    else if (activeSubTab === 'chapters') textToCopy = summaryData.chapters.map(c => `Chapter: ${c.title}\n${c.content}`).join('\n\n');
    else if (activeSubTab === 'keypoints') textToCopy = summaryData.keyPoints.join('\n');
    else if (activeSubTab === 'definitions') textToCopy = summaryData.definitions.map(d => `${d.term}: ${d.definition}`).join('\n');

    navigator.clipboard.writeText(textToCopy);
    showToast('Copied section summary to clipboard!', 'success');
  };

  const handlePrintExport = () => {
    window.print();
  };

  const handleBookmarkTopic = (title: string, content: string) => {
    addBookmark({
      title: `Topics Summary: ${title}`,
      content: content,
      type: 'summary'
    });
  };

  const activeDoc = documents.find(d => d.id === selectedDocId);

  return (
    <div className="space-y-8 animate-fade-in" id="summaries-tab">
      
      {/* Tab headings */}
      <div>
        <h2 className="text-2xl font-display font-semibold">Study Summaries</h2>
        <p className="text-slate-400 text-sm mt-1">
          Distill lecture documents instantly into logical review outlines, checklists, glossaries and chapters.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side: File Selection Settings */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <h3 className="font-display font-semibold text-sm">Select Target File</h3>
            
            <div className="space-y-3">
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="w-full text-xs font-semibold py-2.5 px-3 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">-- Choose Material Unit --</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.type === 'pdf' ? '📄' : '📝'} {doc.name.slice(0, 24)}
                  </option>
                ))}
              </select>

              <button
                onClick={handleGenerateSummary}
                disabled={isLoading || !selectedDocId}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs tracking-wide shadow-md shadow-blue-500/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Summarizing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    Process Summaries
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Stats of selection */}
          {activeDoc && (
            <div className="p-5 rounded-3xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/10 space-y-2">
              <h4 className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase">Selected Unit Info</h4>
              <div className="text-xs space-y-1.5 font-medium leading-relaxed">
                <p>NAME: <span className="text-slate-500 dark:text-slate-400">{activeDoc.name}</span></p>
                <p>TYPE: <span className="text-slate-500 dark:text-slate-400 capitalize">{activeDoc.type}</span></p>
                <p>FILE SIZE: <span className="text-slate-500 dark:text-slate-400">{activeDoc.size}</span></p>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Render Result Workspace */}
        <div className="lg:col-span-3">
          
          {!summaryData ? (
            <div className="p-12 text-center border-2 border-dashed rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col items-center justify-center space-y-4 min-h-[400px]">
              {isLoading ? (
                <div className="space-y-4">
                  <div className="relative flex items-center justify-center h-16 w-16 bg-blue-500/10 text-blue-500 rounded-full mx-auto animate-spin">
                    <Sparkles className="w-8 h-8 text-amber-500 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-sm">Distilling lecture structures...</p>
                    <p className="text-xs text-slate-400">Our Gemini tutor is organizing headings, glossary items, and study outlines.</p>
                  </div>
                </div>
              ) : (
                <>
                  <FileText className="w-14 h-14 text-slate-300 dark:text-slate-800 animate-bounce" />
                  <div className="space-y-1 max-w-sm">
                    <h4 className="font-semibold text-sm">Outline Study Materials</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Select any document in your deck and click "Process Summaries." StudyMate generates chapters structures, key bullets, and term glossary directories automatically.
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-4 flex flex-col min-h-[500px]">
              
              {/* Header: Document Title & Actions */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4 bg-slate-50/50 dark:bg-slate-900/10">
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-500">
                    <FileText className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase">{activeDoc?.name}</h3>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">Summary outline dashboard active</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyClipboard}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:text-blue-500 bg-white dark:bg-slate-950"
                    title="Copy Active Tab Content"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handlePrintExport}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:text-blue-500 bg-white dark:bg-slate-950"
                    title="Print / Save PDF"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Sub-Tabs Selector */}
              <div className="px-6 flex gap-1.5 overflow-x-auto border-b border-slate-100 dark:border-slate-800">
                {(['short', 'detailed', 'chapters', 'keypoints', 'definitions'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveSubTab(tab)}
                    className={`px-4 py-3 text-xs font-semibold capitalize relative transition-all whitespace-nowrap ${
                      activeSubTab === tab 
                        ? 'text-blue-600 border-b-2 border-blue-600' 
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab === 'chapters' ? 'Chapter guide' : tab === 'keypoints' ? 'Key points' : tab + ' summary'}
                  </button>
                ))}
              </div>

              {/* Content Panel Frame */}
              <div className="flex-1 p-6 text-xs md:text-sm max-h-[420px] overflow-y-auto">
                {activeSubTab === 'short' && (
                  <div className="space-y-4 animate-fade-in line-clamp">
                    <p className="text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-350 italic font-mono bg-slate-50/50 dark:bg-slate-900/20 p-5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                      "{summaryData.shortSummary}"
                    </p>
                    <button
                      onClick={() => handleBookmarkTopic('Executive High Summary', summaryData.shortSummary)}
                      className="inline-flex items-center gap-1.5 text-[10px] font-bold font-mono text-purple-500 hover:underline"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> Save summary to reviews list
                    </button>
                  </div>
                )}

                {activeSubTab === 'detailed' && (
                  <div className="space-y-4 animate-fade-in text-slate-700 dark:text-slate-300 leading-relaxed font-sans prose dark:prose-invert">
                    <div className="whitespace-pre-line bg-slate-50/20 dark:bg-slate-900/10 p-5 rounded-2xl border">
                      {summaryData.detailedSummary}
                    </div>
                  </div>
                )}

                {activeSubTab === 'chapters' && (
                  <div className="space-y-4 animate-fade-in">
                    {summaryData.chapters.length === 0 ? (
                      <p className="text-slate-400 italic">No chapters delineated in this summaries file.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {summaryData.chapters.map((ch, i) => (
                          <div 
                            key={i}
                            className="p-4 rounded-2xl border border-slate-100 dark:border-slate-900 bg-slate-50/30 dark:bg-slate-900/30 space-y-2 flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-500 text-white text-[10px]">
                                  {i + 1}
                                </span>
                                {ch.title}
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                {ch.content}
                              </p>
                            </div>
                            <div className="pt-3 flex justify-end">
                              <button
                                onClick={() => handleBookmarkTopic(ch.title, ch.content)}
                                className="text-[10px] font-bold font-mono text-indigo-500 hover:underline flex items-center gap-1"
                              >
                                <Bookmark className="w-3 h-3" /> Save chapter info
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeSubTab === 'keypoints' && (
                  <div className="space-y-3 animate-fade-in">
                    {summaryData.keyPoints.length === 0 ? (
                      <p className="text-slate-400 italic">No critical bullets recorded.</p>
                    ) : (
                      <div className="space-y-2">
                        {summaryData.keyPoints.map((pt, i) => (
                          <div key={i} className="flex items-start gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/20 border border-slate-100 dark:border-slate-900">
                            <span className="flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full bg-blue-500/10 text-blue-500 text-[10px] font-bold font-mono">
                              {i + 1}
                            </span>
                            <p className="text-xs md:text-sm text-slate-700 dark:text-slate-350 leading-relaxed font-sans">{pt}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeSubTab === 'definitions' && (
                  <div className="space-y-4 animate-fade-in">
                    {summaryData.definitions.length === 0 ? (
                      <p className="text-slate-400 italic">No vocabulary glossary built from this study guide.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {summaryData.definitions.map((def, i) => (
                          <div 
                            key={i}
                            className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/10 space-y-1.5"
                          >
                            <h4 className="font-extrabold text-blue-600 dark:text-blue-400 text-xs font-mono tracking-tight underline">
                              {def.term}
                            </h4>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium font-sans">
                              {def.definition}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
};
