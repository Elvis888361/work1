# TECH*3500 SESMag Final Project - Submission Guide

## Project: Fee SESMag Agent

### What Was Built

This project implements an AI agent that mimics **Fee**, a fictional SESMag character, using:
- **Frontend**: Next.js 14 with React and TypeScript
- **Styling**: Tailwind CSS (responsive design)
- **Database**: SQLite with better-sqlite3
- **AI Integration**: OpenAI GPT-4o or Google Gemini 1.5 Pro
- **PDF Processing**: pdf-parse library

---

## Submission Checklist

### 1. Screenshots Required (for PDF submission)

Take screenshots of the following:

#### a) Desktop View - Home Screen
- Open http://localhost:3000
- Show the welcome screen with Fee persona info and PDF upload area

#### b) Desktop View - Chat Interface
- Upload a PDF document
- Chat with Fee about SESMag review
- Show messages and responses

#### c) Mobile View - Chat Interface
- Use browser dev tools (F12) and toggle device toolbar
- Select a mobile device (iPhone 12 Pro or similar)
- Take screenshot showing responsive design

#### d) Mobile View - Sidebar Navigation
- Click the hamburger menu (mobile view)
- Show the conversation history sidebar

#### e) Database Connection Test (Terminal)
Run this command in VS Code terminal:
```bash
cd fee-sesmag-agent
node -e "const Database = require('better-sqlite3'); const db = new Database('./fee_sesmag.db'); console.log('Database connected!'); console.log(db.pragma('table_info(conversations)')); db.close();"
```
Take screenshot showing successful connection and table schema.

#### f) Application Running
Show terminal with `npm run dev` running successfully.

---

## Steps to Submit

### Step 1: Configure API Keys

1. Copy the example environment file:
```bash
cp .env.local.example .env.local
```

2. Edit `.env.local` and add your API key:
```
OPENAI_API_KEY=your_openai_api_key_here
# OR
GEMINI_API_KEY=your_gemini_api_key_here
```

**Get API Keys:**
- OpenAI: https://platform.openai.com/api-keys
- Google Gemini: https://makersuite.google.com/app/apikey

### Step 2: Run the Application

```bash
cd fee-sesmag-agent
npm run dev
```

Open http://localhost:3000 in your browser.

### Step 3: Test the Application

1. **Upload a PDF**: Click the upload area or drag-and-drop a PDF file
2. **Chat with Fee**: Ask questions about SESMag or request a review
3. **Check History**: View conversation history in the sidebar
4. **Test Responsive**: Resize browser or use mobile view in dev tools

### Step 4: Take Screenshots

Follow the screenshot checklist above and compile into a single PDF.

### Step 5: Push to GitHub

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Create initial commit
git commit -m "Fee SESMag Agent - TECH*3500 Final Project"

# Add your GitHub repository
git remote add origin https://github.com/YOUR_USERNAME/fee-sesmag-agent.git

# Push to GitHub
git push -u origin main
```

### Step 6: Create ZIP File

```bash
# From the project parent directory
zip -r fee-sesmag-agent.zip fee-sesmag-agent -x "fee-sesmag-agent/node_modules/*" -x "fee-sesmag-agent/.next/*" -x "fee-sesmag-agent/*.db*" -x "fee-sesmag-agent/uploads/*"
```

### Step 7: Submit

Submit the following:
1. **PDF file** with all screenshots
2. **ZIP file** with source code
3. **GitHub repository URL**

---

## Project Structure

```
fee-sesmag-agent/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts       # Chat API endpoint
│   │   │   ├── upload/route.ts     # File upload endpoint
│   │   │   └── history/route.ts    # Conversation history API
│   │   ├── globals.css             # Global styles with Tailwind
│   │   ├── layout.tsx              # Root layout with metadata
│   │   └── page.tsx                # Main page (renders Chat)
│   ├── components/
│   │   ├── Chat.tsx                # Main chat component
│   │   ├── ChatMessage.tsx         # Message bubble component
│   │   ├── FileUpload.tsx          # PDF upload component
│   │   └── ConversationHistory.tsx # Sidebar with history
│   └── lib/
│       ├── ai-client.ts            # OpenAI/Gemini integration
│       ├── database.ts             # SQLite database functions
│       └── fee-persona.ts          # Fee persona & SESMag knowledge
├── uploads/                        # Uploaded PDF files
├── .env.local.example              # Environment template
├── .gitignore                      # Git ignore rules
├── next.config.js                  # Next.js configuration
├── tailwind.config.js              # Tailwind CSS configuration
├── postcss.config.js               # PostCSS configuration
├── package.json                    # Dependencies
├── README.md                       # Project documentation
├── SUBMISSION_GUIDE.md             # This file
└── fee_sesmag.db                   # SQLite database (auto-created)
```

---

## Database Schema

### conversations
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT (PK) | UUID for conversation |
| title | TEXT | Conversation title |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

### messages
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT (PK) | UUID for message |
| conversation_id | TEXT (FK) | Links to conversations |
| role | TEXT | 'user' or 'assistant' |
| content | TEXT | Message content |
| created_at | DATETIME | Timestamp |

### uploaded_files
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT (PK) | UUID for file |
| conversation_id | TEXT (FK) | Links to conversations |
| original_name | TEXT | Original filename |
| stored_name | TEXT | Stored filename (UUID) |
| file_path | TEXT | Full path to file |
| file_size | INTEGER | Size in bytes |
| mime_type | TEXT | File MIME type |
| extracted_text | TEXT | Extracted PDF text |
| created_at | DATETIME | Timestamp |

---

## Features Implemented

1. **AI Agent (Fee Persona)**: Implements Fee from SESMag with full knowledge of the methodology
2. **PDF Upload**: Drag-and-drop or click to upload PDF files
3. **Text Extraction**: Automatically extracts text from PDFs for AI analysis
4. **Chat Interface**: Real-time chat with Fee about SESMag reviews
5. **Conversation History**: Persistent storage of all conversations
6. **Responsive Design**: Works on desktop and mobile devices
7. **Database Storage**: SQLite database for conversations, messages, and files
8. **Multiple AI Providers**: Supports both OpenAI GPT-4o and Google Gemini

---

## Troubleshooting

### "No AI provider configured"
- Make sure you have `.env.local` file with valid API key
- Restart the development server after adding the key

### Build errors
- Delete `node_modules` and `.next` folders
- Run `npm install` again
- Run `npm run build`

### Database errors
- Delete `fee_sesmag.db` file
- Restart the server (database will be recreated)

---

## Author
TECH*3500 Student - Kean University

## Assignment Requirements Met

- [x] ReactJS/NextJS frontend
- [x] Multimodal AI model (GPT-4o/Gemini) via API
- [x] PDF file upload and processing
- [x] SESMag review from Fee's perspective
- [x] CSS Framework (Tailwind CSS)
- [x] Database (SQLite) for conversation history
- [x] DB schema with necessary tables
- [x] Backend code for form submissions
- [x] Responsive design (desktop + mobile)
