"""
Medical AI Agent Tools
- search_medical_info: DuckDuckGo search for hospitals & medical info
- store_case_to_csv: Persist structured case data to CSV
"""

from langchain_core.tools import tool
from typing import Optional
import pandas as pd
import os
from datetime import datetime

CSV_PATH = os.path.join(os.path.dirname(__file__), "medical_cases.csv")


@tool
def search_medical_info(query: str) -> str:
    """
    Search the web for medical information, nearby hospitals, or health-related queries.

    Use this tool when:
    - The user asks about hospitals or clinics near a location
    - You need up-to-date medical information to support insights
    - The user requests a referral or specialist recommendation

    Args:
        query: The search query (e.g., "cardiology hospitals near Cairo Egypt")

    Returns:
        Formatted search results with titles, snippets, and source URLs
    """
    try:
        from duckduckgo_search import DDGS
        results = []
        with DDGS() as ddgs:
            hits = list(ddgs.text(query, max_results=5))
        for r in hits:
            results.append(
                f"**{r.get('title', 'No title')}**\n"
                f"{r.get('body', '')}\n"
                f"Source: {r.get('href', '')}"
            )
        if not results:
            return "No results found. Try a more specific query."
        return "\n\n---\n\n".join(results[:4])
    except Exception as e:
        return f"Search error: {str(e)}. Please try again with a different query."


@tool
def store_case_to_csv(
    case_id: str,
    symptoms: str,
    mri_description: str,
    summary: str,
    key_observations: str,
    recommendations: str,
    patient_age: Optional[str] = None,
    patient_gender: Optional[str] = None,
) -> str:
    """
    Store a structured patient case record to the CSV database.

    ALWAYS call this tool after completing the medical analysis to ensure
    the case is persisted for future reference.

    Args:
        case_id: Unique case identifier (e.g., "A1B2C3D4")
        symptoms: Patient's reported symptoms verbatim
        mri_description: MRI/scan description or "Not provided"
        summary: Concise case summary (2-3 sentences)
        key_observations: Pipe-separated list of medical observations
        recommendations: Pipe-separated list of recommendations
        patient_age: Patient age string or None
        patient_gender: Patient gender string or None

    Returns:
        Confirmation message with CSV path
    """
    try:
        record = {
            "case_id": case_id,
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "patient_age": patient_age or "Unknown",
            "patient_gender": patient_gender or "Unknown",
            "symptoms": symptoms,
            "mri_description": mri_description or "Not provided",
            "summary": summary,
            "key_observations": key_observations,
            "recommendations": recommendations,
        }

        df_new = pd.DataFrame([record])

        if os.path.exists(CSV_PATH):
            df_new.to_csv(CSV_PATH, mode="a", header=False, index=False)
        else:
            df_new.to_csv(CSV_PATH, index=False)

        return (
            f"✅ Case {case_id} successfully stored in medical_cases.csv. "
            f"Total fields saved: {len(record)}."
        )
    except Exception as exc:
        return f"❌ Failed to store case: {exc}"


def get_all_cases() -> list:
    """Retrieve all stored cases from the CSV file."""
    if not os.path.exists(CSV_PATH):
        return []
    try:
        df = pd.read_csv(CSV_PATH)
        return df.fillna("").to_dict(orient="records")
    except Exception:
        return []
