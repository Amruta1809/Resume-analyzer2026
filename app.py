"""Streamlit UI for the Resume Analyzer."""

import streamlit as st
import pdfplumber
from dotenv import load_dotenv

from analyzer import analyze_resume

load_dotenv()

st.set_page_config(page_title="Resume Analyzer", page_icon="📄")
st.title("📄 Resume Analyzer")
st.caption("Upload your resume and get an ATS score, skill gaps, and suggestions.")

# --- Inputs ---
uploaded_file = st.file_uploader("Upload resume (PDF or TXT)", type=["pdf", "txt"])
job_description = st.text_area("Paste target job description (optional)", height=150)

if uploaded_file and st.button("Analyze", type="primary"):
    # Extract text
    if uploaded_file.type == "application/pdf":
        with pdfplumber.open(uploaded_file) as pdf:
            resume_text = "\n".join(p.extract_text() or "" for p in pdf.pages)
    else:
        resume_text = uploaded_file.read().decode("utf-8")

    if not resume_text.strip():
        st.error("Could not extract text from the file.")
        st.stop()

    with st.spinner("Analyzing your resume..."):
        try:
            result = analyze_resume(resume_text, job_description)
        except Exception as e:
            st.error(f"Analysis failed: {e}")
            st.stop()

    # --- Results ---
    st.divider()

    # ATS Score
    score = result.get("ats_score", 0)
    st.subheader("ATS Score")
    st.progress(score / 100)
    st.metric("Score", f"{score} / 100")

    # Skill Gaps
    gaps = result.get("skill_gaps", [])
    st.subheader("Skill Gaps")
    if gaps:
        for gap in gaps:
            st.markdown(f"- {gap}")
    else:
        st.success("No major skill gaps detected.")

    # Suggestions
    suggestions = result.get("suggestions", [])
    st.subheader("Suggestions")
    if suggestions:
        for s in suggestions:
            st.markdown(f"- {s}")
    else:
        st.success("Your resume looks solid!")
