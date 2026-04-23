# 🎓 Smart Campus Mentor v2

Smart Campus Mentor v2 is an AI-powered chatbot system designed for university students. It uses a modern approach called **Retrieval-Augmented Generation (RAG)** to provide accurate, document-based answers.

👉 In simple terms:  
It works like a **ChatGPT for college data**, where users can ask questions such as:
- What is the syllabus for CSE 2024?
- What are the placement statistics?
- What are the hostel rules?

Instead of guessing, the system answers using **actual documents (PDFs)**.

---

# 🧠 Core Idea

The system follows this pipeline:

User Question → Search Relevant Documents → Send to AI → Generate Answer

This approach:
- Reduces hallucination  
- Ensures accurate answers  
- Uses real document data  

---

# 🧩 Main Components

## 🖥️ 1. app.py — Frontend (Streamlit UI)

This is the main interface users interact with.

### Features:
- 💬 Chat interface (Ask tab)  
- 📊 Analytics dashboard  
- 🧠 Chat memory (remembers previous queries)  
- 🎯 Confidence indicator:
  - 🟢 High  
  - 🟡 Medium  
  - 🔴 Low  
- 🔍 Filters:
  - Department (CSE, ECE, etc.)  
  - Year (2022, 2023, etc.)  
  - Document type (syllabus, hostel, placement)  

👉 Built using Streamlit (runs in browser)

---

## 🤖 2. rag.py — Core AI Logic

This is the brain of the system.

### Responsibilities:
- Processes user queries  
- Breaks queries into sub-queries  
- Searches documents using vector database  
- Combines results  
- Sends context to AI model  
- Generates final response  

### Key Features:
- ✅ Multi-query reasoning  
- ✅ Conversational memory  
- ✅ Confidence scoring  
- ✅ Low-quality answer rejection  
- ✅ Analytics logging  

---

## 📥 3. ingest.py — Data Loader

Used before running the application.

### What it does:
- Reads PDF documents  
- Splits them into chunks  
- Converts chunks into embeddings  
- Stores them in a vector database (Endee)  

### Smart Metadata Extraction:

From filename: syllabus_cse_2024.pdf

Extracts:
- doc_type = syllabus  
- department = cse  
- year = 2024  

👉 Enables filtering during queries

---

## 📊 4. analytics.py — Tracking System

Tracks system usage and performance.

### Stores:
- User queries  
- AI responses  
- Confidence scores  
- Feedback  
- Unanswered queries  

### Storage File: analytics_log.json

### Used for:
- Dashboard analytics  
- Identifying weak areas  
- Improving system performance  

---

## ⚠️ 5. Unrelated File
66_2301010292.cpp

👉 This file is not part of the project (likely a test/assignment file).

---

# 🏗️ Architecture
```
           ┌───────────────┐
           │  User (UI)    │
           └──────┬────────┘
                  ↓
           app.py (Streamlit)
                  ↓
           rag.py (AI logic)
                  ↓
          Vector DB (Endee)
                  ↓
           Documents (PDFs)
                  ↓
             OpenAI API
                  ↓
               Answer
```

---

# 🚀 Technologies Used

- Python  
- Streamlit (Frontend UI)  
- LangChain  
- HuggingFace Embeddings  
- Endee Vector Database  
- OpenAI API  
- JSON (for analytics storage)  

---

# ⭐ Key Highlights

This is an advanced-level project with modern AI concepts:

- 🔥 Multi-query reasoning  
- 🔍 Metadata filtering  
- 🎯 Confidence scoring  
- 📊 Analytics dashboard  
- 🧠 Conversational memory  

👉 Close to industry-level AI system design

---

# ⚙️ Setup Requirements

## Environment Variables
- OPENAI_API_KEY  
- ENDEE_API_TOKEN  

## Installation

Install required dependencies:
pip install streamlit langchain openai sentence-transformers endee python-dotenv

## Important Step
👉 Run the ingestion script before starting the app:
python ingest.py

---

# 🧾 Final Verdict

This project is:

- ✅ A RAG-based AI assistant  
- ✅ Designed for academic use  
- ✅ Advanced-level implementation  

---

# 👨‍💻 Author

Kapil Bhatt
