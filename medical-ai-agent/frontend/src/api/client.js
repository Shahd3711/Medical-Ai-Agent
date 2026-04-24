const BASE_URL = '/api'

/**
 * Analyze a patient case (JSON body).
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function analyzeCase(payload) {
  const res = await fetch(`${BASE_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Analysis failed')
  }
  return res.json()
}

/**
 * Analyze a patient case with an optional image file (multipart form).
 * @param {FormData} formData
 * @returns {Promise<Object>}
 */
export async function analyzeCaseWithImage(formData) {
  const res = await fetch(`${BASE_URL}/analyze/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Analysis failed')
  }
  return res.json()
}

/**
 * Fetch all stored cases from CSV.
 * @returns {Promise<Object>}
 */
export async function getCases(limit = 50, offset = 0) {
  const res = await fetch(`${BASE_URL}/cases?limit=${limit}&offset=${offset}`)
  if (!res.ok) throw new Error('Failed to load cases')
  return res.json()
}

/**
 * Health check.
 * @returns {Promise<Object>}
 */
export async function healthCheck() {
  const res = await fetch(`${BASE_URL}/health`)
  return res.json()
}
