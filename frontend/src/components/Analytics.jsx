import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts'
import { getAnalytics, clearAnalytics } from '../api.js'

/* ── Custom tooltip ── */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#1a1d2e', border: 'none', borderRadius: 10,
      padding: '8px 14px', boxShadow: '0 8px 24px rgba(0,0,0,.2)',
    }}>
      <div style={{ color: '#9499b5', fontSize: '.72rem', marginBottom: 3 }}>{label}</div>
      <div style={{ color: '#fff', fontWeight: 700, fontSize: '.9rem' }}>
        {payload[0].value}
      </div>
    </div>
  )
}

/* ── KPI card ── */
function KPI({ label, value, icon, accent, sub }) {
  return (
    <div style={{
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
      padding: '1rem 1.25rem', flex: 1, minWidth: 110,
      display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <div style={{ fontSize: '1rem', marginBottom: 2 }}>{icon}</div>
      <div style={{
        fontSize: '1.8rem', fontWeight: 800, lineHeight: 1,
        color: accent || 'var(--brand)',
      }}>
        {value ?? '—'}
      </div>
      <div style={{ fontSize: '.73rem', color: 'var(--text-2)', fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: '.68rem', color: 'var(--text-3)' }}>{sub}</div>}
    </div>
  )
}

/* ── Chart card ── */
function ChartCard({ title, children }) {
  return (
    <div style={{
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
      padding: '1.1rem 1.25rem',
    }}>
      <div style={{
        fontWeight: 700, color: 'var(--text)', fontSize: '.82rem',
        marginBottom: '1rem', letterSpacing: '.01em',
      }}>
        {title}
      </div>
      {children}
    </div>
  )
}

const CONF_COLORS = { low: '#ef4444', medium: '#f59e0b', high: '#10b981' }
const TOPIC_PALETTE = ['#6c63ff','#8b5cf6','#a78bfa','#c4b5fd','#ddd6fe']

export default function Analytics() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try { setData(await getAnalytics()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleClear = async () => {
    if (!confirm('Clear all analytics data? This cannot be undone.')) return
    await clearAnalytics(); load()
  }

  if (loading) return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: 300, gap: 12, color: 'var(--text-3)',
    }}>
      <div style={{ fontSize: '1.5rem' }}>⏳</div>
      <span style={{ fontSize: '.9rem' }}>Loading analytics…</span>
    </div>
  )

  if (error) return (
    <div style={{
      background: 'var(--red-bg)', border: '1px solid #fecaca',
      borderRadius: 'var(--radius)', padding: '1rem 1.25rem', color: 'var(--red)',
    }}>
      ⚠️ {error}
    </div>
  )

  if (!data || data.empty) return (
    <div style={{
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '5rem 2rem', textAlign: 'center',
    }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📊</div>
      <div style={{ fontWeight: 700, color: 'var(--text-2)', marginBottom: 6 }}>No data yet</div>
      <div style={{ fontSize: '.85rem', color: 'var(--text-3)' }}>
        Ask some questions in the Chat tab to start seeing analytics here.
      </div>
    </div>
  )

  const dayData   = (data.day_series   || []).map(([d, c]) => ({ date: d, queries: c }))
  const confData  = Object.entries(data.conf_buckets  || {}).map(([k, v]) => ({ level: k, count: v }))
  const topicData = (data.top_topics   || []).map(([w, c]) => ({ word: w, count: c }))
  const dtData    = Object.entries(data.doc_type_counts || {}).map(([k, v]) => ({ type: k, queries: v }))

  const answerRate = data.answer_rate ?? 0
  const rateColor  = answerRate >= 80 ? '#10b981' : answerRate >= 50 ? '#f59e0b' : '#ef4444'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--text)', fontSize: '1.15rem', fontWeight: 800 }}>
            Usage Analytics
          </h2>
          <p style={{ margin: '3px 0 0', color: 'var(--text-3)', fontSize: '.78rem' }}>
            Query performance and document coverage insights
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <ActionBtn onClick={load} variant="default">🔄 Refresh</ActionBtn>
          <ActionBtn onClick={handleClear} variant="danger">🗑 Clear log</ActionBtn>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <KPI icon="🔢" label="Total Queries"    value={data.total} />
        <KPI icon="✅" label="Answer Rate"      value={`${answerRate}%`} accent={rateColor} />
        <KPI icon="🎯" label="Avg Confidence"   value={data.avg_confidence?.toFixed(2)} />
        <KPI icon="👍" label="Helpful"          value={data.thumbs_up}   accent="#10b981" sub="positive feedback" />
        <KPI icon="👎" label="Not Helpful"      value={data.thumbs_down} accent="#ef4444" sub="negative feedback" />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
        <ChartCard title="📅 Query Volume — Last 7 Days">
          <ResponsiveContainer width="100%" height={185}>
            <BarChart data={dayData} barSize={26} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="queries" fill="#6c63ff" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="🎯 Confidence Distribution">
          <ResponsiveContainer width="100%" height={185}>
            <BarChart data={confData} barSize={40} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="level" tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" radius={[6,6,0,0]}>
                {confData.map((entry, i) => (
                  <Cell key={i} fill={CONF_COLORS[entry.level?.toLowerCase()] || '#6c63ff'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
        <ChartCard title="🔥 Most Asked Topics">
          <ResponsiveContainer width="100%" height={185}>
            <BarChart data={topicData} layout="vertical" barSize={14} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="word" type="category" tick={{ fontSize: 10, fill: '#5a5f7a' }} width={82} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" radius={[0,6,6,0]}>
                {topicData.map((_, i) => (
                  <Cell key={i} fill={TOPIC_PALETTE[i % TOPIC_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="🗂 Doc Type Filter Usage">
          <ResponsiveContainer width="100%" height={185}>
            <BarChart data={dtData} barSize={36} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="type" tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9499b5' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="queries" fill="#f59e0b" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Unanswered questions */}
      <div style={{
        background: 'var(--amber-bg)', border: '1px solid #fde68a',
        borderRadius: 'var(--radius)', padding: '1rem 1.25rem',
      }}>
        <div style={{ fontWeight: 700, color: '#92400e', marginBottom: 4, fontSize: '.88rem' }}>
          ❓ Unanswered / Low-Confidence Questions
        </div>
        <p style={{ margin: '0 0 10px', fontSize: '.78rem', color: '#a16207' }}>
          These are gaps in your document coverage — upload relevant PDFs to fix them.
        </p>
        {data.unanswered_list?.length > 0
          ? data.unanswered_list.map((q, i) => (
              <div key={i} style={{
                fontSize: '.82rem', padding: '5px 0',
                color: '#78350f',
                borderBottom: i < data.unanswered_list.length - 1 ? '1px solid #fde68a' : 'none',
              }}>
                <span style={{ color: '#d97706', marginRight: 6 }}>{i + 1}.</span>{q}
              </div>
            ))
          : (
            <div style={{ color: '#15803d', fontWeight: 600, fontSize: '.85rem' }}>
              ✅ All recent queries were answered!
            </div>
          )}
      </div>

      {/* Recent queries table */}
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', overflow: 'hidden',
      }}>
        <div style={{
          padding: '12px 16px', borderBottom: '1px solid var(--border)',
          fontWeight: 700, color: 'var(--text)', fontSize: '.85rem',
        }}>
          🕐 Recent Queries
        </div>
        <div>
          {data.recent_queries?.map((q, i) => (
            <div key={i} style={{
              display: 'grid',
              gridTemplateColumns: '20px 130px 70px 28px 1fr',
              alignItems: 'center', gap: 10,
              padding: '8px 16px', fontSize: '.78rem',
              borderBottom: i < data.recent_queries.length - 1 ? '1px solid var(--border)' : 'none',
              background: i % 2 === 0 ? 'transparent' : 'var(--surface-2)',
            }}>
              <span>{q.answered ? '✅' : '❌'}</span>
              <span style={{ color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}>
                {q.timestamp?.slice(0, 16)}
              </span>
              <span style={{
                background: 'var(--surface-3)', borderRadius: 6,
                padding: '1px 7px', fontSize: '.7rem', color: 'var(--text-2)',
                textAlign: 'center',
              }}>
                {q.confidence?.toFixed(2)}
              </span>
              <span>{q.feedback === 'up' ? '👍' : q.feedback === 'down' ? '👎' : '—'}</span>
              <span style={{
                color: 'var(--text)', overflow: 'hidden',
                textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {q.query?.slice(0, 100)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ActionBtn({ onClick, variant, children }) {
  const danger = variant === 'danger'
  return (
    <button
      onClick={onClick}
      style={{
        background: danger ? 'var(--red-bg)' : 'var(--surface)',
        color: danger ? 'var(--red)' : 'var(--text-2)',
        border: `1px solid ${danger ? '#fecaca' : 'var(--border)'}`,
        borderRadius: 8, padding: '6px 14px',
        cursor: 'pointer', fontWeight: 600, fontSize: '.78rem',
        transition: 'all .15s',
      }}
    >
      {children}
    </button>
  )
}
