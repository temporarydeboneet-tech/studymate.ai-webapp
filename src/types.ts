/**
 * StudyMate AI Shared Types
 * TypeScript interfaces and enums for the student-centric workspace
 */

export interface AppDocument {
  id: string;
  name: string;
  type: string; // 'pdf' | 'txt' | 'docx' | 'ppt' | 'notes'
  size: string;
  uploadDate: string;
  textLength?: number;
  extractedText?: string;
  isProcessing?: boolean;
}

export type MessageRole = 'user' | 'assistant';

export interface Citation {
  text: string;
  source: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: string;
  citations?: Citation[];
  audioData?: string; // Optional TTS base64 audio
}

export interface ChapterSummary {
  title: string;
  content: string;
}

export interface TermDefinition {
  term: string;
  definition: string;
}

export interface DocumentSummary {
  documentId: string;
  shortSummary: string;
  detailedSummary: string;
  chapters: ChapterSummary[];
  keyPoints: string[];
  definitions: TermDefinition[];
}

export type QuizType = 'mcq' | 'tf' | 'blank' | 'short';

export interface QuizQuestion {
  id: string;
  type: QuizType;
  question: string;
  options?: string[]; // MCQs only
  correctAnswer: string;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  documentId?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuizQuestion[];
  userAnswers?: Record<string, string>; // Maps query id to student answer
  score?: number;
  completed: boolean;
  date: string;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  documentId?: string;
  mastered?: boolean;
}

export interface StudyScheduleDay {
  day: string;
  subject: string;
  topic: string;
  timeAllocated: string;
  tasks: string[];
}

export interface StudyPlan {
  id: string;
  examDate: string;
  subjects: string[];
  availableHours: number;
  schedule: StudyScheduleDay[];
  createdDate: string;
}

export interface DoubtExplanation {
  question: string;
  basic: string;
  detailed: string;
  example: string;
}

export interface ExamPrepPayload {
  importantQuestions: { question: string; answerOutline: string; weight: string }[];
  revisionNotes: string[];
  cheatSheet: string;
  formulas: string[];
}

export interface Bookmark {
  id: string;
  title: string;
  content: string;
  type: 'summary' | 'qna' | 'examprep' | 'doubt';
  date: string;
}

export interface StudentProfile {
  name: string;
  streak: number;
  totalXP: number;
  currentLevel: number;
  lastActiveDate: string;
  bookmarks: Bookmark[];
}

export interface SavedState {
  documents: AppDocument[];
  currentChatId?: string;
  quizHistory: Quiz[];
  flashcards: Flashcard[];
  activeStudyPlan?: StudyPlan;
  profile: StudentProfile;
}
