"""
app.py — Smart Campus Mentor v2 — Streamlit UI

Tabs:
  💬 Ask    — main chat with memory, filters, confidence badge
  📊 Analytics — live dashboard: usage stats, unanswered questions, topics

New vs v1:
  ✅ Rich metadata filters (doc_type + department + year)
  ✅ Chat memory shown in sidebar + injected into every query
  ✅ Confidence badge per answer (🟢 High / 🟡 Medium / 🔴 Low)
  ✅ Multi-query reasoning (shows sub-queries used)
  ✅ Analytics dashboard tab (live charts + unanswered question log)
"""

import streamlit as st
import analytics as an
from rag import ask

# ── Page config ───────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Smart Campus Mentor",
    page_icon="🎓",
    layout="wide",
)

# ── CSS ───────────────────────────────────────────────────────────────────────
st.markdown("""
<style>
  .title       { font-size:2.1rem; font-weight:700; color:#1a3558; }
  .subtitle    { font-size:.95rem; color:#666; margin-bottom:1rem; }
  .answer-box  { background:#e8f5e9; border-left:4px solid #43a047;
                 padding:1rem 1.2rem; border-radius:6px; margin:0.5rem 0; }
  .reject-box  { background:#fff3e0; border-left:4px solid #ff9800;
                 padding:1rem 1.2rem; border-radius:6px; margin:0.5rem 0; }
  .source-card { background:#f0f4f8; border-left:3px solid #1e88e5;
                 padding:.7rem 1rem; border-radius:5px; margin:.4rem 0; }
  .badge       { display:inline-block; padding:2px 8px; border-radius:10px;
                 font-size:.73rem; font-weight:600; }
  .badge-syl   { background:#bbdefb; color:#1565c0; }
  .badge-place { background:#c8e6c9; color:#2e7d32; }
  .badge-rule  { background:#ffe0b2; color:#e65100; }
  .badge-host  { background:#f3e5f5; color:#6a1b9a; }
  .badge-gen   { background:#eceff1; color:#455a64; }
  .conf-high   { background:#c8e6c9; color:#1b5e20; }
  .conf-mid    { background:#fff9c4; color:#f57f17; }
  .conf-low    { background:#ffccbc; color:#bf360c; }
  .mem-turn    { background:#fafafa; border:1px solid #e0e0e0;
                 border-radius:5px; padding:.5rem .8rem; margin:.3rem 0;
                 font-size:.85rem; }
  .sub-query   { font-size:.8rem; color:#888; font-style:italic; }
</style>
""", unsafe_allow_html=True)

# ── Session state init ────────────────────────────────────────────────────────
if "history"    not in st.session_state: st.session_state.history    = []
if "record_ids" not in st.session_state: st.session_state.record_ids = []
if "prefill"    not in st.session_state: st.session_state.prefill    = ""

# ── Header ────────────────────────────────────────────────────────────────────
st.markdown('<p class="title">🎓 Smart Campus Mentor</p>', unsafe_allow_html=True)
st.markdown(
    '<p class="subtitle">RAG-powered university assistant · Endee Vector DB · '
    'Hybrid Search · Chat Memory · Confidence Scoring</p>',
    unsafe_allow_html=True
)

# ── Tabs ──────────────────────────────────────────────────────────────────────
tab_chat, tab_analytics = st.tabs(["💬 Ask the Mentor", "📊 Analytics Dashboard"])


