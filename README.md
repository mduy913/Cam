# XAVION AI — Full Coding Engineer

A Flask-based coding assistant that accepts a task and an optional ZIP project, sends relevant text files to the OpenAI Responses API, enables hosted web search, applies model-proposed file changes, runs limited static checks, and returns a ZIP archive.

## Important behavior and limits

- Web research is provided by the OpenAI Responses API `web_search` tool. It searches the public web when the model decides it is useful; it does not crawl or learn all websites continuously.
- The app does **not** execute uploaded project code. It only performs safe static checks for Python syntax and JSON parsing. Run project tests in your own isolated development environment after reviewing changes.
- Common secrets (`.env`, private-key files, signing files, service-account files) and common build/cache directories are excluded from AI context and the output archive. Never upload credentials or private data.
- ZIP path traversal, encrypted entries, oversized uploads, and excessive file counts are rejected or skipped.
- Generated ZIPs are held in process memory temporarily and expire after `JOB_TTL_SECONDS`. A Render restart clears them. For persistent job history, add a database and object storage later.
- Set a strong `XAVION_ACCESS_KEY`. Keep `OPENAI_API_KEY` only in Render environment variables, never in source code or the browser.
- Do not expose the service publicly without an access key, usage limits, and monitoring. API calls can incur charges.

## Local setup

Requires Python 3.11+.

```bash
python -m venv .venv
# macOS/Linux
source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
```

Set environment variables in your shell (or use a local dotenv loader if you add one). At minimum:

```bash
export OPENAI_API_KEY="your-api-key"
export OPENAI_MODEL="gpt-6.2-astra"
export XAVION_ACCESS_KEY="a-long-random-secret"
python app.py
```

Open `http://localhost:10000`, enter the same `XAVION_ACCESS_KEY` in the page, describe a task, and optionally attach a ZIP.

If your API account does not have access to the default model, set `OPENAI_MODEL` to a model available to your account.

## Deploy to Render

### Option A — Blueprint

1. Push this folder to a GitHub repository.
2. In Render, choose **New → Blueprint** and connect the repository.
3. Render reads `render.yaml` and creates the web service.
4. In the service's Environment settings, add `OPENAI_API_KEY`.
5. Keep the generated `XAVION_ACCESS_KEY` secret private. You can rotate it in Environment settings.
6. Deploy and open the service URL. Check `/health` for service status.

### Option B — Manual Web Service

- Runtime: Python
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app --workers 1 --threads 4 --timeout 300`
- Health check path: `/health`
- Environment variables:
  - `OPENAI_API_KEY` = your API key
  - `OPENAI_MODEL` = `gpt-6.2-astra` (or a model enabled for your API account)
  - `XAVION_ACCESS_KEY` = long random secret
  - `MAX_UPLOAD_MB` = `50`

## API

`POST /api/execute`

- Header: `X-Xavion-Key: <XAVION_ACCESS_KEY>`
- Multipart fields: `prompt` (required), `project` (optional ZIP)
- Returns a JSON result with `download_url`, changed files, static checks, warnings, and sources.

`GET /api/download/<job_id>` requires the same access-key header.

`GET /health` reports basic health and whether required secrets are configured (never returns secret values).

## Suggested next milestones

1. Add persistent storage for jobs and project versions.
2. Add per-user accounts, quotas, and audit history.
3. Add isolated test runners with strict CPU, memory, network, and time limits. Never execute arbitrary uploaded code in the Flask web process.
4. Add repository connectors only with explicit user authorization and scoped permissions.
5. Add human approval before applying high-impact changes or deployment actions.
