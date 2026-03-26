# AI Resume Analyzer

A Flask-based resume analysis app that lets users upload a resume, preview extracted text, analyze it with AI, and export a PDF report.

## Features

- Upload `PDF`, `DOCX`, and `TXT` resumes
- Extract and preview resume text before analysis
- AI-powered resume scoring and feedback
- ATS keyword detection and suggestions
- Downloadable PDF analysis report
- Modern responsive frontend UI

## Project Structure

```text
.
|-- app.py
|-- requirements.txt
|-- templates/
|   `-- index.html
|-- static/
|   |-- style.css
|   `-- script.js
`-- utils/
    `-- resume_parser.py
```

## Requirements

- Python 3.10+ recommended
- An OpenAI or Gemini API key

## Setup

Create a virtual environment and install dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Environment Variables

Create a `.env` file in the project root.

Example for OpenAI:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

Example for Gemini:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

## Run the App

```powershell
python app.py
```

Then open:

```text
http://127.0.0.1:5000
```

## Git Workflow

Create a feature branch:

```bash
git checkout -b codex/new-feature
git push -u origin codex/new-feature
```

Commit your changes:

```bash
git add .
git commit -m "Add new feature"
git push
```

Merge later into `main`:

```bash
git checkout main
git pull
git merge codex/new-feature
git push
```

## Notes

- `.env` is intentionally not committed
- local virtual environments such as `.venv/` and `venv/` are ignored
- generated cache folders are ignored as well
