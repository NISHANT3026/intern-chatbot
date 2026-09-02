import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables from .env file (if present)
dotenv.config();

// We'll initialize the Gemini client here.
// In the next step, we will use it for the actual chat implementation.
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("⚠️ Warning: GEMINI_API_KEY is not set in the environment. API calls will fail.");
}
const ai = new GoogleGenAI({ apiKey: apiKey || 'MISSING_KEY' });

async function startServer() {
  const app = express();
  const PORT = 3000; // Important: Cloud Run/AI Studio expects port 3000

  // Middleware to parse incoming JSON request bodies
  app.use(express.json());

  // Basic health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Our chat API endpoint - Receives the full conversation history and calls Gemini
  app.post('/api/chat', async (req, res): Promise<any> => {
    try {
      const { history, systemInstruction } = req.body;
      
      // Validation: Ensure history is provided and is an array
      if (!history || !Array.isArray(history)) {
        return res.status(400).json({ error: "Invalid request payload: 'history' must be an array." });
      }

      // Map our simple { role, content } history into the format expected by the Gemini API
      // The SDK expects: { role: 'user' | 'model', parts: [{ text: '...' }] }
      const contents = history.map((msg: any) => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      }));

      // Call the Gemini API with a retry mechanism for 503 (High Demand) errors
      let response;
      let maxRetries = 3;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: contents,
            config: {
              // The systemInstruction sets the persona or behavior rules for the model.
              // We pass it to the API here if provided by the client.
              systemInstruction: systemInstruction || undefined,
            }
          });
          break; // Success! Exit the retry loop
        } catch (error: any) {
          const isUnavailable = error?.message?.includes("503") || error?.status === 503 || error?.message?.includes("UNAVAILABLE") || error?.message?.includes("high demand");
          
          if (isUnavailable && attempt < maxRetries) {
            console.warn(`[Attempt ${attempt}/${maxRetries}] Gemini API is experiencing high demand. Retrying in ${attempt * 2} seconds...`);
            // Exponential backoff: Wait 2s, then 4s, etc.
            await new Promise(resolve => setTimeout(resolve, attempt * 2000));
          } else {
            throw error; // If it's not a 503 or we ran out of retries, bubble the error out to the main catch block
          }
        }
      }

      // Send the model's text response back to the React frontend
      res.json({ 
        response: response?.text 
      });
    } catch (error: any) {
      console.error("Chat API Error Details:", error);
      res.status(500).json({ 
        error: error.message || "An unexpected error occurred while communicating with Gemini." 
      });
    }
  });

  // --- Vite Middleware Setup ---
  // In development mode, Vite processes our React code on the fly.
  // In production, we just serve the pre-built files from the 'dist' folder.
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa', // Single Page Application
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for any unhandled routes (client-side routing fallback)
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
