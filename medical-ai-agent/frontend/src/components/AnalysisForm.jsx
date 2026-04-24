import { useState } from 'react'
import ImageUpload from './ImageUpload'
import { analyzeCase, analyzeCaseWithImage } from '../api/client'

export default function AnalysisForm({ onResult, onLoading }) {
  const [symptoms, setSymptoms] = useState('')
  const [mriDesc, setMriDesc] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('')
  const [history, setHistory] = useState('')
  const [searchHospitals, setSearchHospitals] = useState(false)
  const [location, setLocation] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!symptoms.trim()) {
      setError('Symptoms are required.')
      return
    }
    setError('')
    onLoading(true)
    onResult(null)

    try {
      let result

      if (imageFile) {
        // Use multipart upload endpoint when image is present
        const fd = new FormData()
        fd.append('symptoms', symptoms)
        if (mriDesc)          fd.append('mri_description', mriDesc)
        if (age)              fd.append('patient_age', age)
        if (gender)           fd.append('patient_gender', gender)
        if (history)          fd.append('medical_history', history)
        fd.append('search_hospitals', String(searchHospitals))
        if (searchHospitals && location) fd.append('location', location)
        fd.append('image', imageFile)
        result = await analyzeCaseWithImage(fd)
      } else {
        // JSON endpoint
        const payload = {
          symptoms,
          mri_description:  mriDesc  || null,
          search_hospitals: searchHospitals,
          location:         (searchHospitals && location) ? location : null,
          patient_info: (age || gender || history) ? {
            age:             age     ? parseInt(age, 10) : null,
            gender:          gender  || null,
            medical_history: history || null,
          } : null,
        }
        result = await analyzeCase(payload)
      }

      onResult(result)
    } catch (err) {
      setError(err.message || 'Something went wrong. Is the backend running?')
    } finally {
      onLoading(false)
    }
  }

  return (
    <div className="card">
      <h2 className="card-title">
        <span className="icon">📋</span> Patient Case
      </h2>

      <form onSubmit={handleSubmit} noValidate>
        {/* Symptoms */}
        <div className="field">
          <label>Symptoms <span className="required">*</span></label>
          <textarea
            value={symptoms}
            onChange={e => setSymptoms(e.target.value)}
            placeholder="Describe the patient's symptoms in detail…&#10;e.g. persistent headache for 3 days, dizziness, nausea"
            rows={4}
          />
        </div>

        {/* MRI Description */}
        <div className="field">
          <label>MRI / Scan Description</label>
          <textarea
            value={mriDesc}
            onChange={e => setMriDesc(e.target.value)}
            placeholder="Enter radiologist notes or scan description…&#10;e.g. T2 hyperintensity in left temporal lobe"
            rows={3}
          />
        </div>

        {/* Image Upload */}
        <div className="field">
          <label>Medical Image (optional)</label>
          <ImageUpload onImageChange={setImageFile} />
        </div>

        <div className="section-divider" />

        {/* Patient Info */}
        <div className="field">
          <label>Patient Info</label>
          <div className="field-row">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Age</label>
              <input
                type="number"
                value={age}
                onChange={e => setAge(e.target.value)}
                placeholder="e.g. 42"
                min="0" max="130"
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Gender</label>
              <select value={gender} onChange={e => setGender(e.target.value)}>
                <option value="">— Select —</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <div className="field">
          <label>Medical History</label>
          <input
            type="text"
            value={history}
            onChange={e => setHistory(e.target.value)}
            placeholder="e.g. hypertension, diabetes, prior surgeries…"
          />
        </div>

        <div className="section-divider" />

        {/* Hospital Search Toggle */}
        <label
          className={`toggle-field${searchHospitals ? ' active' : ''}`}
          onClick={() => setSearchHospitals(v => !v)}
        >
          <div className={`toggle-switch`} />
          <span className="toggle-label">🏥 Search nearby hospitals</span>
        </label>

        {searchHospitals && (
          <div className="field" style={{ marginTop: '0.75rem' }}>
            <label>Location</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="e.g. Cairo, Egypt"
            />
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            marginTop: '0.75rem',
            padding: '10px 12px',
            background: 'var(--red-dim)',
            border: '1px solid rgba(239,68,68,0.25)',
            borderRadius: 'var(--radius)',
            color: 'var(--red)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
          }}>
            ⚠️ {error}
          </div>
        )}

        <button type="submit" className="btn-primary">
          <span>⚡</span> Run Analysis
        </button>
      </form>
    </div>
  )
}
