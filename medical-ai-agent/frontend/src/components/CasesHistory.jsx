import { useState, useEffect } from 'react'
import { getCases } from '../api/client'

export default function CasesHistory() {
  const [data, setData]       = useState({ total: 0, cases: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const [expanded, setExpanded] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const res = await getCases()
      setData(res)
    } catch (e) {
      setError('Could not load cases. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) {
    return (
      <div className="card loading-state">
        <div className="loading-spinner" />
        <span className="loading-text">Loading stored cases…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div style={{
          padding: '1rem',
          background: 'var(--red-dim)',
          border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: 'var(--radius)',
          color: 'var(--red)',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
        }}>
          ⚠️ {error}
        </div>
        <button className="btn-secondary" onClick={load} style={{ marginTop: '1rem' }}>
          ↻ Retry
        </button>
      </div>
    )
  }

  if (data.cases.length === 0) {
    return (
      <div className="card empty-state">
        <span className="empty-icon">🗂️</span>
        <p>No cases stored yet</p>
        <small>Analyze a patient case to see it recorded here</small>
      </div>
    )
  }

  return (
    <div>
      <div className="cases-count">
        Stored records: <span>{data.total}</span>
        <button className="btn-secondary refresh-btn" onClick={load}>↻ Refresh</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {data.cases.map((c, idx) => (
          <div key={c.case_id || idx} className="card" style={{ padding: '1rem 1.25rem' }}>
            {/* Row header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                gap: '12px',
              }}
              onClick={() => setExpanded(expanded === idx ? null : idx)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                <span className="badge badge-case" style={{ flexShrink: 0 }}>
                  #{c.case_id}
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1,
                }}>
                  {c.symptoms?.slice(0, 80)}{c.symptoms?.length > 80 ? '…' : ''}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                {c.patient_age && c.patient_age !== 'Unknown' && (
                  <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10px',
                    color: 'var(--text-muted)',
                  }}>
                    {c.patient_age}y {c.patient_gender !== 'Unknown' ? c.patient_gender : ''}
                  </span>
                )}
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                }}>
                  {c.timestamp?.split('T')[0] || ''}
                </span>
                <span style={{
                  color: 'var(--text-muted)',
                  fontSize: '12px',
                  transform: expanded === idx ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s',
                  display: 'inline-block',
                }}>
                  ▾
                </span>
              </div>
            </div>

            {/* Expanded content */}
            {expanded === idx && (
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-card)', paddingTop: '1rem' }}>
                {c.mri_description && c.mri_description !== 'Not provided' && (
                  <Field label="MRI Description" value={c.mri_description} />
                )}
                <Field label="Summary"          value={c.summary} />
                {c.key_observations && (
                  <Field label="Key Observations" value={c.key_observations} />
                )}
                {c.recommendations && (
                  <Field label="Recommendations" value={c.recommendations} />
                )}
                <div style={{
                  marginTop: '0.75rem',
                  padding: '8px 12px',
                  background: 'var(--amber-dim)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  borderRadius: 'var(--radius)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: 'var(--amber)',
                }}>
                  ⚠️ This is not a medical diagnosis. Consult a doctor.
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function Field({ label, value }) {
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div style={{
        fontSize: '9px',
        fontFamily: 'var(--font-mono)',
        fontWeight: 700,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
        marginBottom: '4px',
      }}>
        {label}
      </div>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '12px',
        color: 'var(--text-primary)',
        lineHeight: 1.6,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {value}
      </div>
    </div>
  )
}
