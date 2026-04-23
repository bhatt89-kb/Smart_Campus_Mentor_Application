import { useState, useRef, useEffect } from 'react'
import { askQuestion, sendFeedback } from '../api.js'

const EXAMPLES = [
  { icon: '📅', text: 'What is the minimum attendance to sit for exams?' },
  { icon: '🏢', text: 'What companies visited for CSE placements in 2024?' },
  { icon: '📈', text: 'How does attendance affect placement eligibility?' },
  { icon: '🌙', text: 'What are the hostel curfew timings?' },
  { icon: '🎯', text: 'Explain the grading scheme and CGPA calculation.' },
  { icon: '💰', text: 'What is the fee structure for the MBA program?' },
]

const DOC_BADGE = {
  syllabus:  { bg: '#ede9fe', color: '#6d28d9', label: 'Syllabus'  },
  placement: { bg: '#dcfce7', color: '#15803d', label: 'Placement' },
  rules:     { bg: '#ffedd5', color: '#c2410c', label: 'Rules'     },
  hostel:    { bg: '#fce7f3', color: '#9d174d', label: 'Hostel'    },
  general:   { bg: '#f1f5f9', color: '#475569', label: 'General'   },
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, padding: '4px 2px', alignItems: 'center' }}>
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
    </div>
  )
}

function ConfPill({ confidence, answered }) {
  const high   = answered && confidence >= 0.75
  const medium = answered && confidence >= 0.5 && confidence < 0.75
  const low    = !answered || confidence < 0.5
  const [bg, color, label] = high
    ? ['#dcfce7', '#15803d', '✓ High confidence']
    : medium
    ? ['#fef9c3', '#a16207', '~ Medium confidence']
    : ['#fee2e2', '#b91c1c', '✗ Low confidence']
  return (
    <span style={{
      background: bg, color, padding: '2px 10px', borderRadius: 99,
      fontSize: '.68rem', fontWeight: 700, letterSpacing: '.02em',
      display: 'inline-flex', alignItems: 'center', gap: 4,
    }}>
      {label} · {confidence.toFixed(2)}
    </span>
  )
}

