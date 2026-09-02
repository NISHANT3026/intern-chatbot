import { Message } from '../types';

/**
 * IMPORTANT NOTE ABOUT API KEYS & ARCHITECTURE:
 * We do not put the raw API key like "YOUR_GEMINI_API_KEY" in the React frontend!
 * Exposing your key in the browser is a major security risk.
 * 
 * Instead, we use a full-stack architecture:
 * 1. AI Studio injects your API key into the Express backend securely (process.env.GEMINI_API_KEY).
 * 2. You configure this by pasting your key in the AI Studio Secrets panel.
 * 3. This frontend client simply asks our own backend to talk to Gemini.
 * 
 * FLOW (User Input -> API Call -> Response):
 * - The React UI calls `sendMessage`, passing the full chat history and system persona.
 * - This function makes an HTTP POST request to our local Express server (`/api/chat`).
 * - The Express server securely attaches the API key and forwards the request to the Google Gen AI API.
 * - The backend receives the model's text response and sends it back to us.
 * - We return the text to `App.tsx` which updates the UI state.
 */

export async function sendMessage(history: Message[], systemInstruction: string): Promise<string> {
  // We send a POST request to our Express backend which is running on the same port
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    // We pass the entire conversation history in the body.
    // Why resend everything? LLMs like Gemini are fundamentally stateless API endpoints.
    // They don't remember previous turns, so we have to provide the full context every time.
    body: JSON.stringify({ history, systemInstruction }),
  });

  if (!response.ok) {
    // Attempt to parse the specific error message sent by the Express backend
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch from backend (Status: ${response.status})`);
  }

  const data = await response.json();
  
  // Return the text response that our Express backend sent back
  return data.response;
}
