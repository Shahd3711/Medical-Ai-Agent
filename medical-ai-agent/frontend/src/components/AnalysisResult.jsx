function renderAnalysis(text) {
  if (!text) return null

  // Split into lines and render with basic markdown-like formatting
  const lines = text.split('\n')
  const elements = []
  let key = 0

  for (const line of lines) {
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={key++} style={{
          fontFamily: 'var(--font-ui)',
          fontSize: '11px',
          fontWeight: 700,
          color: 'var(--accent)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          margin: '1.2rem 0 0.4rem',
          borderBottom: '1px solid var(--border-card)',
          paddingBottom: '4px',
        }}>
          {line.replace('## ', '')}
        </h3>
      )
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={key++} style={{
          fontFamily: 'var(--font-display)',
          fontSize: '1.1rem',
          color: 'var(--text-primary)',
          margin: '1rem 0 0.5rem',
        }}>
          {line.replace('# ', '')}
        </h2>
      )
    } else if (line.startsWith('- ') || line.startsWith('• ')) {
      const content = line.replace(/^[-•] /, '')
      const isBold = content.startsWith('**')
      elements.push(
        <div key={key++} style={{
          display: 'flex',
          gap: '8px',
          padding: '3px 0',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          color: 'var(--text-primary)',
          lineHeight: 1.6,
        }}>
          <span style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '1px' }}>›</span>
          <span dangerouslySetInnerHTML={{ __html: formatInline(content) }} />
        </div>
      )
    } else if (line.startsWith('⚠️')) {
      elements.push(
        <div key={key++} className="disclaimer-banner" style={{ marginTop: '1rem' }}>
          <span>{line}</span>
        </div>
      )
    } else if (line.trim() === '') {
      elements.push(<div key={key++} style={{ height: '4px' }} />)
    } else {
      elements.push(
        <p key={key++} style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          color: 'var(--text-primary)',
          lineHeight: 1.7,
          margin: '2px 0',
        }}
        dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      )
    }
  }

  return elements
}

function formatInline(text) {
  // Bold: **text**
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-primary);font-weight:700">$1</strong>')
    .replace(/`(.*?)`/g, '<code style="background:rgba(0,212,170,0.08);padding:1px 4px;border-radius:3px;font-size:12px;color:var(--accent)">$1</code>')
}

export default function AnalysisResult({ result }) {
  if (!result) return null

  const { case_id, analysis, tools_used = [], timestamp, disclaimer } = result

  const time = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : ''

  return (
    <div className="card result-container">
      {/* Header */}
      <div className="result-header">
        <div className="result-meta">
          <span className="badge badge-case">Case #{case_id}</span>
          {tools_used.map(t => (
            <span key={t} className="badge badge-tool">
              {t === 'search_medical_info'  ? '🔍 Search' : ''}
              {t === 'store_case_to_csv'    ? '💾 CSV Stored' : ''}
              {t !== 'search_medical_info' && t !== 'store_case_to_csv' ? `🔧 ${t}` : ''}
            </span>
          ))}
          {time && <span className="badge badge-time">{time}</span>}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="disclaimer-banner">
        <span style={{ fontSize: '1rem', flexShrink: 0 }}>⚠️</span>
        <span>{disclaimer || 'This is not a medical diagnosis. Consult a doctor.'}</span>
      </div>

      {/* Analysis Body */}
      <div className="analysis-body">
        {renderAnalysis(analysis)}
      </div>
    </div>
  )
}
