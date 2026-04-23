import os
from dotenv import load_dotenv

load_dotenv()

ENV               = os.getenv("APP_ENV", "development")
DEBUG             = ENV == "development"
ENDEE_TOKEN       = os.getenv("ENDEE_API_TOKEN", "")
ENDEE_BASE_URL    = os.getenv("ENDEE_BASE_URL", "http://localhost:8080/api/v1")
INDEX_NAME        = os.getenv("INDEX_NAME", "smart_campus")
EMBED_MODEL       = os.getenv("EMBED_MODEL", "all-MiniLM-L6-v2")
DIMENSION         = int(os.getenv("EMBED_DIMENSION", "384"))
OPENAI_KEY        = os.getenv("OPENAI_API_KEY", "")
LLM_MODEL         = os.getenv("LLM_MODEL", "gpt-4o-mini")
LLM_MAX_TOKENS    = int(os.getenv("LLM_MAX_TOKENS", "600"))
LLM_TEMP          = float(os.getenv("LLM_TEMPERATURE", "0.1"))
TOP_K             = int(os.getenv("TOP_K", "5"))
RERANK_TOP_N      = int(os.getenv("RERANK_TOP_N", "3"))
CONFIDENCE_THRESH = float(os.getenv("CONFIDENCE_THRESH", "0.40"))
MEMORY_WINDOW     = int(os.getenv("MEMORY_WINDOW", "4"))
CHUNK_SIZE        = int(os.getenv("CHUNK_SIZE", "400"))
CHUNK_OVERLAP     = int(os.getenv("CHUNK_OVERLAP", "60"))
DATA_DIR          = os.getenv("DATA_DIR", "data")
API_HOST          = os.getenv("API_HOST", "0.0.0.0")
API_PORT          = int(os.getenv("API_PORT", "8000"))
CORS_ORIGINS      = os.getenv(
    "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173"
).split(",")
LOG_LEVEL         = os.getenv("LOG_LEVEL", "DEBUG" if DEBUG else "INFO")
LOG_DIR           = os.getenv("LOG_DIR", "logs")
ANALYTICS_FILE    = os.getenv("ANALYTICS_FILE", "logs/analytics_log.json")
