# 🏥 PharmaField CRM — AI-First HCP Module
### Log Interaction Screen · Production-Ready · Interview-Grade

---

## 📁 Project Structure

```
pharmacrm/
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── config.py                  # Settings (pydantic-settings)
│   ├── requirements.txt
│   ├── .env                       # ← Your GROQ_API_KEY goes here
│   ├── agents/
│   │   └── hcp_agent.py           # LangGraph agent + all 5 tools
│   ├── models/
│   │   └── models.py              # SQLAlchemy ORM (HCP, Interaction, FollowUp)
│   ├── database/
│   │   └── session.py             # Async DB session + init
│   ├── schemas/
│   │   └── schemas.py             # Pydantic request/response schemas
│   ├── services/
│   │   └── llm_service.py         # Groq LLM wrapper (gemma2-9b-it)
│   └── routers/
│       ├── hcp_router.py          # GET/POST /hcp/
│       ├── interaction_router.py  # POST /log-interaction, PUT /edit-interaction, GET /hcp-history
│       └── chat_router.py         # POST /chat-process
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── package.json
    └── src/
        ├── main.jsx               # Entry point
        ├── App.jsx                # Root component
        ├── styles/index.css       # Tailwind + custom styles
        ├── store/store.js         # Redux Toolkit (4 slices)
        ├── hooks/index.js         # Custom hooks
        ├── utils/api.js           # Axios client
        └── components/
            ├── ui/index.jsx       # Reusable UI (Badge, Toast, Spinner…)
            ├── layout/            # Sidebar, Topbar
            ├── form/              # LogInteractionForm, HCPDropdown, LogInteractionScreen
            ├── chat/              # ChatPanel (AI interface)
            ├── Dashboard.jsx      # Stats + interactions table
            └── HCPHistory.jsx     # HCP timeline view
```

---

## ⚙️ Tech Stack

| Layer         | Technology                              |
|---------------|-----------------------------------------|
| Frontend      | React 18, Vite, Redux Toolkit, Tailwind CSS |
| Font          | Google Inter                            |
| Backend       | Python 3.11, FastAPI                    |
| AI Agent      | LangGraph 0.2 + LangChain               |
| LLM           | Groq API — `gemma2-9b-it` + `llama-3.3-70b-versatile` |
| Database      | SQLite (default) / PostgreSQL           |
| ORM           | SQLAlchemy 2.0 async                    |

---

## 🚀 Setup & Run (Step by Step)