# ═════════════════════════════════════════════════════════════════════════════
#  TAB 1 — CHAT
# ═════════════════════════════════════════════════════════════════════════════
with tab_chat:

    # ── Sidebar ───────────────────────────────────────────────────────────────
    with st.sidebar:
        st.header("🔍 Search Filters")

        doc_type = st.selectbox(
            "Document type",
            ["All", "Syllabus", "Rules", "Placement", "Hostel"],
            help="Filter retrieval to a specific document category.",
        )
        department = st.selectbox(
            "Department",
            ["All", "CSE", "ECE", "ME", "Civil", "IT", "EEE", "MBA", "MCA"],
            help="Filter to department-specific documents.",
        )
        year = st.selectbox(
            "Academic year",
            ["All", "2024", "2023", "2022"],
            help="Filter to a specific report/data year.",
        )

        st.markdown("---")
        st.subheader("💡 Example Questions")
        examples = [
            "What is the minimum attendance to sit for exams?",
            "What companies visited for CSE placements in 2024?",
            "How does attendance affect placement eligibility?",   # multi-query
            "What are the hostel curfew timings?",
            "Explain the grading scheme and CGPA calculation.",
            "What is the fee structure for the MBA program?",
        ]
        for q in examples:
            if st.button(q, use_container_width=True, key=f"ex_{q[:20]}"):
                st.session_state.prefill = q
                st.rerun()

        st.markdown("---")
        st.subheader("🧠 Chat Memory")
        if st.session_state.history:
            for i, turn in enumerate(st.session_state.history[-3:]):
                st.markdown(
                    f'<div class="mem-turn">'
                    f'<strong>Q:</strong> {turn["query"][:60]}…<br/>'
                    f'<strong>A:</strong> {turn["answer"][:80]}…'
                    f'</div>',
                    unsafe_allow_html=True
                )
            if st.button("🗑️ Clear memory", use_container_width=True):
                st.session_state.history    = []
                st.session_state.record_ids = []
                st.rerun()
        else:
            st.caption("No conversation yet. Start asking!")

        st.markdown("---")
        st.caption("Built with Endee · LangChain · Streamlit")

    # ── Input row ─────────────────────────────────────────────────────────────
    query = st.text_input(
        "💬 Your question:",
        value=st.session_state.prefill,
        placeholder="e.g. What is the attendance policy for CSE?",
        key="query_input",
    )
    st.session_state.prefill = ""   # consume prefill

    col_ask, col_clear = st.columns([1, 8])
    with col_ask:
        ask_btn = st.button("🔍 Ask", type="primary", use_container_width=True)
    with col_clear:
        if st.button("🗑️ Clear all", use_container_width=False):
            st.session_state.history    = []
            st.session_state.record_ids = []
            st.rerun()

    # ── Run query ─────────────────────────────────────────────────────────────
    if ask_btn and query.strip():

        # pass down filter values (None when "All")
        dt   = None if doc_type   == "All" else doc_type.lower()
        dept = None if department == "All" else department.lower()
        yr   = None if year       == "All" else year

        with st.spinner("🔎 Decomposing query → retrieving chunks → generating answer…"):
            try:
                result = ask(
                    query      = query.strip(),
                    history    = st.session_state.history,
                    doc_type   = dt,
                    department = dept,
                    year       = yr,
                )
                # store in session
                st.session_state.history.append({
                    "query":  query.strip(),
                    "answer": result["answer"],
                })
                st.session_state.record_ids.insert(0, result.get("record_id"))
                # insert at front for display (newest first)
                st.session_state.history_display = st.session_state.history.copy()
                st.rerun()

            except Exception as e:
                st.error(
                    f"❌ **Error:** {e}\n\n"
                    "Make sure:\n"
                    "1. Endee is running (`docker run …`)\n"
                    "2. You've run `python ingest.py`\n"
                    "3. `.env` is configured correctly."
                )

    elif ask_btn and not query.strip():
        st.warning("Please type a question first.")

    # ── Display conversation (newest first) ───────────────────────────────────
    if not st.session_state.history:
        st.info("👆 Type a question above or pick one from the sidebar examples.")

    history_rev = list(enumerate(reversed(st.session_state.history)))
    record_ids  = st.session_state.record_ids

    for display_i, (orig_i, turn) in enumerate(history_rev):
        q_num = len(st.session_state.history) - display_i

        st.markdown(f"**🙋 Q{q_num}: {turn['query']}**")

        # Confidence badge
        conf  = turn.get("confidence", 0.65)
        answered = turn.get("answered", True)

        if not answered:
            conf_label = "🔴 Low confidence"
            conf_class = "conf-low"
        elif conf >= 0.75:
            conf_label = "🟢 High confidence"
            conf_class = "conf-high"
        elif conf >= 0.50:
            conf_label = "🟡 Medium confidence"
            conf_class = "conf-mid"
        else:
            conf_label = "🔴 Low confidence"
            conf_class = "conf-low"

        st.markdown(
            f'<span class="badge {conf_class}">{conf_label} · {conf:.2f}</span>',
            unsafe_allow_html=True
        )

        # Sub-queries used (multi-query transparency)
        sub_qs = turn.get("sub_queries", [])
        if len(sub_qs) > 1:
            sq_txt = " · ".join(f'"{q}"' for q in sub_qs)
            st.markdown(
                f'<p class="sub-query">🔀 Decomposed into: {sq_txt}</p>',
                unsafe_allow_html=True
            )

        # Answer
        box_class = "answer-box" if answered else "reject-box"
        st.markdown(
            f'<div class="{box_class}">{turn["answer"].replace(chr(10), "<br/>")}</div>',
            unsafe_allow_html=True,
        )

        # Sources
        sources = turn.get("sources", [])
        if sources:
            with st.expander(f"📂 Sources ({len(sources)} chunks)"):
                for src in sources:
                    dtype = src.get("doc_type", "gen")
                    badge_cls = {
                        "syllabus":  "badge-syl",
                        "placement": "badge-place",
                        "rules":     "badge-rule",
                        "hostel":    "badge-host",
                    }.get(dtype, "badge-gen")

                    meta_tags = []
                    if src.get("department") and src["department"] != "all":
                        meta_tags.append(f"Dept: {src['department'].upper()}")
                    if src.get("year") and src["year"] != "all":
                        meta_tags.append(f"Year: {src['year']}")
                    meta_str = " · ".join(meta_tags)

                    st.markdown(
                        f'<div class="source-card">'
                        f'<span class="badge {badge_cls}">{dtype.upper()}</span> '
                        f'<strong>{src["source"]}</strong> — Page {src["page"]}'
                        f'{"  <em>(" + meta_str + ")</em>" if meta_str else ""}'
                        f'<br/><small>{src["preview"]}…</small>'
                        f'</div>',
                        unsafe_allow_html=True,
                    )

        # Feedback buttons
        record_id = record_ids[display_i] if display_i < len(record_ids) else None
        fb1, fb2, _ = st.columns([1, 1, 10])
        with fb1:
            if st.button("👍", key=f"up_{display_i}_{q_num}", help="Helpful"):
                if record_id:
                    an.log_feedback(record_id, "up")
                    st.toast("Thanks for the feedback! 👍")
        with fb2:
            if st.button("👎", key=f"dn_{display_i}_{q_num}", help="Not helpful"):
                if record_id:
                    an.log_feedback(record_id, "down")
                    st.toast("Feedback noted. We'll improve! 👎")

        st.divider()


