"""
Medical AI Assistant — FastAPI Backend

Endpoints:
  POST /api/analyze          – JSON body analysis
  POST /api/analyze/upload   – Multipart form with optional image upload
  GET  /api/cases            – List all stored CSV cases
  GET  /api/health           – Health check
"""

import base64
import os
from typing import Optional

from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware

from models import AnalyzeRequest, PatientInfo
from agent import run_analysis
from tools import get_all_cases

# ──────────────────────────────────────────────
# App setup
# ──────────────────────────────────────────────
app = FastAPI(
    title="Medical AI Assistant",
    description="Multi-modal Medical AI Agent — LangGraph + Claude",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ──────────────────────────────────────────────
# Routes
# ──────────────────────────────────────────────
@app.get("/api/health")
def health_check():
    return {
        "status":  "healthy",
        "service": "Medical AI Assistant",
        "version": "1.0.0",
    }


@app.post("/api/analyze")
async def analyze_case(request: AnalyzeRequest):
    """
    Analyze a patient case from a JSON body.
    Accepts optional base64 image, MRI description, patient info,
    and a flag to trigger hospital search.
    """
    try:
        patient_info_dict = None
        if request.patient_info:
            patient_info_dict = request.patient_info.model_dump(exclude_none=True)

        result = run_analysis(
            symptoms=request.symptoms,
            mri_description=request.mri_description,
            image_base64=request.image_base64,
            patient_info=patient_info_dict,
            search_hospitals=request.search_hospitals,
            location=request.location,
            session_id=request.session_id,
        )

        return {
            "case_id":    result["case_id"],
            "analysis":   result["response"],
            "tools_used": result["tools_used"],
            "timestamp":  result["timestamp"],
            "disclaimer": "⚠️ This is not a medical diagnosis. Consult a doctor.",
        }

    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(exc)}")


@app.post("/api/analyze/upload")
async def analyze_with_image(
    symptoms:         str            = Form(...),
    mri_description:  Optional[str]  = Form(None),
    patient_age:      Optional[str]  = Form(None),
    patient_gender:   Optional[str]  = Form(None),
    medical_history:  Optional[str]  = Form(None),
    search_hospitals: bool           = Form(False),
    location:         Optional[str]  = Form(None),
    image:            Optional[UploadFile] = File(None),
):
    """
    Analyze a patient case submitted via multipart form.
    Accepts an optional medical image (JPEG/PNG/DICOM preview).
    """
    image_base64 = None
    if image and image.filename:
        raw = await image.read()
        image_base64 = base64.b64encode(raw).decode("utf-8")

    patient_info = None
    if any([patient_age, patient_gender, medical_history]):
        patient_info = {
            "age":             int(patient_age) if patient_age and patient_age.isdigit() else None,
            "gender":          patient_gender,
            "medical_history": medical_history,
        }

    try:
        result = run_analysis(
            symptoms=symptoms,
            mri_description=mri_description,
            image_base64=image_base64,
            patient_info=patient_info,
            search_hospitals=search_hospitals,
            location=location,
        )

        return {
            "case_id":    result["case_id"],
            "analysis":   result["response"],
            "tools_used": result["tools_used"],
            "timestamp":  result["timestamp"],
            "disclaimer": "⚠️ This is not a medical diagnosis. Consult a doctor.",
        }

    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(exc)}")


@app.get("/api/cases")
def list_cases(limit: int = 50, offset: int = 0):
    """
    Retrieve all persisted patient cases from the CSV store.
    Supports pagination via limit/offset query params.
    """
    all_cases = get_all_cases()
    paginated = all_cases[offset : offset + limit]
    return {
        "total":  len(all_cases),
        "offset": offset,
        "limit":  limit,
        "cases":  paginated,
    }


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
