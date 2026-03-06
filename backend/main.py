from typing import Annotated
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, Query
from sqlmodel import Field, Session, SQLModel, create_engine, select
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# 1. DATABASE CONFIGURATION
sqlite_file_name = "database.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"

# check_same_thread=False is required for SQLite + FastAPI
connect_args = {"check_same_thread": False}
engine = create_engine(sqlite_url, connect_args=connect_args)

import datetime

# 2. THE MODEL (Unified SQLAlchemy + Pydantic)
class ScanResult(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    scan_id: str = Field(index=True)
    subject: str = Field(default="Unknown Scan")
    prediction: str
    confidence: float
    risk_level: str
    scanned_at: datetime.datetime = Field(default_factory=datetime.datetime.utcnow)

# 3. DATABASE HELPER
def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session

# Dependency to inject the session into routes
SessionDep = Annotated[Session, Depends(get_session)]

# 4. FASTAPI APP LIFESPAN
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables if they don't exist
    create_db_and_tables()
    yield
    # Shutdown logic (if any) could go here

# 5. FASTAPI APP SETUP
app = FastAPI(title="AegisAI SQLModel Backend", lifespan=lifespan)

# Enable CORS for your React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_headers=["*"],
    allow_methods=["*"],
)

# 6. API ENDPOINTS (The "Backend Logic")
@app.post("/api/scan", response_model=ScanResult)
def save_scan(scan: ScanResult, session: SessionDep):
    session.add(scan)
    session.commit()
    session.refresh(scan)
    return scan

@app.get("/api/history", response_model=list[ScanResult])
def read_history(session: SessionDep, limit: int = 10):
    scans = session.exec(select(ScanResult).limit(limit)).all()
    return scans

# Run the app
if __name__ == "__main__":
    print("AegisAI SQLModel Backend Running on http://127.0.0.1:8000")
    uvicorn.run(app, host="127.0.0.1", port=8000)
