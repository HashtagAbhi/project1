import json
import os
from typing import Any, Dict, List

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
from openai import OpenAI

from utils.resume_parser import extract_text_from_file

load_dotenv()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB upload limit

AI_PROVIDER = os.getenv("AI_PROVIDER", "openai").lower()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}

# A beginner-friendly ATS keyword list for quick matching.
COMMON_SKILLS = [
    "python",
    "java",
    "javascript",
    "typescript",
    "sql",
    "flask",
    "django",
    "react",
    "node.js",
    "html",
    "css",
    "bootstrap",
    "tailwind",
    "git",
    "docker",
    "aws",
    "azure",
    "machine learning",
    "data analysis",
    "nlp",
    "openai",
    "rest api",
    "leadership",
    "communication",
    "problem solving",
    "teamwork",
    "project management",
]


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def normalize_ai_result(result: Dict[str, Any]) -> Dict[str, Any]:
    """Make the response shape predictable for the frontend."""
    return {
        "resume_score": result.get("resume_score", 0),
        "strengths": result.get("strengths", []),
        "weaknesses": result.get("weaknesses", []),
        "missing_skills": result.get("missing_skills", []),
        "formatting_suggestions": result.get("formatting_suggestions", []),
        "overall_feedback": result.get("overall_feedback", "No feedback generated."),
    }


def extract_json_from_response(raw_text: str) -> Dict[str, Any]:
    """
    Accept plain JSON or JSON inside a Markdown code block.
    This makes the app more tolerant if the model wraps the answer.
    """
    cleaned = raw_text.strip()

    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:].strip()

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("The AI response did not contain valid JSON.")

    return json.loads(cleaned[start : end + 1])


def detect_skill_keywords(resume_text: str) -> Dict[str, List[str]]:
    lowered_text = resume_text.lower()
    matched = [skill for skill in COMMON_SKILLS if skill in lowered_text]
    missing = [skill for skill in COMMON_SKILLS if skill not in lowered_text][:10]

    return {
        "matched_skills": matched,
        "suggested_skills": missing,
    }


def build_ai_client() -> tuple[OpenAI, str]:
    """
    Create an API client for the selected provider.
    Gemini works through Google's OpenAI-compatible endpoint.
    """
    if AI_PROVIDER == "gemini":
        gemini_key = GEMINI_API_KEY or OPENAI_API_KEY
        if not gemini_key:
            raise ValueError("GEMINI_API_KEY is missing. Add it to your .env file.")

        client = OpenAI(
            api_key=gemini_key,
            base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
        )
        return client, GEMINI_MODEL

    if not OPENAI_API_KEY:
        raise ValueError("OPENAI_API_KEY is missing. Add it to your .env file.")

    client = OpenAI(api_key=OPENAI_API_KEY)
    return client, OPENAI_MODEL


def analyze_resume_with_ai(resume_text: str) -> Dict[str, Any]:
    client, model_name = build_ai_client()

    prompt = f"""
You are an expert HR recruiter and resume reviewer.

Analyze the following resume and provide structured feedback.

Return only valid JSON with these exact keys:
- resume_score
- strengths
- weaknesses
- missing_skills
- formatting_suggestions
- overall_feedback

Rules:
- resume_score must be a number from 0 to 100
- strengths, weaknesses, missing_skills, formatting_suggestions must be arrays of short strings
- overall_feedback must be a concise paragraph

Resume:
{resume_text}
""".strip()

    if AI_PROVIDER == "gemini":
        response = client.chat.completions.create(
            model=model_name,
            response_format={"type": "json_object"},
            messages=[
                {
                    "role": "system",
                    "content": "You are an expert HR recruiter and resume reviewer.",
                },
                {"role": "user", "content": prompt},
            ],
        )
        raw_text = response.choices[0].message.content or "{}"
    else:
        response = client.responses.create(
            model=model_name,
            input=prompt,
        )
        raw_text = response.output_text

    parsed = extract_json_from_response(raw_text)
    return normalize_ai_result(parsed)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/upload", methods=["POST"])
def upload_resume():
    uploaded_file = request.files.get("resume")

    if not uploaded_file or uploaded_file.filename == "":
        return jsonify({"error": "Please choose a resume file before uploading."}), 400

    if not allowed_file(uploaded_file.filename):
        return jsonify({"error": "Unsupported file format. Please upload PDF, DOCX, or TXT."}), 400

    try:
        resume_text = extract_text_from_file(uploaded_file)
        if not resume_text.strip():
            return jsonify({"error": "The file was uploaded, but no readable text was found."}), 400

        keyword_data = detect_skill_keywords(resume_text)

        return jsonify(
            {
                "message": "Resume uploaded successfully.",
                "filename": uploaded_file.filename,
                "resume_text": resume_text,
                "keyword_data": keyword_data,
            }
        )
    except Exception as exc:
        return jsonify({"error": f"Failed to read resume: {exc}"}), 500


@app.route("/analyze", methods=["POST"])
def analyze_resume():
    data = request.get_json(silent=True) or {}
    resume_text = data.get("resume_text", "").strip()

    if not resume_text:
        return jsonify({"error": "Resume text is missing. Upload a resume first."}), 400

    try:
        ai_result = analyze_resume_with_ai(resume_text)
        keyword_data = detect_skill_keywords(resume_text)

        return jsonify(
            {
                "analysis": ai_result,
                "keyword_data": keyword_data,
            }
        )
    except Exception as exc:
        error_message = str(exc)

        if "insufficient_quota" in error_message or "quota" in error_message.lower():
            friendly = "The configured AI account does not have enough quota to analyze resumes right now."
        else:
            friendly = f"AI analysis failed: {error_message}"

        return jsonify({"error": friendly}), 500


if __name__ == "__main__":
    app.run(debug=True)