### Prerequisites
- **Python 3.11+** — [python.org](https://python.org)
- **Node.js 18+** — [nodejs.org](https://nodejs.org)
- **Groq API Key (FREE)** — [console.groq.com](https://console.groq.com/keys)

---

### Step 1 — Get Groq API Key
1. Go to **https://console.groq.com**
2. Sign up / Login (free)
3. Click **API Keys** → **Create API Key**
4. Copy the key (starts with `gsk_...`)

---

### Step 2 — Backend Setup

```bash
# Navigate to backend
cd pharmacrm/backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

Edit `backend/.env`:
```env
GROQ_API_KEY=gsk_your_actual_key_here
DATABASE_URL=sqlite+aiosqlite:///./pharmacrm.db
```

```bash
# Start backend
uvicorn main:app --reload --port 8000
```

✅ Backend running at **http://localhost:8000**
📖 API Docs at **http://localhost:8000/docs**

---

### Step 3 — Frontend Setup

Open a **new terminal**:

```bash
cd pharmacrm/frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

✅ Frontend running at **http://localhost:5173**

---

## 🌐 Environment Variables

| Variable       | Required | Description                          |
|----------------|----------|--------------------------------------|
| `GROQ_API_KEY` | ✅ Yes   | Groq API key from console.groq.com   |
| `DATABASE_URL` | No       | Defaults to SQLite (auto-created)    |

**PostgreSQL example:**
```env
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/pharmacrm
```

---

## 🤖 LangGraph Agent — How It Works

```
User Message
     │
     ▼
[SystemPrompt + History]
     │
     ▼
  LLM (llama-3.3-70b) — decides which tool to call
     │
     ├──→ log_interaction_tool       → gemma2-9b-it extracts entities + summarizes
     │                                  llama-3.3-70b generates follow-ups
     │
     ├──→ edit_interaction_tool      → Updates field in store + audit log
     │                                  Regenerates AI summary if content changed
     │
     ├──→ sentiment_analysis_tool    → gemma2-9b-it returns structured analysis:
     │                                  sentiment, emotions, intent, concerns, guidance
     │
     ├──→ followup_recommendation_tool → llama-3.3-70b generates pre-call plan:
     │                                   priority actions, talking points, objection handling
     │
     └──→ hcp_history_retriever_tool → Fetches past interactions + LLM relationship summary
     │
     ▼
Tool Result → Back to LLM → Final natural language reply
     │
     ▼
Frontend: reply + extracted_data + tool_used + suggested_followups
```

### State Graph
```python
StateGraph:
  agent_node  →  (has tool_calls?) → YES → tool_node → agent_node
                                   → NO  → END
```

---

## 📡 API Documentation

### HCP Endpoints

| Method | Endpoint             | Description                  |
|--------|----------------------|------------------------------|
| GET    | `/hcp/`              | List all HCPs                |
| GET    | `/hcp/search?q=`     | Search HCPs by name/specialty|
| POST   | `/hcp/`              | Create a new HCP             |
| GET    | `/hcp/{id}`          | Get HCP by ID                |

### Interaction Endpoints

| Method | Endpoint                           | Description                    |
|--------|-------------------------------------|--------------------------------|
| POST   | `/interactions/log-interaction`     | Log new interaction (form)     |
| PUT    | `/interactions/edit-interaction/{id}` | Edit existing interaction    |
| GET    | `/interactions/hcp-history/{hcp_id}`| Get all interactions for HCP   |
| GET    | `/interactions/all`                 | All interactions (dashboard)   |
| GET    | `/interactions/{id}`                | Get single interaction         |

### Chat / Agent Endpoints

| Method | Endpoint                | Description                        |
|--------|-------------------------|------------------------------------|
| POST   | `/chat/chat-process`    | Send message to LangGraph agent    |
| GET    | `/chat/tools`           | List all 5 LangGraph tools         |
| GET    | `/chat/agent-interactions` | Interactions logged via chat    |

---

## 📋 Sample API Requests

### Log Interaction (Form)
```bash
curl -X POST http://localhost:8000/interactions/log-interaction \
  -H "Content-Type: application/json" \
  -d '{
    "hcp_id": 1,
    "interaction_type": "Meeting",
    "date": "23-04-2026",
    "time": "10:30",
    "topics_discussed": "Discussed oncology drug efficacy, phase 3 trial results",
    "sentiment": "Positive",
    "outcomes": "Dr. Sharma agreed to prescribe to 3 patients",
    "follow_up_actions": "Send phase 3 data PDF by Friday",
    "source": "form"
  }'
```

### Chat with AI Agent
```bash
curl -X POST http://localhost:8000/chat/chat-process \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Met Dr. Rahul Patel today, discussed cardiology drug efficacy. He was skeptical about side effects but agreed to try it on 2 patients.",
    "history": []
  }'
```

### Get HCP History
```bash
curl http://localhost:8000/interactions/hcp-history/1
```

### Edit Interaction
```bash
curl -X PUT http://localhost:8000/interactions/edit-interaction/1 \
  -H "Content-Type: application/json" \
  -d '{
    "sentiment": "Positive",
    "outcomes": "Updated: Doctor agreed to prescribe for 5 patients after seeing data"
  }'
```

### Search HCPs
```bash
curl "http://localhost:8000/hcp/search?q=sharma"
```

---

## 🎯 Demo Instructions (for Video Recording)

### Screen 1: Dashboard
- Shows stats: total interactions, sentiment counts, follow-ups pending
- Recent interactions table with Edit button

### Screen 2: Log Interaction (Structured Form)
1. Search and select HCP from dropdown
2. Fill interaction type, date, time
3. Enter topics, materials, samples
4. Select sentiment radio button
5. Click **"Log Interaction"**
6. AI summary + follow-up suggestions appear below

### Screen 3: Log Interaction (AI Chat)
Try these messages:
```
"Met Dr. Sharma today, discussed Oncology product X efficacy. She was very positive and requested more clinical data."

"Get history for Dr. Sharma"

"What should I prepare for my next visit with Dr. Patel?"

"Analyze sentiment: Doctor seemed interested but raised concerns about pricing and asked for a discount."

"Edit interaction INT-xxxxx, change sentiment to Positive"
```

### Screen 4: HCP History
- Search for a HCP
- See timeline of all past interactions
- Expand any interaction to see full details + AI summary

---

## 🗄️ Database Schema

```sql
-- HCP Table
CREATE TABLE hcps (
    id          INTEGER PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    specialty   VARCHAR(100),
    hospital    VARCHAR(200),
    email       VARCHAR(150) UNIQUE,
    phone       VARCHAR(20),
    territory   VARCHAR(100),
    created_at  DATETIME,
    updated_at  DATETIME
);

-- Interaction Table
CREATE TABLE interactions (
    id                    INTEGER PRIMARY KEY,
    hcp_id                INTEGER REFERENCES hcps(id),
    interaction_type      VARCHAR(50),
    date                  VARCHAR(20),
    time                  VARCHAR(10),
    attendees             TEXT,
    topics_discussed      TEXT,
    materials_shared      TEXT,
    samples_distributed   TEXT,
    sentiment             VARCHAR(20),
    outcomes              TEXT,
    follow_up_actions     TEXT,
    ai_summary            TEXT,
    ai_suggested_followups JSON,
    source                VARCHAR(20),
    raw_chat_input        TEXT,
    created_at            DATETIME,
    updated_at            DATETIME
);

-- FollowUp Table
CREATE TABLE followups (
    id             INTEGER PRIMARY KEY,
    interaction_id INTEGER REFERENCES interactions(id),
    action         TEXT NOT NULL,
    due_date       VARCHAR(20),
    status         VARCHAR(20),
    created_at     DATETIME
);
```

---

## 🔧 Troubleshooting

| Error | Fix |
|-------|-----|
| `venv\Scripts\activate` fails on Windows | Run: `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` |
| `GROQ API 401` | Check `backend/.env` — GROQ_API_KEY correct? |
| `Connection refused on port 8000` | Start backend: `uvicorn main:app --reload --port 8000` |
| `npm: command not found` | Install Node.js from nodejs.org |
| Chat returns error | Ensure GROQ_API_KEY is set and backend is running |
| `ModuleNotFoundError` | Activate venv: `venv\Scripts\activate`, then `pip install -r requirements.txt` |
