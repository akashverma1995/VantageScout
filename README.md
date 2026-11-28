# 🧭 VantageScout

> **Autonomous Account Intelligence & Sales Brief Generator**
> Turn any company name into a source-verified sales dossier using **LangGraph**, **FastAPI**, **OpenAI**, and **Treg**.

---

## ✨ Key Features

- **4-Stage Research Pipeline (`graph.py`):** Runs a deterministic `supervisor` workflow (`Signal Scan` → `Account Profile` → `Buyer Mapping` → `Executive Dossier`) with zero uncontrolled loops.
- **Built-in Guardrails (`guardrails.py`):** Validates company names, blocks unsafe/internal URLs (SSRF protection), strips PII/secrets before LLM calls, and verifies `[1]`, `[2]` citations in the final brief.
- **Cost & Reliability Controls (`treg_tools.py`):** Enforces a per-run USD budget (`TREG_MAX_USD`), request caps, timeouts, and idempotency keys.
- **Offline Demo Mode:** Test the full UI and workflow at **\$0 cost** using `DEMO_MODE=true`.
- **Clean Web UI:** Modern dashboard with pipeline stage indicators, quick-pick examples, markdown dossier rendering, copy/export (`.md`), and collapsible raw evidence & API trace logs.

---

## 🛠️ Tech Stack

- **Backend:** FastAPI, Pydantic, Uvicorn
- **Orchestration:** LangGraph
- **AI & Data:** OpenAI API, Treg (`treg.to`)
- **Frontend:** Vanilla HTML, CSS, JavaScript (Jinja2 templates)

---

## 🚀 Quickstart (Windows PowerShell)

### 1. Create and activate a virtual environment
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

*(On macOS/Linux, use `python3 -m venv .venv` and `source .venv/bin/activate`.)*

### 2. Install dependencies
```powershell
python -m pip install -r .\requirements.txt
```

### 3. Configure `.env`
Create a `.env` file in the project root:

```env
# Set to "true" for free offline sample data, or "false" for live Treg + OpenAI calls
DEMO_MODE=true

# Required when DEMO_MODE=false
TREG_API_KEY=your_treg_team_api_key
OPENAI_API_KEY=your_openai_api_key

# Optional settings
OPENAI_MODEL=gpt-4o-mini
TREG_MAX_USD=0.20
```

> [!IMPORTANT]
> Never commit your `.env` file to GitHub. Keep it listed in `.gitignore`.

### 4. Run the server
```powershell
uvicorn main:app --reload --port 8009
```

> [!TIP]
> If port `8000` or `8080` gives `[WinError 10013]` on Windows, use another port such as `--port 8009`.

Open **http://127.0.0.1:8009** in your browser (or **http://127.0.0.1:8009/docs** for interactive Swagger API docs).

---

## 📁 Project Structure

| File / Folder | Purpose |
| :--- | :--- |
| `main.py` | FastAPI server, static/template mounting, and `/health` + `/research` endpoints |
| `graph.py` | LangGraph 4-node workflow (`web`, `company`, `people`, `writer`) and `supervisor` |
| `guardrails.py` | Input validation, HTTPS/SSRF URL checks, and PII/secret redaction |
| `treg_tools.py` | Treg HTTP client with budget cap, timeouts, idempotency, and log redaction |
| `templates/index.html` | VantageScout web UI layout |
| `static/style.css` | Modern responsive styling |
| `static/script.js` | Frontend fetch logic, stage states, safe markdown rendering, and `.md` export |
| `LEARNING_GUIDE.md` | Beginner-friendly breakdown of patterns used in this project & long-term roadmap |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Serves the VantageScout web interface |
| `GET` | `/health` | Returns backend status and whether `DEMO_MODE` is active |
| `POST` | `/research` | Accepts `{"company_name": "..."}` and returns the dossier, evidence, warnings, and cost |
| `GET` | `/docs` | Interactive OpenAPI (Swagger) documentation |

---

## 📖 Want to Learn How It's Built?

Check out [LEARNING_GUIDE.md](LEARNING_GUIDE.md) for a visual, beginner-friendly walkthrough of the architecture, AI guardrails, and next steps to grow your skills.
