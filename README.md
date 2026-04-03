# Meet AI Agent

This is a Chrome Extension that adds an AI assistant directly into your Google Meet calls. It reads the live captions and lets you ask questions about the meeting in real-time.

### Features
- **Live Context**: Reads what's being said and uses it to answer your questions.
- **Clean UI**: A simple chat bubble that you can minimize whenever you want.
- **Glassmorphism**: Looks good and follows modern design.

### How to Install
1.  Download or clone this folder.
2.  Open Chrome and go to `chrome://extensions`.
3.  Enable **Developer mode** (top right).
4.  Click **Load unpacked** and select this folder.

### Usage
- Start or join a Google Meet call.
- **Important**: You MUST turn on **Captions** in Google Meet for the AI to hear the conversation.
- The AI bubble will appear in the bottom right corner.
- Type your question and hit enter.

### How it works
The extension uses a `MutationObserver` to watch the Google Meet caption elements. It then sends the text to an n8n webhook which connects to an LLM (Claude/GPT) to generate responses.