export default function Chat() {
  const [query, setQuery]     = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [docType, setDocType] = useState('')
  const [dept, setDept]       = useState('')
  const [year, setYear]       = useState('')
  const [fbState, setFbState] = useState({})   // record_id -> 'up'|'down'
  const bottomRef             = useRef(null)
  const inputRef              = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, loading])

  const submit = async (text) => {
    const q = (text ?? query).trim()
    if (!q || loading) return
    setLoading(true); setError('')
    try {
      const apiHistory = history.map(h => ({ query: h.query, answer: h.answer }))
      const result = await askQuestion({
        query: q,
        doc_type:   docType || null,
        department: dept    || null,
        year:       year    || null,
        history:    apiHistory,
      })
      setHistory(prev => [...prev, { query: q, ...result }])
      setQuery('')
    } catch (e) {
      setError(`Couldn't reach the backend — make sure it's running and you've run ingest.py. (${e.message})`)
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const handleFeedback = async (record_id, fb) => {
    setFbState(s => ({ ...s, [record_id]: fb }))
    await sendFeedback(record_id, fb)
  }

  const hasFilters = docType || dept || year

  return (
    <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start', height: 'calc(100vh - 90px)' }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: 248, flexShrink: 0,
        display: 'flex', flexDirection: 'column', gap: '1rem',
        height: '100%', overflowY: 'auto',
      }}>

        {/* Filters card */}
        <div style={card}>
          <SectionLabel>🔍 Filters</SectionLabel>
          {hasFilters && (
            <button
              onClick={() => { setDocType(''); setDept(''); setYear('') }}
              style={{
                fontSize: '.7rem', color: 'var(--brand)', background: 'var(--brand-light)',
                border: 'none', borderRadius: 99, padding: '2px 10px',
                cursor: 'pointer', fontWeight: 600, marginBottom: 8,
              }}
            >
              ✕ Clear filters
            </button>
          )}
          <FilterField label="Doc Type">
            <StyledSelect value={docType} onChange={e => setDocType(e.target.value)}>
              <option value="">All types</option>
              {['syllabus','rules','placement','hostel'].map(v =>
                <option key={v} value={v}>{v.charAt(0).toUpperCase()+v.slice(1)}</option>)}
            </StyledSelect>
          </FilterField>
          <FilterField label="Department">
            <StyledSelect value={dept} onChange={e => setDept(e.target.value)}>
              <option value="">All departments</option>
              {['cse','ece','me','civil','it','eee','mba','mca'].map(v =>
                <option key={v} value={v}>{v.toUpperCase()}</option>)}
            </StyledSelect>
          </FilterField>
          <FilterField label="Year">
            <StyledSelect value={year} onChange={e => setYear(e.target.value)}>
              <option value="">All years</option>
              {['2024','2023','2022'].map(v => <option key={v} value={v}>{v}</option>)}
            </StyledSelect>
          </FilterField>
        </div>

        {/* Quick questions */}
        <div style={card}>
          <SectionLabel>💡 Quick questions</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {EXAMPLES.map(ex => (
              <button
                key={ex.text}
                onClick={() => submit(ex.text)}
                disabled={loading}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 7,
                  textAlign: 'left', background: 'var(--surface-2)',
                  border: '1px solid var(--border)', borderRadius: 10,
                  padding: '7px 10px', cursor: loading ? 'default' : 'pointer',
                  fontSize: '.75rem', color: 'var(--text-2)', lineHeight: 1.45,
                  transition: 'all .15s', opacity: loading ? .5 : 1,
                }}
                onMouseEnter={e => { if (!loading) { e.currentTarget.style.background='var(--brand-light)'; e.currentTarget.style.borderColor='var(--brand)'; e.currentTarget.style.color='var(--brand-dark)' }}}
                onMouseLeave={e => { e.currentTarget.style.background='var(--surface-2)'; e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.color='var(--text-2)' }}
              >
                <span style={{ flexShrink: 0, marginTop: 1 }}>{ex.icon}</span>
                <span>{ex.text}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Clear memory */}
        {history.length > 0 && (
          <button
            onClick={() => setHistory([])}
            style={{
              background: 'var(--red-bg)', border: '1px solid #fecaca',
              borderRadius: 10, padding: '8px', cursor: 'pointer',
              color: 'var(--red)', fontSize: '.78rem', fontWeight: 600,
              width: '100%',
            }}
          >
            🗑 Clear conversation
          </button>
        )}
      </aside>

      {/* ── Chat column ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem', height: '100%', minWidth: 0 }}>

        {/* Messages area */}
        <div style={{
          ...card,
          flex: 1, overflowY: 'auto', padding: '1.25rem',
          display: 'flex', flexDirection: 'column', gap: '1.5rem',
        }}>

          {/* Empty state */}
          {history.length === 0 && !loading && (
            <div style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', padding: '2rem',
              color: 'var(--text-3)',
            }}>
              <div style={{
                width: 72, height: 72, borderRadius: 20,
                background: 'linear-gradient(135deg, var(--brand-light), #ddd6fe)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '2rem', marginBottom: '1rem',
                boxShadow: '0 4px 20px var(--brand-glow)',
              }}>🎓</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-2)', marginBottom: 6 }}>
                Hey! What do you want to know?
              </div>
              <div style={{ fontSize: '.83rem', maxWidth: 320, lineHeight: 1.6 }}>
                Ask about attendance, placements, hostel rules, fees, grading — anything about your university.
              </div>
              <div style={{
                marginTop: '1.5rem', display: 'flex', flexWrap: 'wrap',
                gap: 8, justifyContent: 'center', maxWidth: 420,
              }}>
                {['Attendance policy', 'Placement stats', 'Hostel rules', 'Fee structure'].map(s => (
                  <button
                    key={s}
                    onClick={() => submit(s)}
                    style={{
                      background: 'var(--brand-light)', color: 'var(--brand-dark)',
                      border: '1px solid #c4b5fd', borderRadius: 99,
                      padding: '5px 14px', cursor: 'pointer',
                      fontSize: '.78rem', fontWeight: 600,
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversation turns */}
          {history.map((turn, i) => (
            <div key={i} className="msg-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

              {/* User message */}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{
                  background: 'linear-gradient(135deg, #4f46e5, #6c63ff)',
                  color: '#fff', borderRadius: '18px 18px 4px 18px',
                  padding: '10px 16px', maxWidth: '72%',
                  fontSize: '.9rem', lineHeight: 1.55,
                  boxShadow: '0 4px 14px rgba(79,70,229,.3)',
                  fontWeight: 500,
                }}>
                  {turn.query}
                </div>
              </div>

              {/* Assistant message */}
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                  background: 'linear-gradient(135deg, #4f46e5, #8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1rem', boxShadow: '0 2px 8px var(--brand-glow)',
                  marginTop: 2,
                }}>🎓</div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Sub-query decomposition */}
                  {turn.sub_queries?.length > 1 && (
                    <div style={{
                      fontSize: '.72rem', color: 'var(--text-3)',
                      fontStyle: 'italic', marginBottom: 6,
                      display: 'flex', alignItems: 'center', gap: 5,
                    }}>
                      <span>🔀</span>
                      <span>Split into: {turn.sub_queries.map(q => `"${q}"`).join(' · ')}</span>
                    </div>
                  )}

                  {/* Answer bubble */}
                  <div style={{
                    background: turn.answered ? '#f0fdf4' : '#fffbeb',
                    border: `1px solid ${turn.answered ? '#bbf7d0' : '#fde68a'}`,
                    borderRadius: '4px 18px 18px 18px',
                    padding: '12px 16px',
                    fontSize: '.88rem', lineHeight: 1.7,
                    whiteSpace: 'pre-wrap', color: 'var(--text)',
                    marginBottom: 8,
                  }}>
                    {turn.answer}
                  </div>

                  {/* Footer row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <ConfPill confidence={turn.confidence} answered={turn.answered} />

                    {/* Sources */}
                    {turn.sources?.length > 0 && (
                      <details>
                        <summary style={{
                          cursor: 'pointer', color: 'var(--brand)',
                          fontSize: '.75rem', fontWeight: 600,
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '2px 10px', borderRadius: 99,
                          background: 'var(--brand-light)',
                          userSelect: 'none',
                        }}>
                          📂 {turn.sources.length} source{turn.sources.length !== 1 ? 's' : ''}
                        </summary>
                        <div style={{
                          marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6,
                        }}>
                          {turn.sources.map((src, j) => {
                            const b = DOC_BADGE[src.doc_type] || DOC_BADGE.general
                            return (
                              <div key={j} style={{
                                background: 'var(--surface-2)',
                                border: '1px solid var(--border)',
                                borderRadius: 10, padding: '9px 13px',
                                fontSize: '.78rem',
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, flexWrap: 'wrap' }}>
                                  <span style={{
                                    background: b.bg, color: b.color,
                                    padding: '1px 8px', borderRadius: 99,
                                    fontWeight: 700, fontSize: '.68rem',
                                  }}>
                                    {b.label}
                                  </span>
                                  <span style={{ fontWeight: 600, color: 'var(--text)' }}>{src.source}</span>
                                  <span style={{ color: 'var(--text-3)' }}>p.{src.page}</span>
                                  {src.department !== 'all' && (
                                    <span style={{ color: 'var(--text-3)' }}>{src.department.toUpperCase()}</span>
                                  )}
                                  {src.year !== 'all' && (
                                    <span style={{ color: 'var(--text-3)' }}>{src.year}</span>
                                  )}
                                </div>
                                <div style={{ color: 'var(--text-2)', lineHeight: 1.5 }}>
                                  {src.preview}…
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </details>
                    )}

                    {/* Feedback */}
                    <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
                      {[['up','👍','Helpful'],['down','👎','Not helpful']].map(([val, emoji, label]) => {
                        const active = fbState[turn.record_id] === val
                        return (
                          <button
                            key={val}
                            onClick={() => handleFeedback(turn.record_id, val)}
                            title={label}
                            style={{
                              background: active ? (val === 'up' ? '#dcfce7' : '#fee2e2') : 'var(--surface-2)',
                              border: `1px solid ${active ? (val === 'up' ? '#86efac' : '#fca5a5') : 'var(--border)'}`,
                              borderRadius: 8, padding: '3px 10px',
                              cursor: 'pointer', fontSize: '.75rem',
                              color: active ? (val === 'up' ? '#15803d' : '#b91c1c') : 'var(--text-3)',
                              fontWeight: active ? 700 : 400,
                              transition: 'all .15s',
                            }}
                          >
                            {emoji} {label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="msg-in" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div style={{
                width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                background: 'linear-gradient(135deg, #4f46e5, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1rem',
              }}>🎓</div>
              <div style={{
                background: 'var(--surface-3)', border: '1px solid var(--border)',
                borderRadius: '4px 18px 18px 18px',
                padding: '12px 16px',
              }}>
                <TypingDots />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Error banner */}
        {error && (
          <div style={{
            background: 'var(--red-bg)', border: '1px solid #fecaca',
            borderRadius: 10, padding: '10px 14px',
            color: 'var(--red)', fontSize: '.82rem',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span>⚠️</span>
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              style={{ marginLeft: 'auto', background: 'none', border: 'none',
                cursor: 'pointer', color: 'var(--red)', fontSize: '1rem', lineHeight: 1 }}
            >×</button>
          </div>
        )}

        {/* Input bar */}
        <div style={{
          ...card,
          padding: '10px 10px 10px 16px',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {hasFilters && (
            <div style={{
              display: 'flex', gap: 4, flexShrink: 0, flexWrap: 'wrap',
            }}>
              {[docType && `📄 ${docType}`, dept && `🏫 ${dept.toUpperCase()}`, year && `📅 ${year}`]
                .filter(Boolean).map(tag => (
                  <span key={tag} style={{
                    background: 'var(--brand-light)', color: 'var(--brand-dark)',
                    borderRadius: 99, padding: '2px 8px',
                    fontSize: '.68rem', fontWeight: 600,
                  }}>{tag}</span>
                ))}
            </div>
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && submit()}
            placeholder="Ask anything about your university…"
            style={{
              flex: 1, border: 'none', outline: 'none',
              fontSize: '.92rem', color: 'var(--text)',
              background: 'transparent', padding: '4px 0',
              minWidth: 0,
            }}
          />
          <button
            onClick={() => submit()}
            disabled={loading || !query.trim()}
            style={{
              flexShrink: 0,
              padding: '9px 20px',
              background: loading || !query.trim()
                ? 'var(--surface-3)'
                : 'linear-gradient(135deg, #4f46e5, #6c63ff)',
              color: loading || !query.trim() ? 'var(--text-3)' : '#fff',
              border: 'none', borderRadius: 10,
              cursor: loading || !query.trim() ? 'default' : 'pointer',
              fontWeight: 700, fontSize: '.85rem',
              transition: 'all .18s',
              boxShadow: loading || !query.trim() ? 'none' : '0 4px 12px rgba(79,70,229,.35)',
            }}
          >
            {loading ? 'Thinking…' : 'Ask →'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Small helpers ── */
function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: '.68rem', fontWeight: 700, color: 'var(--text-3)',
      textTransform: 'uppercase', letterSpacing: '.08em',
      marginBottom: '.65rem',
    }}>
      {children}
    </div>
  )
}

function FilterField({ label, children }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <label style={{ display: 'block', fontSize: '.72rem', color: 'var(--text-2)', marginBottom: 4, fontWeight: 500 }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function StyledSelect({ value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={onChange}
      style={{
        width: '100%', padding: '6px 10px', borderRadius: 8,
        border: '1px solid var(--border)', fontSize: '.8rem',
        background: 'var(--surface)', color: 'var(--text)',
        outline: 'none', cursor: 'pointer',
        appearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239499b5' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 10px center',
        paddingRight: 28,
      }}
    >
      {children}
    </select>
  )
}

const card = {
  background: 'var(--surface)',
  borderRadius: 'var(--radius)',
  border: '1px solid var(--border)',
  boxShadow: 'var(--shadow-sm)',
  padding: '1rem',
}
