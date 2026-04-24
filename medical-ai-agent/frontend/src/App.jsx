import { useState, useEffect } from 'react'
import AnalysisForm from './components/AnalysisForm'
import AnalysisResult from './components/AnalysisResult'
import CasesHistory from './components/CasesHistory'
import { healthCheck } from './api/client'
import './App.css'

export default function App() {
  const [activeTab, setActiveTab]   = useState('analyze')
  const [result, setResult]         = useState(null)
  const [loading, setLoading]       = useState(false)
  const [backendOk, setBackendOk]   = useState(null)

  // Health check on mount
  useEffect(() => {
    healthCheck()
      .then(() => setBackendOk(true))
      .catch(() => setBackendOk(false))
  }, [])

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">M</div>
          <span className="header-title">
            Med<span>AI</span>
          </span>
          <span className="header-badge">v1.0</span>
        </div>

        <div className="header-status">
          <div
            className="status-dot"
            style={{
              background:  backendOk === false ? 'var(--red)' : 'var(--accent)',
              boxShadow:   backendOk === false ? '0 0 8px var(--red)' : '0 0 8px var(--accent)',
              animation:   backendOk === false ? 'none' : undefined,
            }}
          />
          {backendOk === null
            ? 'Connecting…'
            : backendOk
            ? 'Backend Online'
            : 'Backend Offline'}
        </div>
      </header>

      {/* ── Nav Tabs ── */}
      <nav className="nav-tabs">
        <button
          className={`nav-tab${activeTab === 'analyze' ? ' active' : ''}`}
          onClick={() => setActiveTab('analyze')}
        >
          🩺 Analyze
        </button>
        <button
          className={`nav-tab${activeTab === 'history' ? ' active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          🗂️ Case History
        </button>
      </nav>

      {/* ── Main ── */}
      <main className="main-content">
        {activeTab === 'analyze' ? (
          <div className="analyze-layout">
            {/* Left: Input Form */}
            <AnalysisForm
              onResult={setResult}
              onLoading={setLoading}
            />

            {/* Right: Result or placeholder */}
            <div>
              {loading ? (
                <div className="card loading-state">
                  <div className="loading-spinner" />
                  <span className="loading-text">RUNNING AGENT</span>
                  <span className="loading-steps">
                    Analyzing inputs · Calling tools · Generating report…
                  </span>
                </div>
              ) : result ? (
                <AnalysisResult result={result} />
              ) : (
                <div className="card empty-state">
                  <span className="empty-icon">🧠</span>
                  <p>Analysis will appear here</p>
                  <small>
                    Fill in the patient details and click <strong>Run Analysis</strong>
                  </small>
                </div>
              )}
            </div>
          </div>
        ) : (
          <CasesHistory />
        )}
      </main>
    </div>
  )
}
