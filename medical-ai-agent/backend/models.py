from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import uuid


class PatientInfo(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    medical_history: Optional[str] = None


class AnalyzeRequest(BaseModel):
    symptoms: str = Field(..., description="Patient's described symptoms")
    mri_description: Optional[str] = Field(None, description="MRI or scan description text")
    patient_info: Optional[PatientInfo] = None
    image_base64: Optional[str] = Field(None, description="Base64-encoded medical image")
    search_hospitals: bool = Field(False, description="Whether to search for nearby hospitals")
    location: Optional[str] = Field(None, description="City/location for hospital search")
    session_id: Optional[str] = Field(default_factory=lambda: str(uuid.uuid4()))


class AnalyzeResponse(BaseModel):
    case_id: str
    analysis: str
    tools_used: List[str]
    timestamp: str
    disclaimer: str = "⚠️ This is not a medical diagnosis. Consult a doctor."


class CasesListResponse(BaseModel):
    total: int
    cases: List[Dict[str, Any]]
