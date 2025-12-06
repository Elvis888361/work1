# Fee SESMag Agent

An AI-powered application that mimics Fee, a fictional SESMag (Software Engineering Socioeconomic Magnifier) character, to provide inclusive design reviews from a high-technology-access perspective.

## TECH*3500 Final Project - App Development with AI

### About SESMag

SESMag extends the GenderMag methodology to consider socioeconomic factors in software usability. It uses personas representing different positions on cognitive and socioeconomic facets:

- **Fee** (this agent): High tech access, high self-efficacy, risk-tolerant
- **Dav**: Limited tech access, lower self-efficacy, risk-averse
- **Ash**: Medium across all facets

### The Six SESMag Facets

1. Access to Reliable Technology (spotty - high)
2. Communication Literacy/Education/Culture (lower - higher)
3. Attitudes toward Technology Risks (risk-averse - risk-tolerant)
4. Technology Privacy and Security (high concern - low concern)
5. Perceived Control and Authority (outputs authoritative - challengeable)
6. Technology Self-Efficacy (lower - higher)

## Features

- Upload PDF documents for SESMag review
- Chat with Fee AI agent about inclusive design
- Conversation history with SQLite database
- Responsive design for desktop and mobile
- Support for OpenAI GPT-4o and Google Gemini

## Tech Stack

- **Frontend**: Next.js, React, TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite (better-sqlite3)
- **AI**: OpenAI GPT-4o / Google Gemini 1.5 Pro
- **PDF Processing**: pdf-parse

## Setup Instructions

### Prerequisites

- Node.js 18+ (recommended: Node.js 20+)
- npm or yarn
- OpenAI API key or Google Gemini API key

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd fee-sesmag-agent
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.local.example .env.local
```

4. Add your API key(s) to `.env.local`:
```
OPENAI_API_KEY=your_openai_api_key_here
# OR
GEMINI_API_KEY=your_gemini_api_key_here
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The application uses SQLite with three tables:

### conversations
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT | Primary key (UUID) |
| title | TEXT | Conversation title |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

### messages
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT | Primary key (UUID) |
| conversation_id | TEXT | Foreign key to conversations |
| role | TEXT | 'user', 'assistant', or 'system' |
| content | TEXT | Message content |
| created_at | DATETIME | Creation timestamp |

### uploaded_files
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT | Primary key (UUID) |
| conversation_id | TEXT | Foreign key to conversations |
| original_name | TEXT | Original filename |
| stored_name | TEXT | Stored filename (UUID) |
| file_path | TEXT | Full file path |
| file_size | INTEGER | File size in bytes |
| mime_type | TEXT | File MIME type |
| extracted_text | TEXT | Extracted PDF text |
| created_at | DATETIME | Creation timestamp |

## API Endpoints

### POST /api/chat
Send a message to Fee AI agent.

### POST /api/upload
Upload a PDF file for review.

### GET /api/history
Get all conversations or a specific one.

### DELETE /api/history
Delete a conversation.

## Testing Database Connection

```bash
# From VS Code Terminal, run:
node -e "const db = require('better-sqlite3')('./fee_sesmag.db'); console.log('Database connected successfully'); console.log(db.pragma('table_info(conversations)'));"
```

## Project Structure

```
fee-sesmag-agent/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts
│   │   │   ├── upload/route.ts
│   │   │   └── history/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── Chat.tsx
│   │   ├── ChatMessage.tsx
│   │   ├── FileUpload.tsx
│   │   └── ConversationHistory.tsx
│   └── lib/
│       ├── ai-client.ts
│       ├── database.ts
│       └── fee-persona.ts
├── uploads/
├── .env.local.example
├── package.json
└── README.md
```

## Author

TECH*3500 Student - Kean University

## References

- [SESMag Foundations](https://gendermag.org/sesmag/foundations.php)
- [GenderMag Project](https://gendermag.org/)
