"""Local FastAPI service. Run the local parser and verify its math independently."""
if __name__=='__main__':
    import socket
    from offline import isolate
    listener=socket.socket()
    listener.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
    listener.bind(('127.0.0.1',8765))
    listener.listen()
    isolate()

import asyncio
import json
from semantic import compare, MODEL
from import_local import extract
from starlette.middleware.trustedhost import TrustedHostMiddleware
import subprocess
from pathlib import Path
from typing import Annotated
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

ROOT = Path(__file__).resolve().parent
app = FastAPI(title="ButYouSaid",docs_url=None,redoc_url=None)
app.add_middleware(TrustedHostMiddleware,allowed_hosts=["127.0.0.1","localhost","testserver"])
Text = Annotated[str, StringConstraints(min_length=1, max_length=60000)]
slots = asyncio.Semaphore(4)


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    docs: list[Text] = Field(min_length=2, max_length=3)


def interval(rows, unit):
    lo = 1 if unit == "members" else 0
    hi = {"choice": 1, "%": 100, "IST": 1439, "UTC": 1439}.get(unit)
    for row in rows:
        for op, n in row["bounds"]:
            if op in ("gt", "gte", "eq"):
                lo = max(lo, n + int(op == "gt"))
            if op in ("lt", "lte", "eq"):
                last = n - int(op == "lt")
                hi = last if hi is None else min(last, hi)
    return [lo, hi]


def verify(group, docs):
    rows, unit = group["rows"], group["unit"]
    for row in rows:
        start = row["offset"] * 2
        raw = docs[row["source"]].encode("utf-16-le")
        quote = row["quote"].encode("utf-16-le")
        if start < 0 or raw[start:start+len(quote)] != quote:
            raise ValueError("Evidence offset mismatch")
    if any(r["quote"] not in docs[r["source"]] for r in rows):
        raise ValueError("Evidence mismatch")
    if interval(rows, unit) != group["range"]:
        raise ValueError("Range mismatch")
    for source in group["sources"]:
        if interval([r for r in rows if r["source"] == source["id"]], unit) != source["range"]:
            raise ValueError("Source mismatch")
    for x in group["witnesses"]:
        passed = {x >= lo and (hi is None or x <= hi) for lo, hi in
                  (s["range"] for s in group["sources"])}
        if passed != {False, True}:
            raise ValueError("Bad example")
    if "compromise" in group:
        alt = json.loads(json.dumps(rows))
        for edit in group["compromise"]["edits"]:
            alt[edit["i"]]["bounds"][edit["j"]][1] = edit["v"]
        mid = group["compromise"]["mid"]
        if interval(alt,unit) != [mid,mid]:
            raise ValueError("Invalid compromise")
    for repair in group["repairs"]:
        edited = json.loads(json.dumps(rows))
        edited[repair["i"]]["bounds"][repair["j"]][1] = repair["v"]
        lo, hi = interval(edited, unit)
        if [lo, hi] != repair["range"] or (hi is not None and lo > hi):
            raise ValueError("Invalid repair")


@app.middleware("http")
async def guard(request: Request, call_next):
    origin=request.headers.get("origin")
    if origin and origin!=str(request.base_url).rstrip("/"):
        return JSONResponse({"error":"Use the local page."},status_code=403)
    if request.method == "POST":
        size = 0
        chunks = []
        async for chunk in request.stream():
            size += len(chunk)
            if size > (20*1024*1024 if request.url.path=="/api/extract" else 1048576):
                return JSONResponse({"error": "Request exceeds local size limit."}, status_code=413)
            chunks.append(chunk)
        request._body = b"".join(chunks)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"]="default-src 'none'; connect-src 'self'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"
    return response


@app.get("/", response_class=HTMLResponse)
def index():
    return (ROOT / "worker/index.html").read_text(encoding="utf8")


@app.get("/api/health")
def health():
    return {"ok":True, "semantic":True, "model":MODEL}

@app.post('/api/extract')
async def read_file(request:Request):
    async with slots:
        try:
            return await asyncio.to_thread(extract,await request.body())
        except ValueError as err:
            return JSONResponse({'error':str(err)},status_code=422)
        except Exception:
            return JSONResponse({'error':'Cannot read this PDF, PNG or JPEG.'},status_code=422)

@app.post('/api/analyze')
async def analyze(payload:Input):
    if not all(d.strip() for d in payload.docs):
        raise HTTPException(422,'Each document needs text.')
    async with slots:
        try:
            data=await asyncio.to_thread(compare,payload.docs)
            for group in data['groups']:
                verify(group,payload.docs)
            return data
        except ValueError as err:
            return JSONResponse({'error':str(err)},status_code=422)
        except Exception:
            return JSONResponse({'error':'Local analysis failed. Check Node.js and the bundled model files.'},status_code=502)

if __name__ == '__main__':
    import uvicorn
    config=uvicorn.Config(app,loop='asyncio',access_log=False,ws='none')
    print('Open http://127.0.0.1:8765 in your browser.',flush=True)
    uvicorn.Server(config).run(sockets=[listener])
