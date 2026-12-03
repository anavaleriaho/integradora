import os
from pathlib import Path

from dotenv import load_dotenv 
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Conexión directa sin depender de .env ni librerías externas de entorno
# DATABASE_URL = "postgresql+psycopg://postgres:123@127.0.0.1:5432/Riesgo_Academico"

load_dotenv(Path(__file__).parent / ".env", override=True)

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("Falta DATABASE_URL en el archivo backend/.env")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()