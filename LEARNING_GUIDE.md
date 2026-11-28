# 🚀 VantageScout — Project Learning Guide & Long-Term Roadmap

> [!NOTE]
> **What is this project?**
> **VantageScout** is a compact (~300 lines of Python) AI account-intelligence app. You enter a company name, and a 4-stage AI pipeline researches the company and writes a **source-verified sales brief**—complete with cost limits, safety guardrails, and an offline demo mode.

---

## 🗺️ How the System Works (Big Picture)

```mermaid
flowchart LR
    U["🌐 Browser UI\n(index.html + script.js)"] -->|POST /research| F["⚡ FastAPI Server\n(main.py)"]
    F --> G["🛡️ Input Guardrails\n(guardrails.py)"]
    G --> S["🧭 Supervisor\n(graph.py)"]

    S -->|"1"| W["🔍 01. Web Search\n& Scrape"]
    S -->|"2"| C["🏢 02. Company\nProfile"]
    S -->|"3"| P["👥 03. People\nLookup"]
    S -->|"4"| R["✍️ 04. Report\nWriter"]

    W & C & P & R --> S
    S -->|Done| OUT["📄 Verified Brief\n+ Evidence + Cost"]

    style U fill:#eef2ff,stroke:#4f46e5,color:#1e1b4b
    style F fill:#ecfdf5,stroke:#0f766e,color:#064e3b
    style G fill:#fffbeb,stroke:#d97706,color:#78350f
    style S fill:#f0fdfa,stroke:#0d9488,color:#134e4a
    style W fill:#f8fafc,stroke:#64748b,color:#0f172a
    style C fill:#f8fafc,stroke:#64748b,color:#0f172a
    style P fill:#f8fafc,stroke:#64748b,color:#0f172a
    style R fill:#f8fafc,stroke:#64748b,color:#0f172a
    style OUT fill:#ecfdf5,stroke:#059669,color:#064e3b
```

---

## 📚 Part 1: What You Can Learn From This Project

### 1. 🧠 Multi-Step AI Workflows (`graph.py`)

Instead of asking one giant AI prompt to "do everything," the work is split into **4 specialist nodes** coordinated by a deterministic `supervisor`.

| Stage | Node | What It Does | File |
| :--- | :--- | :--- | :--- |
| **01** | `web` | Searches for the company, picks the official HTTPS homepage, and scrapes it | `graph.py` |
| **02** | `company` | Enriches company details using the verified domain | `graph.py` |
| **03** | `people` | Finds key decision-makers at that domain | `graph.py` |
| **04** | `writer` | Writes the final brief using **only** collected evidence | `graph.py` |

> [!TIP]
> **Key Takeaway — Controlled Loops & Graceful Failure**
> - **No infinite loops:** `supervisor` follows a fixed checklist `('web', 'company', 'people', 'writer')` and sets `recursion_limit: 15`.
> - **Shared State (`State`):** Every node reads from and appends to one shared state (`evidence`, `completed`, `warnings`, `report`).
> - **Partial results still work:** If `company` or `people` fails, it records a warning and continues instead of crashing the whole app.

---

### 2. 🛡️ AI Safety & Guardrails (`guardrails.py` & `graph.py`)

AI models can hallucinate, leak sensitive fields, or be tricked by malicious web pages (**prompt injection**). This project protects against all three in code:

- **✅ Input Validation (`valid_company`)**
  Rejects invalid characters or overly long company names before any API call is made.
- **🔒 SSRF & URL Safety (`safe_url`)**
  Only allows `https://` public domains (blocks `localhost`, `.internal`, raw IP addresses, and embedded credentials) and verifies the domain actually appeared in search results before scraping.
- **🧹 PII & Secret Stripping (`public_data`)**
  Removes keys like `email`, `phone`, `mobile`, `address`, `contact`, `password`, and `token`, and redacts email addresses before passing data to the LLM.
- **📌 Citation & Output Checks (`writer`)**
  Verifies that every `[1]`, `[2]` citation in the AI report maps to a real evidence ID, and rejects the report if the AI outputs raw URLs or email addresses.

> [!IMPORTANT]
> **Golden Rule of AI Engineering:**
> Never trust external web content or LLM output blindly. Always validate **inputs before the AI** and **outputs after the AI**.

---

### 3. 💳 Cost & Reliability Controls for Paid APIs (`treg_tools.py`)

Calling external APIs costs money and can fail mid-request. `treg_tools.py` shows production-ready habits:

| Pattern | How It's Done Here | Why It Matters |
| :--- | :--- | :--- |
| **💰 Budget Cap** | Tracks `self.cost` vs `TREG_MAX_USD` and caps calls (`>= 4`) | Prevents a bug from draining your API balance |
| **⏱️ Timeouts** | `timeout=75` on HTTP requests + `timeout=45` on OpenAI | Stops requests from hanging forever |
| **🔁 Idempotency** | Sends a unique `Idempotency-Key` UUID per call | Prevents duplicate charges on retries |
| **🙈 Secret Redaction** | Replaces `TREG_API_KEY` with `[redacted]` in logs | Keeps secrets out of terminal logs and browser responses |
| **🧪 Demo Mode** | `DEMO_MODE=true` uses fictional offline data | Lets you build & test UI/flows at **\$0 cost** |

---

### 4. 🌐 Clean Web Architecture (`main.py`, `templates/`, `static/`)

- **Backend-for-Frontend (BFF):** `.env` API keys stay on the FastAPI server and **never** reach the browser.
- **Schema Validation:** FastAPI + Pydantic (`ResearchRequest`) validate incoming JSON automatically and generate interactive API docs at `/docs`.
- **XSS-Safe UI (`static/script.js`):** Renders text using `document.createElement` and `textContent` instead of `innerHTML`, so untrusted web/AI text cannot run malicious scripts in the browser.

---

## 🎯 Part 2: What to Learn for the Long Run

> [!TIP]
> Use this checklist as your long-term growth roadmap after mastering this project:

| Priority | Skill Area | What to Learn Next |
| :---: | :--- | :--- |
| **1** | **🤖 AI Agent Architecture** | Know when to use a **deterministic workflow** (fixed steps like this project) vs. an **autonomous agent** (LLM chooses tools dynamically). Deterministic flows are cheaper, faster, and easier to debug. |
| **2** | **⚡ Streaming & Real-Time UX** | Upgrade `POST /research` to **Server-Sent Events (SSE)** or **WebSockets** so each pipeline card (`01` → `04`) updates live in the browser as it finishes. |
| **3** | **🧪 Testing & AI Evals** | Learn `pytest` for unit-testing `guardrails.py` (with mocked APIs), and **LLM Evals** to measure whether prompt edits actually improve report accuracy. |
| **4** | **📊 Observability** | Add structured logging and tracing (e.g., **LangSmith** or **OpenTelemetry**) to track latency, token usage, and failures per request. |
| **5** | **🔐 Application Security** | Deepen your knowledge of **SSRF**, **XSS**, **rate limiting** (stopping endpoint abuse), and **secret management** (never committing `.env` to Git). |
| **6** | **🐳 Deployment & DevOps** | Package the app with **Docker** so Python, dependencies, and environment config run identically on Windows, Linux, and cloud hosts. |

---

> [!CAUTION]
> **Remember:** Never commit your `.env` file or real API keys to GitHub. Always keep a `.env.example` with placeholder values instead.
