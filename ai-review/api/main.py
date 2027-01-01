from fastapi import FastAPI

from .router import router

app = FastAPI(title="Carbon Bridge AI Review")
app.include_router(router)