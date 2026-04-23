import { useState, useRef } from 'react'
import { uploadPDF } from '../api.js'

const NAMING_GUIDE = [
  { file: 'syllabus_cse_2024.pdf', type: 'syllabus',  dept: 'cse', year: '2024' },
  { file: 'placement_2023.pdf',    type: 'placement', dept: 'all', year: '2023' },
  { file: 'hostel_rules.pdf',      type: 'hostel',    dept: 'all', year: 'all'  },
  { file: 'rules.pdf',             type: 'rules',     dept: 'all', year: 'all'  },
]

const TYPE_COLORS = {
  syllabus:  { bg: '#ede9fe', color: '#6d28d9' },
  placement: { bg: '#dcfce7', color: '#15803d' },
  hostel:    { bg: '#fce7f3', color: '#9d174d' },
  rules:     { bg: '#ffedd5', color: '#c2410c' },
}

export default function Upload() {
  const [dragging, setDragging]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [queue, setQueue]         = useState([])   // { name, status: 'pending'|'done'|'error', result?, error? }
  const [globalError, setGlobalError] = useState('')
  const inputRef = useRef()

  const handleFiles = async (files) => {
    const pdfs = [...files].filter(f => f.name.toLowerCase().endsWith('.pdf'))
    if (!pdfs.length) { setGlobalError('Please select PDF files only.'); return }
    setGlobalError('')

    // Add to queue as pending
    const newItems = pdfs.map(f => ({ name: f.name, status: 'pending' }))
    setQueue(prev => [...newItems, ...prev])

    for (let idx = 0; idx < pdfs.length; idx++) {
      const file = pdfs[idx]
      setUploading(true)
      try {
        const result = await uploadPDF(file)
        setQueue(prev => prev.map(item =>
          item.name === file.name && item.status === 'pending'
            ? { ...item, status: 'done', result, ts: new Date().toLocaleTimeString() }
            : item
        ))
      } catch (e) {
        setQueue(prev => prev.map(item =>
          item.name === file.name && item.status === 'pending'
            ? { ...item, status: 'error', error: e.message }
            : item
        ))
      } finally {
        if (idx === pdfs.length - 1) setUploading(false)
      }
    }
  }

  const onDrop = (e) => {
    e.preventDefault(); setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Page header */}
      <div>
        <h2 style={{ margin: 0, color: 'var(--text)', fontSize: '1.15rem', fontWeight: 800 }}>
          Upload Documents
        </h2>
        <p style={{ margin: '4px 0 0', color: 'var(--text-3)', fontSize: '.82rem' }}>
          Add PDFs directly to the Endee index — no need to re-run{' '}
          <code style={{
            background: 'var(--surface-3)', padding: '1px 6px',
            borderRadius: 5, fontSize: '.78rem', color: 'var(--brand-dark)',
            fontFamily: 'monospace',
          }}>
            ingest.py
          </code>
        </p>
      </div>

      {/* Drop zone */}
      <div
        onClick={() => !uploading && inputRef.current.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          border: `2px dashed ${dragging ? 'var(--brand)' : uploading ? 'var(--brand)' : 'var(--border)'}`,
          borderRadius: 16,
          padding: '3rem 2rem',
          textAlign: 'center',
          cursor: uploading ? 'wait' : 'pointer',
          background: dragging
            ? 'var(--brand-light)'
            : uploading
            ? 'var(--surface-3)'
            : 'var(--surface)',
          transition: 'all .2s',
          animation: dragging ? 'pulse-border 1s infinite' : 'none',
          boxShadow: dragging ? '0 0 0 4px var(--brand-glow)' : 'var(--shadow-sm)',
        }}
      >
        <div style={{
          width: 64, height: 64, borderRadius: 16, margin: '0 auto 1rem',
          background: dragging
            ? 'linear-gradient(135deg, var(--brand), #8b5cf6)'
            : 'var(--surface-3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.8rem', transition: 'all .2s',
          boxShadow: dragging ? '0 8px 24px var(--brand-glow)' : 'none',
        }}>
          {uploading ? '⏳' : dragging ? '📥' : '📄'}
        </div>

        <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '1rem', marginBottom: 5 }}>
          {uploading
            ? 'Uploading your files…'
            : dragging
            ? 'Drop to upload!'
            : 'Drop PDFs here or click to browse'}
        </div>
        <div style={{ fontSize: '.8rem', color: 'var(--text-3)' }}>
          Supports multiple files · PDF only
        </div>

        {!uploading && (
          <div style={{
            marginTop: '1rem',
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'var(--brand-light)', color: 'var(--brand-dark)',
            border: '1px solid #c4b5fd', borderRadius: 99,
            padding: '5px 16px', fontSize: '.78rem', fontWeight: 600,
          }}>
            📂 Choose files
          </div>
        )}

        <input
          ref={inputRef} type="file" accept=".pdf" multiple
          style={{ display: 'none' }}
          onChange={e => handleFiles(e.target.files)}
        />
      </div>

      {/* Global error */}
      {globalError && (
        <div style={{
          background: 'var(--red-bg)', border: '1px solid #fecaca',
          borderRadius: 10, padding: '10px 14px',
          color: 'var(--red)', fontSize: '.83rem',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span>⚠️</span>
          <span>{globalError}</span>
          <button
            onClick={() => setGlobalError('')}
            style={{ marginLeft: 'auto', background: 'none', border: 'none',
              cursor: 'pointer', color: 'var(--red)', fontSize: '1rem' }}
          >×</button>
        </div>
      )}

      {/* Upload queue */}
      {queue.length > 0 && (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{
            padding: '10px 16px', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <span style={{ fontWeight: 700, color: 'var(--text)', fontSize: '.85rem' }}>
              Uploaded Files
            </span>
            <button
              onClick={() => setQueue([])}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-3)', fontSize: '.75rem',
              }}
            >
              Clear list
            </button>
          </div>

          {queue.map((item, i) => (
            <div key={i} style={{
              padding: '12px 16px',
              borderBottom: i < queue.length - 1 ? '1px solid var(--border)' : 'none',
              background: i % 2 === 0 ? 'transparent' : 'var(--surface-2)',
            }}>
              {item.status === 'pending' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: 'var(--surface-3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '.9rem',
                  }}>⏳</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '.85rem', color: 'var(--text)' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '.72rem', color: 'var(--text-3)' }}>Uploading…</div>
                  </div>
                </div>
              )}

              {item.status === 'error' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: 'var(--red-bg)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '.9rem',
                  }}>❌</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '.85rem', color: 'var(--text)' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '.72rem', color: 'var(--red)' }}>{item.error}</div>
                  </div>
                </div>
              )}

              {item.status === 'done' && item.result && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                    background: '#dcfce7',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '.9rem',
                  }}>✅</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      marginBottom: 5, flexWrap: 'wrap',
                    }}>
                      <span style={{ fontWeight: 700, fontSize: '.85rem', color: 'var(--text)' }}>
                        {item.result.filename}
                      </span>
                      <span style={{ fontSize: '.7rem', color: 'var(--text-3)' }}>{item.ts}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {[
                        { label: item.result.doc_type, style: TYPE_COLORS[item.result.doc_type] || { bg: '#f1f5f9', color: '#475569' } },
                      ].map(({ label, style }) => (
                        <span key={label} style={{
                          background: style.bg, color: style.color,
                          padding: '1px 8px', borderRadius: 99,
                          fontSize: '.7rem', fontWeight: 700,
                        }}>{label}</span>
                      ))}
                      {[
                        item.result.department !== 'all' && `dept: ${item.result.department}`,
                        item.result.year !== 'all' && `year: ${item.result.year}`,
                        `${item.result.pages} pages`,
                        `${item.result.chunks} chunks`,
                      ].filter(Boolean).map(tag => (
                        <span key={tag} style={{
                          background: 'var(--surface-3)', color: 'var(--text-2)',
                          padding: '1px 8px', borderRadius: 99,
                          fontSize: '.7rem', fontWeight: 500,
                        }}>{tag}</span>
                      ))}
                    </div>
                    {item.result.message && (
                      <div style={{ fontSize: '.75rem', color: '#15803d', marginTop: 4 }}>
                        {item.result.message}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Naming guide */}
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{
          padding: '10px 16px', borderBottom: '1px solid var(--border)',
          background: 'var(--surface-2)',
        }}>
          <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '.85rem' }}>
            📋 Filename Naming Guide
          </div>
          <div style={{ fontSize: '.75rem', color: 'var(--text-3)', marginTop: 2 }}>
            Name files like this for automatic metadata detection
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.78rem' }}>
            <thead>
              <tr style={{ background: 'var(--surface-2)' }}>
                {['Filename', 'doc_type', 'department', 'year'].map(h => (
                  <th key={h} style={{
                    padding: '8px 14px', textAlign: 'left',
                    color: 'var(--text-3)', fontWeight: 600, fontSize: '.72rem',
                    textTransform: 'uppercase', letterSpacing: '.05em',
                    borderBottom: '1px solid var(--border)',
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NAMING_GUIDE.map((row, i) => {
                const tc = TYPE_COLORS[row.type] || { bg: '#f1f5f9', color: '#475569' }
                return (
                  <tr key={i} style={{
                    borderBottom: i < NAMING_GUIDE.length - 1 ? '1px solid var(--border)' : 'none',
                    background: i % 2 === 0 ? 'transparent' : 'var(--surface-2)',
                  }}>
                    <td style={{ padding: '9px 14px' }}>
                      <code style={{
                        background: 'var(--brand-light)', color: 'var(--brand-dark)',
                        padding: '2px 8px', borderRadius: 6,
                        fontSize: '.75rem', fontFamily: 'monospace',
                      }}>
                        {row.file}
                      </code>
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      <span style={{
                        background: tc.bg, color: tc.color,
                        padding: '1px 8px', borderRadius: 99,
                        fontWeight: 700, fontSize: '.72rem',
                      }}>
                        {row.type}
                      </span>
                    </td>
                    <td style={{ padding: '9px 14px', color: row.dept === 'all' ? 'var(--text-3)' : 'var(--text)' }}>
                      {row.dept === 'all'
                        ? <span style={{ color: 'var(--text-3)' }}>all</span>
                        : <span style={{
                            background: '#dbeafe', color: '#1d4ed8',
                            padding: '1px 8px', borderRadius: 99,
                            fontWeight: 600, fontSize: '.72rem',
                          }}>{row.dept}</span>
                      }
                    </td>
                    <td style={{ padding: '9px 14px', color: row.year === 'all' ? 'var(--text-3)' : 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                      {row.year}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
