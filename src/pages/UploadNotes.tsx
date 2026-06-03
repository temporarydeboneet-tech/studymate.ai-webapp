import React, { useState, useRef } from 'react';
import { useStudy } from '../context/StudyContext';
import { 
  UploadCloud, FileText, Trash2, Plus, 
  HelpCircle, ChevronRight, CheckCircle, FilePlus
} from 'lucide-react';

export const UploadNotes: React.FC = () => {
  const { documents, addDocument, deleteDocument, isLoadingDocs, activeDocumentId, setActiveDocumentId } = useStudy();
  
  // States for text paste
  const [pastedTitle, setPastedTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [isPasting, setIsPasting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(false);
  
  // Drag & drop state
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag over handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const processFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result?.toString().split(',')[1] || '';
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelection = async (file: File) => {
    const fileType = file.name.substring(file.name.lastIndexOf('.') + 1).toLowerCase();
    
    // Size check
    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > 15) {
      alert("Material files must be under 15MB to prevent memory timeouts.");
      return;
    }

    setUploadProgress(true);
    try {
      if (fileType === 'pdf') {
        const base64 = await processFileToBase64(file);
        await addDocument({
          name: file.name,
          type: 'pdf',
          size: `${sizeInMB.toFixed(2)} MB`,
          base64: base64
        });
      } else if (fileType === 'txt' || fileType === 'md') {
        const text = await file.text();
        const base64 = btoa(unescape(encodeURIComponent(text)));
        await addDocument({
          name: file.name,
          type: 'txt',
          size: `${(file.size / 1024).toFixed(1)} KB`,
          text: text,
          base64: base64
        });
      } else {
        // Fallback or read as text
        const text = await file.text();
        const base64 = btoa(unescape(encodeURIComponent(text)));
        await addDocument({
          name: file.name,
          type: fileType || 'txt',
          size: `${(file.size / 1024).toFixed(1)} KB`,
          text: text,
          base64: base64
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setUploadProgress(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTextPasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedTitle.trim() || !pastedText.trim()) return;

    setUploadProgress(true);
    try {
      const charCount = pastedText.length;
      const calcSize = `${(charCount / 1024).toFixed(1)} KB`;
      const base64 = btoa(unescape(encodeURIComponent(pastedText)));

      await addDocument({
        name: pastedTitle.trim() + '.notes',
        type: 'notes',
        size: calcSize,
        text: pastedText,
        base64: base64
      });

      setPastedTitle('');
      setPastedText('');
      setIsPasting(false);
    } catch (e) {
      console.error(e);
    } finally {
      setUploadProgress(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in" id="upload-notes-tab">
      
      {/* Page description */}
      <div>
        <h2 className="text-2xl font-display font-semibold">Course Study Vault</h2>
        <p className="text-slate-400 text-sm mt-1">
          Upload textbook PDF units, course slides, lecture briefs, or MD/TXT documents. Our system extracts text context natively using Gemini.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Area - Upload Options (Files, Paster) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main Upload Box */}
          <div 
            className={`relative p-8 rounded-3xl border-2 border-dashed text-center transition-all ${
              dragActive 
                ? 'border-blue-500 bg-blue-50/10 dark:bg-blue-950/20 shadow-lg' 
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-blue-500/30'
            }`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            id="drag-and-drop-target"
          >
            <input 
              ref={fileInputRef}
              type="file" 
              accept=".pdf,.txt,.md,.docx,.pptx"
              className="hidden" 
              onChange={handleFileChange}
            />

            <div className="flex flex-col items-center justify-center space-y-4 max-w-sm mx-auto">
              <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500">
                <UploadCloud className="w-8 h-8 animate-pulse" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-sm">Drag and drop file here, or click to find</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Support text notes, book pages (.TXT, .MD), and textbook study chapters (.PDF) up to 15MB.
                </p>
              </div>
              
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadProgress}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition duration-200 shadow-sm disabled:opacity-50"
              >
                Browse device files
              </button>
            </div>
          </div>

          {/* Manual Copy-Paste Form */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FilePlus className="w-5 h-5 text-indigo-500" />
                <h3 className="font-display font-semibold text-sm md:text-base">Quick Copy-Paste Notes</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPasting(!isPasting)}
                className="text-xs font-semibold text-blue-500 border border-blue-500/20 px-3 py-1 rounded-lg hover:bg-blue-50/30"
              >
                {isPasting ? 'Minimize paste box' : 'Open notes editor'}
              </button>
            </div>

            {isPasting && (
              <form onSubmit={handleTextPasteSubmit} className="space-y-4 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Document study title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Biology Lab 3 - Cellular Mitochondria Study"
                    value={pastedTitle}
                    onChange={(e) => setPastedTitle(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">Material notes text content</label>
                  <textarea
                    required
                    rows={6}
                    placeholder="Paste textbook definitions, lecture slides text, book transcriptions or lists here..."
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
                  />
                </div>
                <button
                  type="submit"
                  disabled={uploadProgress}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 font-semibold text-xs text-white transition duration-200 shadow-sm"
                >
                  {uploadProgress ? 'Processing materials...' : 'Incorporate notes into library +'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Area - Active Materials Directory */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <div className="border-b pb-3 dark:border-slate-800">
              <h3 className="font-display font-semibold text-sm md:text-base">Active Study Deck ({documents.length})</h3>
              <p className="text-[11px] text-slate-400">Click folders to focus learning widgets</p>
            </div>

            {documents.length === 0 ? (
              <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
                <FileText className="w-12 h-12 text-slate-350 dark:text-slate-800 animate-pulse" />
                <p className="text-xs italic font-medium">Study vault is currently empty</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {documents.map((doc) => {
                  const isActive = activeDocumentId === doc.id;
                  return (
                    <div 
                      key={doc.id}
                      className={`relative p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 group ${
                        isActive 
                          ? 'border-blue-600 bg-blue-50/10 dark:bg-blue-950/20' 
                          : 'border-slate-100 dark:border-slate-900 bg-slate-55/30 dark:bg-slate-900/30'
                      }`}
                    >
                      <button
                        onClick={() => setActiveDocumentId(isActive ? null : doc.id)}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`flex items-center justify-center w-8 h-8 rounded-lg ${
                            isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-900 text-slate-400'
                          }`}>
                            {doc.type === 'pdf' ? '📄' : '📝'}
                          </span>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight truncate max-w-[150px]">
                              {doc.name}
                            </h4>
                            <p className="text-[9px] text-slate-400 font-mono uppercase tracking-wider mt-0.5">{doc.type} • {doc.size}</p>
                          </div>
                        </div>
                      </button>
                      
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isActive && (
                          <span className="flex h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-ping" />
                        )}
                        <button
                          onClick={() => deleteDocument(doc.id)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-rose-500 dark:hover:border-rose-500 hover:text-rose-600 transition-colors bg-white dark:bg-slate-950"
                          title="Delete material"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
