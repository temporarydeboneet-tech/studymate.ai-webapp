import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

// Set up limit for base64 file uploads
app.use(express.json({ limit: '50mb' }));

// Directories for persistent document memory
const STORAGE_DIR = path.join(process.cwd(), 'storage');
const DB_PATH = path.join(STORAGE_DIR, 'db.json');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

// In-Memory state backup synced with db.json
interface ServerDocument {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadDate: string;
  base64?: string;
  text?: string;
}

interface DBStructure {
  documents: ServerDocument[];
}

function readDb(): DBStructure {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf8');
      return JSON.parse(data) as DBStructure;
    }
  } catch (error) {
    console.error('Error reading DB path, creating blank instance', error);
  }
  return { documents: [] };
}

function writeDb(data: DBStructure) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write database file', error);
  }
}

// Lazy load Gemini API client with strict error controls for missing keys
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    throw new Error('GEMINI_API_KEY environment variable is not defined. Please add it to your Secrets or .env file before utilizing AI Study benefits.');
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

/**
 * Robust wrapper to call Gemini API with auto-retries, exponential backoff, and model fallback
 * to handle transient 503 (service unavailable) or 429 (rate limits) issues seamlessly.
 */
async function callGeminiWithRetry(
  params: {
    contents: any;
    config?: any;
    model?: string;
  },
  maxRetries = 3,
  delayMs = 1000
): Promise<any> {
  const ai = getGeminiClient();
  const primaryModel = params.model || 'gemini-3.5-flash';
  
  // Decide which models to try
  const modelsToTry = [primaryModel];
  const isStandardTextModel = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'].includes(primaryModel);
  if (isStandardTextModel) {
    if (!modelsToTry.includes('gemini-flash-latest')) {
      modelsToTry.push('gemini-flash-latest');
    }
    if (!modelsToTry.includes('gemini-3.1-flash-lite')) {
      modelsToTry.push('gemini-3.1-flash-lite');
    }
    if (!modelsToTry.includes('gemini-3.5-flash')) {
      modelsToTry.push('gemini-3.5-flash');
    }
  }

  let lastError: any = null;

  for (const modelName of modelsToTry) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[Gemini API] Querying model ${modelName} - attempt ${attempt}/${maxRetries}...`);
        const response = await ai.models.generateContent({
          ...params,
          model: modelName,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        console.warn(`[Gemini API Warning] Model ${modelName} on attempt ${attempt} failed with error:`, err.message || err);
        
        if (attempt < maxRetries) {
          // Exponential backoff
          const backtrackTime = delayMs * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, backtrackTime));
        }
      }
    }
  }

  throw lastError || new Error('Generate content failed across all models and retry attempts.');
}

/**
 * REST ENDPOINTS FOR UPLOADED STUDY MATERIALS
 */

// List available study materials
app.get('/api/documents', (req, res) => {
  const db = readDb();
  // Return documents without heavy binary fields to avoid payload bloating
  const metadataList = db.documents.map(doc => ({
    id: doc.id,
    name: doc.name,
    type: doc.type,
    size: doc.size,
    uploadDate: doc.uploadDate,
    textLength: doc.text?.length || 0,
    hasContent: !!(doc.base64 || doc.text)
  }));
  res.json(metadataList);
});

// Upload a document as base64 or plaintext
app.post('/api/documents/upload', (req, res) => {
  try {
    const { id, name, type, size, base64, text, uploadDate } = req.body;
    if (!id || !name || !type) {
      res.status(400).json({ error: 'Missing necessary file details (id, name, type).' });
      return;
    }

    const db = readDb();
    
    // Save to server database
    const newDoc: ServerDocument = {
      id,
      name,
      type,
      size,
      uploadDate: uploadDate || new Date().toISOString().split('T')[0],
      base64,
      text
    };

    // If text file, decode base64 if not already text
    if ((type === 'txt' || type === 'notes') && base64 && !text) {
      newDoc.text = Buffer.from(base64, 'base64').toString('utf-8');
    }

    // Deduplicate or append
    const existingIndex = db.documents.findIndex(d => d.id === id);
    if (existingIndex >= 0) {
      db.documents[existingIndex] = newDoc;
    } else {
      db.documents.push(newDoc);
    }

    writeDb(db);
    res.json({ success: true, message: 'Document integrated successfully', documentId: id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete document from storage
app.delete('/api/documents/:id', (req, res) => {
  try {
    const docId = req.params.id;
    const db = readDb();
    const updatedCount = db.documents.length;
    db.documents = db.documents.filter(d => d.id !== docId);
    
    if (db.documents.length === updatedCount) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    
    writeDb(db);
    res.json({ success: true, message: 'Document deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * AI CORE STUDY CAPABILITIES VIA GEMINI API
 */

// Helper to bundle document content to Gemini inputs
function getDocumentPart(doc: ServerDocument): any {
  if (doc.type === 'pdf' && doc.base64) {
    return {
      inlineData: {
        mimeType: 'application/pdf',
        data: doc.base64,
      },
    };
  }
  
  // Text content fallback
  const textBody = doc.text || (doc.base64 ? Buffer.from(doc.base64, 'base64').toString('utf-8') : '');
  return {
    text: `=== DOCUMENT: ${doc.name} ===\n${textBody}\n=== END OF DOCUMENT ===\n`,
  };
}

// 1. DYNAMIC CHAT WITH NOTES & MANDATORY CITATIONS
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { message, history, documentId } = req.body;
    if (!message) {
      res.status(400).json({ error: 'Question message is required.' });
      return;
    }

    const ai = getGeminiClient();
    const db = readDb();
    
    let contents: any[] = [];
    let systemInstruction = `You are StudyMate AI, an expert, encouraging, and highly professional student tutor. 
Your core objective is to explain academic topics step-by-step and keep answers clear, rigorous, and highly contextual.
If documents are provided, answer using context from those documents. If the answers cannot be inferred from the documents, use your vast academic knowledge but note briefly where appropriate that this is drawn from external general knowledge.
You MUST output your response in JSON matching this interface:
{
  "text": "Your complete Markdown formatted answer containing step-by-step guidance",
  "citations": [
    { "text": "Specific assertion or quote from the reference notes", "source": "Document name or section title reference" }
  ]
}
Always answer in this strict JSON structure. Avoid plain text wrapped in other wrappers. Use the "text" property for the rich explanation.`;

    // Retrieve active document
    if (documentId) {
      const activeDoc = db.documents.find(d => d.id === documentId);
      if (activeDoc) {
        contents.push(getDocumentPart(activeDoc));
      }
    } else if (db.documents.length > 0) {
      // If no doc specified, append text contexts of all text files to help the chat
      let textsContext = "Here is the context of all uploaded reference notes files:\n";
      db.documents.forEach(doc => {
        if (doc.type !== 'pdf' && doc.text) {
          textsContext += `\n[Notes file: ${doc.name}]\n${doc.text}\n`;
        }
      });
      contents.push({ text: textsContext });
    }

    // Add chat histories
    if (history && Array.isArray(history)) {
      history.slice(-6).forEach(h => {
        contents.push({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: typeof h.text === 'string' ? h.text : JSON.stringify(h.text) }]
        });
      });
    }

    // Append standard user query
    contents.push({ text: `Question to solve: ${message}` });

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const output = response.text;
    res.json(JSON.parse(output || '{}'));
  } catch (error: any) {
    console.error('Chat AI failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. STUDY SUMMARIZATION
app.post('/api/gemini/summarize', async (req, res) => {
  try {
    const { documentId } = req.body;
    if (!documentId) {
      res.status(400).json({ error: 'Document ID is required.' });
      return;
    }

    const db = readDb();
    const doc = db.documents.find(d => d.id === documentId);
    if (!doc) {
      res.status(404).json({ error: 'Document not found in workspace database.' });
      return;
    }

    const ai = getGeminiClient();
    const contents: any[] = [getDocumentPart(doc)];
    contents.push({ text: 'Generate summaries, core logical lessons, key stats, and standard definitions.' });

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: `You are an expert content synthesist. Generate study summaries based on the uploaded materials.
You MUST output your response in JSON format matching this exact TypeScript structure:
{
  "shortSummary": "A concise high-level visual summary of 2-3 sentences.",
  "detailedSummary": "A extensive, comprehensive structured absolute summary in Markdown format, reviewing all topics and findings.",
  "chapters": [
    { "title": "Logical Chapter/Section Title", "content": "Detailed overview and sub-points for this chapter" }
  ],
  "keyPoints": [
    "Critically important insight, rule, or takeaway item 1",
    "takeaway item 2"
  ],
  "definitions": [
    { "term": "Academic Concept/Term", "definition": "Clear concise diagnostic definition" }
  ]
}
Maintain academic precision. Avoid any text outside the JSON boundaries.`,
        responseMimeType: 'application/json',
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Summarizing AI failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 3. QUIZ GENERATOR
app.post('/api/gemini/quiz', async (req, res) => {
  try {
    const { documentId, difficulty, customTopic } = req.body;
    const db = readDb();
    const ai = getGeminiClient();

    let contents: any[] = [];
    if (documentId) {
      const doc = db.documents.find(d => d.id === documentId);
      if (doc) {
        contents.push(getDocumentPart(doc));
      }
    }

    const diff = difficulty || 'medium';
    let prompt = `Generate a high-quality study quiz. Difficulty set to: ${diff.toUpperCase()}.`;
    if (customTopic) {
      prompt += ` Focus specifically on learning: "${customTopic}".`;
    }

    contents.push({ text: prompt });

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: `You are StudyMate's premier Assessment Engineer. Your goal is to design quizzes to test student comprehension.
Create exactly 8 high-quality issues of different styles:
- Multiple Choice Questions (mcq) (Exactly 4 choices)
- True / False (tf)
- Fill in the Blanks (blank)
- Short Answer Questions (short) (Explain responses in 1-2 lines)

You MUST respond strictly in JSON matching this structure:
{
  "title": "Comprehensive Quiz on " + topics covered,
  "questions": [
    {
      "id": "q1",
      "type": "mcq", 
      "question": "What is ...?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "The exact correct option string",
      "explanation": "Clear explanation of why this answer is correct."
    },
    {
      "id": "q2",
      "type": "tf",
      "question": "True or False: ...",
      "options": ["True", "False"],
      "correctAnswer": "True",
      "explanation": "Conceptual scientific rationale"
    },
    {
      "id": "q3",
      "type": "blank",
      "question": "The powerhouse of the cell is the ______.",
      "correctAnswer": "mitochondria",
      "explanation": "Brief description of organelles"
    },
    {
      "id": "q4",
      "type": "short",
      "question": "How do plants make food?",
      "correctAnswer": "Plants convert light energy from the sun into food through a process called photosynthesis.",
      "explanation": "Breakdown of the photosynthetic light reactions"
    }
  ]
}
Ensure questions accurately test the student on the selected difficulty level (${diff}). Return ONLY legitimate JSON.`,
        responseMimeType: 'application/json',
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Quiz generation failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 4. EXAM PREPARATION CONCEPTS & CHEAT SHEET
app.post('/api/gemini/examprep', async (req, res) => {
  try {
    const { documentId, examDate, targetGrade } = req.body;
    const db = readDb();
    const ai = getGeminiClient();

    let contents: any[] = [];
    if (documentId) {
      const doc = db.documents.find(d => d.id === documentId);
      if (doc) {
        contents.push(getDocumentPart(doc));
      }
    } else if (db.documents.length > 0) {
      // Consolidate context from up to 3 major documents
      db.documents.slice(0, 3).forEach(doc => {
        contents.push(getDocumentPart(doc));
      });
    }

    contents.push({
      text: `Prepare study materials for exam on ${examDate || 'upcoming evaluation'}, target level: ${targetGrade || 'A+'}`
    });

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: `You are an elite academic professor preparing students for standard finals and high-stakes tests.
Generate detailed exam revision files including cheat-sheet summaries, mathematical formulas/definitions, revision highlights, and critical practice prompts.
You MUST output your response in JSON format matching this exact schema:
{
  "importantQuestions": [
    {
      "question": "Highly anticipated exam question",
      "answerOutline": "Step-by-step outline of points to write in order to earn full credits.",
      "weight": "e.g., 5 Marks or 15% Weight"
    }
  ],
  "revisionNotes": [
    "revision note point containing critical review summary 1",
    "revision note point 2"
  ],
  "cheatSheet": "A dense Markdown-formatted cheat-sheet covering summary, vital context, acronyms, and shortcuts.",
  "formulas": [
    "E = mc² (Einstein's Energy-mass equivalence)",
    "Concept: Term and its primary law"
  ]
}
Avoid blank pages. Format text with standard academic formulas.`,
        responseMimeType: 'application/json',
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Exam preparation generator failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 5. FLASHCARD GENERATOR
app.post('/api/gemini/flashcards', async (req, res) => {
  try {
    const { documentId, topic, count } = req.body;
    const db = readDb();
    const ai = getGeminiClient();

    let contents: any[] = [];
    if (documentId) {
      const doc = db.documents.find(d => d.id === documentId);
      if (doc) {
        contents.push(getDocumentPart(doc));
      }
    }

    let searchPrompt = `Generate a set of educational flashcards.`;
    if (topic) {
      searchPrompt += ` Focus on the theme: ${topic}.`;
    }
    contents.push({ text: searchPrompt });

    const cardCount = count || 10;

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: `You are a modern spaced-repetition coach. Generate a set of exactly ${cardCount} active-recall flashcard pairs.
Each flashcard consists of a front (concise, interesting, targeted question or prompt) and a back (clear, informative, and detailed key summary answer).
You MUST respond strictly in JSON matching this structure:
{
  "flashcards": [
    { "question": "What is the primary role of tRNA in translation?", "answer": "To deliver corresponding amino acids to the ribosome based on codon sequences." }
  ]
}
Do not return any introductory remarks.`,
        responseMimeType: 'application/json',
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Flashcard AI failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 6. PERSONALIZED STUDY PLANNER
app.post('/api/gemini/planner', async (req, res) => {
  try {
    const { examDate, subjects, availableHours } = req.body;
    if (!examDate || !subjects) {
      res.status(400).json({ error: 'Exam date and subjects are required for scheduling' });
      return;
    }

    const ai = getGeminiClient();
    const subjectsList = Array.isArray(subjects) ? subjects.join(', ') : subjects;

    const promptText = `I have an upcoming exam on ${examDate}. 
Subjects to master: ${subjectsList}. 
I can dedicate ${availableHours || 4} hours of study time daily. 
Create a detailed, balanced, day-by-day revision roadmap showing exact topics, times and study goals.`;

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: promptText,
      config: {
        systemInstruction: `You are StudyMate's strategic academic planner.
Generate a structured day-by-day review roadmap scheduling exam subjects fairly according to the exam date constraints.
Assume a 7-day logical schedule, or a block of standard study daily shifts.
You MUST respond strictly with a JSON object matching this structure:
{
  "schedule": [
    {
      "day": "Day 1 (or Day & Date)",
      "subject": "Subject scheduled",
      "topic": "Specific Topic or Chapter",
      "timeAllocated": "e.g., 2 Hours",
      "tasks": [
        "Task 1: Read introduction materials",
        "Task 2: Practice active review questions"
      ]
    }
  ]
}
Avoid generic schedule plans. Distribute materials naturally depending on the selected study hour limitations.`,
        responseMimeType: 'application/json',
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Study planner AI failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 7. STEP-BY-STEP DOUBT SOLVER
app.post('/api/gemini/doubt', async (req, res) => {
  try {
    const { question, difficulty } = req.body;
    if (!question) {
      res.status(400).json({ error: 'Question is required for resolution.' });
      return;
    }

    const ai = getGeminiClient();
    const diff = difficulty || 'medium';

    const promptText = `Solve my specific doubt: "${question}". Level of complexity requested for student explanation: ${diff}`;

    const response = await callGeminiWithRetry({
      model: 'gemini-3.5-flash',
      contents: promptText,
      config: {
        systemInstruction: `You are the Doubt Solver. Your goal is to dismantle complex technical questions into highly educational answers.
Address the question with three distinct conceptual layers matching the difficulty level requested:
1. Basic Explanation: High-level intuitive simple analogy for absolute beginners.
2. Detailed Explanation: In-depth technical step-by-step rigorous review.
3. Real-life Example: Real-world, concrete physical analogy or illustration of the concept in action.

You MUST respond strictly with a JSON object matching this structure:
{
  "question": "User query restated",
  "basic": "Basic, easy-to-digest visualization",
  "detailed": "Detailed step-by-step scientific or academic explanation in Markdown",
  "example": "Vivid concrete real-world case study or analogy"
}
Ensure top academic design and formatting.`,
        responseMimeType: 'application/json',
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Doubt solver AI failure:', error);
    res.status(500).json({ error: error.message });
  }
});

// 8. TEXT TO SPEECH (TTS) BONUS FEATURE USING GEMINI TTS API
app.post('/api/speech', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim() === '') {
      res.status(400).json({ error: 'Text content to speak is required.' });
      return;
    }

    // Clean Markdown markers or other heavy symbols before speech for optimal audibility
    const cleanText = text
      .slice(0, 300) // Truncate speech query to avoid heavy latency
      .replace(/[*_#`~]/g, '') 
      .trim();

    const ai = getGeminiClient();
    const response = await callGeminiWithRetry({
      model: 'gemini-3.1-flash-tts-preview',
      contents: [{ parts: [{ text: `Read with absolute academic clarity and steady pacing: ${cleanText}` }] }],
      config: {
        // Specify string or Modality array as requested by the TTS skill
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    // Access base64 audio data from parts
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({ audioData: base64Audio });
    } else {
      res.status(500).json({ error: 'Failed to extract generated speech waveforms from Gemini Response.' });
    }
  } catch (error: any) {
    console.error('Speech synthesis AI failure:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * INTEGRATE VITE FOR FULL-STACK CONVENIENCE
 */
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Vite middleware for lightning dev speeds
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static compiled assets in production containers
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyMate AI Server initialized successfully on http://localhost:${PORT}`);
  });
}

startServer();
