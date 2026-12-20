# Risho — AI Customer Support Agent

A full-stack AI Customer Support Agent built with a **Next.js** frontend, an **Express.js** backend, **MongoDB / Mongoose** persistence, and the **OpenAI Responses API** with real-time Server-Sent Events (SSE) streaming.

---

## Architecture

```text
Customer Browser (apps/web — Next.js App Router)
   │
   ├─► Landing Hero (search/ask bar & quick topics)
   └─► Support Workspace (Sidebar + Chat Window + SSE Stream Parser)
           │
           │  HTTP / POST SSE
           ▼
Backend API (apps/api — Express.js)
   │
   ├─► Validation & Security (Zod, Helmet, CORS, Rate Limiting)
   ├─► AI Orchestration (prompt.service + openai.service + chat.service)
   │        │
   │        ▼
   │   OpenAI Responses API (Streaming & Non-Streaming)
   │
   └─► MongoDB / Mongoose (Conversations & Messages)
```

---

## Implemented Features

- **Landing-to-Chat Experience**: Single-section landing page with a search/ask bar and quick support topics that transition directly into the two-pane chat workspace.
- **Real-Time SSE Streaming**: Progressive token streaming over `POST /api/chat/stream` using `ReadableStream` and `AbortController` (with stop-generation support and safe chunk buffering).
- **Conversation Management**: Create conversations, auto-generate titles from the first user message, search conversations, switch threads without mixing messages, and delete conversations with confirmation.
- **Safe Markdown Rendering**: Pure React Markdown renderer supporting headings, bold/italic, lists, inline code, horizontally scrollable code blocks, and safe links.
- **Context-Aware AI**: Loads chronological completed message history up to `MAX_CONTEXT_MESSAGES` per conversation, keeping system instructions separate from user messages.
- **Security & Validation**: Zod body/query/ObjectId validation, 64KB JSON payload limit, Helmet security headers, CORS restrictions, rate limiting on chat and conversation endpoints, and sanitized error responses.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, JavaScript, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express.js, JavaScript, Zod, Helmet, CORS, `express-rate-limit` |
| **Database** | MongoDB, Mongoose |
| **AI** | Official OpenAI Node.js SDK (Responses API) |
| **Monorepo** | npm Workspaces (`apps/*`, `packages/*`) |

---

## Project Structure

```text
ai-customer-support-agent/
├── apps/
│   ├── api/                        # Express.js AI backend
│   │   ├── src/
│   │   │   ├── config/             # env, db, singleton OpenAI client
│   │   │   ├── controllers/        # chat & conversation controllers
│   │   │   ├── middleware/         # Zod validation, rate limiter, error handler
│   │   │   ├── models/             # Conversation & Message Mongoose schemas
│   │   │   ├── routes/             # /api/chat & /api/conversations
│   │   │   ├── services/           # AI prompt, OpenAI, chat & conversation services
│   │   │   └── utils/              # ApiError & title helpers
│   │   ├── .env.example
│   │   └── package.json
│   └── web/                        # Next.js frontend
│       ├── src/
│       │   ├── app/                # App Router layout, page, global styles
│       │   ├── components/         # landing/, layout/, chat/, ui/
│       │   ├── hooks/              # useChat & useConversations
│       │   ├── services/           # apiClient, chat.service, conversation.service
│       │   └── utils/              # storage & formatting helpers
│       ├── .env.example
│       └── package.json
├── packages/
│   └── shared/                     # Shared workspace placeholder
├── .gitignore
└── package.json
```

---

## Getting Started

### 1. Prerequisites

- Node.js 18+
- MongoDB connection string (local or MongoDB Atlas)
- OpenAI API key

### 2. Install Dependencies

Run from the monorepo root:

```bash
npm install
```

### 3. Configure Environment Variables

**Backend (`apps/api/.env`)** — copy from `apps/api/.env.example`:

```env
PORT=8000
CLIENT_URL=http://localhost:3000
MONGODB_URI=your_mongodb_connection_string
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
MAX_CONTEXT_MESSAGES=20
OPENAI_MAX_OUTPUT_TOKENS=1024
OPENAI_TIMEOUT_MS=30000
```

**Frontend (`apps/web/.env.local`)** — copy from `apps/web/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

> Never commit `.env` or `.env.local` files to Git.

### 4. Run Development Servers

Start the backend API (`http://localhost:8000`):

```bash
npm run dev:api
```

Start the Next.js frontend (`http://localhost:3000`):

```bash
npm run dev:web
```

Build the frontend for production:

```bash
npm run build:web
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & MongoDB connection status |
| `POST` | `/api/chat/message` | Send a message and receive a full AI response |
| `POST` | `/api/chat/stream` | Send a message and stream AI text via SSE (`start`, `delta`, `done`, `error`) |
| `GET` | `/api/conversations` | List recent conversations (supports `?limit=1..100`) |
| `GET` | `/api/conversations/:id` | Fetch a single conversation and its messages |
| `DELETE` | `/api/conversations/:id` | Delete a conversation and its associated messages |

---

## Current Scope & Roadmap

- **Current Status (MVP)**: Core chat UI, OpenAI Responses API integration, SSE streaming, and MongoDB persistence are implemented. Authentication and per-user conversation ownership checks are **not yet implemented**, so the API is intended for local/single-tenant MVP use until auth is added.
- **Planned Milestones**:
  - Function / tool calling (order lookup, customer lookup, human handoff)
  - Knowledge Base (RAG) with document ingestion & vector search
  - Admin Dashboard & analytics
  - Authentication, ownership enforcement, and production hardening
