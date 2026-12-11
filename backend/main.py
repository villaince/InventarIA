from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from Configuracion.settings import get_settings
from Rutas.health import router as health_router

from Rutas.auth import router as auth_router
from Rutas.usuarios import router as usuarios_router
from Rutas.operaciones import router as operaciones_router

settings = get_settings()
app = FastAPI(title=settings.app_name, version="0.3.0")
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(usuarios_router)
app.include_router(operaciones_router)
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_origin], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/", tags=["Estado"])
def root():
    return {"message": "Inventra AI API", "docs": "/docs"}

@app.exception_handler(RequestValidationError)
async def errores_validacion(request: Request, exc: RequestValidationError):
    if request.url.path in ("/auth/login", "/usuarios"):
        return JSONResponse(status_code=422, content={"detail": [
            {"loc": list(e["loc"]), "msg": e["msg"], "type": e["type"]} for e in exc.errors()
        ]})
    return await request_validation_exception_handler(request, exc)