# ═════════════════════════════════════════════════════════════════════════════
#  TAB 2 — ANALYTICS DASHBOARD
# ═════════════════════════════════════════════════════════════════════════════
with tab_analytics:
    st.subheader("📊 Usage Analytics Dashboard")

    col_refresh, col_reset = st.columns([2, 10])
    with col_refresh:
        if st.button("🔄 Refresh", use_container_width=True):
            st.rerun()
    with col_reset:
        if st.button("🗑️ Reset analytics log", use_container_width=False):
            an.clear_analytics()
            st.success("Analytics log cleared.")
            st.rerun()

    data = an.get_dashboard_data()

    if data.get("empty"):
        st.info("No queries logged yet. Ask some questions in the Chat tab first!")
    else:
        # ── KPI row ───────────────────────────────────────────────────────────
        k1, k2, k3, k4, k5 = st.columns(5)
        k1.metric("Total Queries",      data["total"])
        k2.metric("Answer Rate",        f"{data['answer_rate']}%")
        k3.metric("Avg Confidence",     f"{data['avg_confidence']:.2f}")
        k4.metric("👍 Helpful",         data["thumbs_up"])
        k5.metric("👎 Not Helpful",     data["thumbs_down"])

        st.markdown("---")

        left, right = st.columns(2)

        # ── Daily volume ──────────────────────────────────────────────────────
        with left:
            st.markdown("**📅 Query Volume (last 7 days)**")
            if data["day_series"]:
                import pandas as pd
                df_days = pd.DataFrame(data["day_series"], columns=["Date", "Queries"])
                st.bar_chart(df_days.set_index("Date"))
            else:
                st.caption("Not enough data yet.")

        # ── Confidence distribution ───────────────────────────────────────────
        with right:
            st.markdown("**🎯 Confidence Distribution**")
            import pandas as pd
            df_conf = pd.DataFrame(
                list(data["conf_buckets"].items()),
                columns=["Confidence Level", "Count"]
            )
            st.bar_chart(df_conf.set_index("Confidence Level"))

        st.markdown("---")
        left2, right2 = st.columns(2)

        # ── Top topics ────────────────────────────────────────────────────────
        with left2:
            st.markdown("**🔥 Most Asked Topics**")
            if data["top_topics"]:
                import pandas as pd
                df_topics = pd.DataFrame(data["top_topics"], columns=["Topic", "Count"])
                st.bar_chart(df_topics.set_index("Topic"))
            else:
                st.caption("Not enough data.")

        # ── Filter usage ──────────────────────────────────────────────────────
        with right2:
            st.markdown("**🗂️ Document Type Filter Usage**")
            if data["doc_type_counts"]:
                import pandas as pd
                df_dt = pd.DataFrame(
                    list(data["doc_type_counts"].items()),
                    columns=["Doc Type", "Queries"]
                )
                st.bar_chart(df_dt.set_index("Doc Type"))

        st.markdown("---")

        # ── Unanswered questions log ───────────────────────────────────────────
        st.markdown("**❓ Unanswered / Low-Confidence Questions**")
        st.caption("These are gaps in your document coverage — add the relevant PDFs to fix them.")
        if data["unanswered_list"]:
            for i, q in enumerate(data["unanswered_list"], 1):
                st.markdown(f"`{i}.` {q}")
        else:
            st.success("✅ All recent queries were answered successfully!")

        st.markdown("---")

        # ── Recent queries table ──────────────────────────────────────────────
        st.markdown("**🕐 Recent Queries**")
        for q in data["recent_queries"]:
            status = "✅" if q["answered"] else "❌"
            fb     = {"up": "👍", "down": "👎", None: "–"}.get(q["feedback"], "–")
            st.markdown(
                f'{status} `{q["timestamp"][:16]}` · conf=`{q["confidence"]:.2f}` · '
                f'fb={fb} · *{q["query"][:80]}*'
            )
