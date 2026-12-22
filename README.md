[Try the browser demo](https://nishant3026.github.io/intern-chatbot/) · The demo uses scripted replies. To use Gemini, run the server with your own environment configuration.

# Intern Chatbot

This project is an internship demonstration of a full-stack, AI-powered conversational application using React and the Google Gemini API. It showcases clean architecture, modern UI design, and stateless LLM interaction patterns.

## Features

- **Full-Stack Architecture**: Uses an Express backend to securely proxy Gemini API requests, keeping the API key completely hidden from the client browser.
- **Conversational Memory**: Automatically manages and resends the full conversation history to Gemini, allowing the model to "remember" context over multiple turns.
- **Persistent Conversation History**: Features a clean sidebar listing all past conversations, stored directly in the browser's `localStorage`. You can switch between multiple chats, create new ones, or delete them.
- **Export & Import Chats**: Easily backup or share your conversations by exporting them as JSON files, and importing them back into the sidebar at any time.
- **Dynamic Persona Settings**: Includes an editable System Instruction panel that fundamentally alters the model's tone, rules, and behavior on the fly.
- **Modern "Frosted Glass" UI**: Features a polished UI with a light/dark mode toggle, bouncy typing indicators, and smooth scrolling.
- **Rich Text Rendering**: Uses Markdown to format the bot's responses (bold text, bulleted lists, and code blocks), complete with message timestamps and copy-to-clipboard functionality.

## Setup Instructions

### 1. Install Dependencies
Ensure you have Node.js installed, then run the following command in the project root:
```bash
npm install
```

### 2. Configure the Gemini API Key
For security reasons, your API key should never be committed to source control or hardcoded in the frontend.
1. Create a `.env` file in the root directory (you can copy `.env.example`).
2. Add your Gemini API key:
```env
GEMINI_API_KEY="YOUR_ACTUAL_GEMINI_API_KEY"
```
*(Note: If you are running this in Google AI Studio, you configure this via the Secrets panel in the UI, which automatically injects it at runtime.)*

### 3. Run the App Locally
Start the development server using:
```bash
npm run dev
```
This will start both the Express backend and the Vite React frontend concurrently.

## How it Works

### Conversation Memory & Persistence
The chat history is stored in the React frontend's state. When a user types a new message, it is appended to the active conversation, updating the UI immediately. 

To provide **persistence**, the array of all conversations is automatically synced to the browser's `localStorage` every time a message is sent, a new chat is created, or a chat is deleted. 
- *Note on Local Storage*: Because chats are stored in the browser, clearing your site data or switching to a different device will start you with a clean slate.

### Why We Resend the Full History
Large Language Models (LLMs) like Gemini are natively **stateless** API endpoints. When you make an API request, the model has no innate memory of the previous messages you sent 5 seconds ago. To achieve a fluid, multi-turn conversation where the bot remembers your name or earlier context, the client must act as the source of truth, sending the *entire* historical array of user and model messages back to the server with every new prompt.

### How the System Prompt Changes Behavior
The system prompt (or System Instruction) acts as a high-priority set of foundational rules for the model. Unlike a normal user message, which the model simply replies to, the system instruction tells the model *how* to behave (e.g., "You are a grumpy pirate" or "You answer only in code"). We pass this prompt via the `@google/genai` SDK's `systemInstruction` field (inside the `config` object) to enforce a consistent persona across the whole chat session.

## Known Limitations & Future Work
- **Server-Side Storage**: Currently, persistence relies on `localStorage`. Future work could integrate a cloud database like Firebase Firestore or PostgreSQL for cross-device syncing.
- **No File Uploads**: The chat currently only supports text. Integrating Gemini's multimodal capabilities (images, PDFs) would expand its utility.
