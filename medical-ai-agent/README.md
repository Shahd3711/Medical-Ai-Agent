# 🧠 MedAI — Multi-Modal Medical AI Agent

> A Medical AI Assistant that analyzes patient cases using text symptoms and MRI descriptions.  
> Built with **FastAPI + LangGraph** (backend) and **React + Vite** (frontend).

---

## ⚠️ Disclaimer

> **This system does not provide medical diagnoses or prescriptions.**  
> All outputs are for informational purposes only. Always consult a licensed physician.

---

## Architecture

```
medical-ai-agent/
├── backend/
│   ├── agent.py          # LangGraph StateGraph agent (core AI logic)
│   ├── tools.py          # search_medical_info + store_case_to_csv tools
│   ├── main.py           # FastAPI app + REST endpoints
│   ├── models.py         # Pydantic request/response models
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx                        # Root component + layout
│   │   ├── components/
│   │   │   ├── AnalysisForm.jsx           # Patient input form
│   │   │   ├── AnalysisResult.jsx         # AI output renderer
│   │   │   ├── CasesHistory.jsx           # CSV case records viewer
│   │   │   └── ImageUpload.jsx            # Drag-and-drop image upload
│   │   └── api/client.js                  # fetch-based API client
│   └── package.json
└── .gitignore
```

---

## Agent Design

### LangGraph StateGraph

```
START → [agent_node] → tools_condition → [tool_node] → [agent_node] → END
                    ↓
                   END (no tools needed)
```

**State fields:**
| Field | Type | Description |
|-------|------|-------------|
| `messages` | `list[AnyMessage]` | Full message history (add_messages reducer) |
| `case_id` | `str` | Unique case identifier |
| `tools_used` | `list[str]` | Tools invoked during this run |
| `summary_memory` | `str` | Rolling summary of trimmed messages |

### Context Optimization

- **Message trimming**: `trim_messages()` enforces a 4,000-token budget per turn (last-strategy).
- **Summarization memory**: When history exceeds 12 messages, older messages are compressed by Claude into a bullet-point summary injected into the system prompt. Only the 6 most recent messages are kept in full.

### Tools

| Tool | When Used | Output |
|------|-----------|--------|
| `search_medical_info` | User requests hospital search or external info | DuckDuckGo results (top 4) |
| `store_case_to_csv` | **Always** — after every analysis | Confirmation + CSV path |

---

## Setup & Running

### 1. Prerequisites

- Python 3.11+
- Node.js 18+
- An **Anthropic API key**

### 2. Backend

```bash
cd backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set API key
export ANTHROPIC_API_KEY="sk-ant-..."

# Start server
python main.py
# → http://localhost:8000
# → Swagger docs: http://localhost:8000/api/docs
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/health` | Health check |
| `POST` | `/api/analyze` | Analyze (JSON body) |
| `POST` | `/api/analyze/upload` | Analyze with image (multipart) |
| `GET`  | `/api/cases` | List stored cases from CSV |

### Example: JSON Analysis

```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "symptoms": "Persistent headache, dizziness, blurred vision for 5 days",
    "mri_description": "T2 hyperintensity in left temporal lobe, 1.2cm lesion",
    "patient_info": { "age": 45, "gender": "Female" },
    "search_hospitals": true,
    "location": "Cairo, Egypt"
  }'
```

---

## Features

- ✅ Multi-modal inputs: text symptoms + MRI description + image upload
- ✅ Dynamic tool use: agent decides when to search or store
- ✅ Message trimming + summarization memory for long sessions
- ✅ CSV persistence with `pandas`
- ✅ Structured markdown output with case ID, observations, recommendations
- ✅ Safety constraints: no diagnosis, no prescriptions, mandatory disclaimer
- ✅ Dark medical-themed React UI
- ✅ Case history viewer with expandable records

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| LLM | Claude claude-sonnet-4-20250514 (Anthropic) |
| Agent | LangGraph StateGraph |
| Backend | FastAPI + Uvicorn |
| Search | DuckDuckGo Search (no API key required) |
| Storage | pandas CSV |
| Frontend | React 18 + Vite |
| Styling | Pure CSS custom properties |
