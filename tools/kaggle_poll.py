#!/usr/bin/env python3
"""Poll a Kaggle kernel output and download result files.
Usage: kaggle_poll.py <kernel_slug> <version> <out_dir> <timeout_min> [file ...]"""
import json, sys, time, urllib.request, pathlib
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request

OWNER = "adamyp"
slug, version, out_dir, timeout_min = sys.argv[1], int(sys.argv[2]), pathlib.Path(sys.argv[3]), float(sys.argv[4])
want = sys.argv[5:] or ["EP02_timing.json", "EP02_render.log", "EP02_qc_stills.png",
                        "EP02_contact_sheet.png", "AEYDAM-WHATIF-EP02.mp4",
                        "EP02_preview_5s.mp4", "EP02_ffprobe.json"]
out_dir.mkdir(parents=True, exist_ok=True)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        raise RuntimeError("redirect refused")

def mcp_call(name, args):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                       "params": {"name": name, "arguments": args}}).encode()
    req = urllib.request.Request("https://www.kaggle.com/mcp", data=body,
        headers={"Content-Type": "application/json", "Accept": "application/json, text/event-stream"})
    add_surrogate_to_request(req, "custom.kaggle", allowed_hosts=["www.kaggle.com"])
    with urllib.request.build_opener(NoRedirect()).open(req, timeout=120) as r:
        raw = r.read().decode("utf-8", "replace")
    for line in raw.splitlines():
        if line.startswith("data:"):
            resp = json.loads(line[5:].strip()); break
    else:
        resp = json.loads(raw)
    return json.loads(resp["result"]["content"][0]["text"])

def download(file_path):
    info = mcp_call("download_notebook_output", {"request": {
        "ownerSlug": OWNER, "kernelSlug": slug, "filePath": file_path,
        "hasFilePath": True, "versionNumber": version, "hasVersionNumber": True}})
    url = info.get("url") or info.get("downloadUrl") or info.get("signedUrl")
    if not url:
        # search any https value
        for v in info.values():
            if isinstance(v, str) and v.startswith("https://"):
                url = v; break
    assert url, f"no download url for {file_path}: {str(info)[:400]}"
    dest = out_dir / pathlib.Path(file_path).name
    with urllib.request.urlopen(url, timeout=900) as r, open(dest, "wb") as f:
        while True:
            chunk = r.read(1 << 20)
            if not chunk: break
            f.write(chunk)
    print("downloaded", file_path, dest.stat().st_size, flush=True)
    return dest

start = time.time()
while True:
    elapsed = (time.time() - start) / 60
    try:
        info = mcp_call("list_notebook_session_output", {"request": {
            "userName": OWNER, "kernelSlug": slug, "pageSize": 50, "hasPageSize": True}})
    except Exception as e:
        print(f"[{elapsed:.1f}m] poll error {e}", flush=True); info = {}
    files = info.get("files") or []
    names = []
    for f in files:
        if isinstance(f, dict):
            names.append(f.get("name") or f.get("fileName") or f.get("path") or str(f)[:80])
        else:
            names.append(str(f))
    print(f"[{elapsed:.1f}m] files={names[:20]} log_len={len(info.get('log') or '')}", flush=True)
    if any("EP02_timing.json" in n for n in names):
        break
    if elapsed > timeout_min:
        print("TIMEOUT waiting for kernel output", flush=True); sys.exit(2)
    time.sleep(45)

for w in want:
    if any(w in n for n in names):
        try: download(w)
        except Exception as e: print("download failed", w, e, flush=True)
    else:
        print("not in output:", w, flush=True)
# also grab QC stills
for n in names:
    if "EP02_stills/" in n and n.endswith(".png"):
        try: download(n)
        except Exception as e: print("still download failed", n, e, flush=True)
timing = out_dir / "EP02_timing.json"
if timing.exists():
    print(timing.read_text()[:4000], flush=True)
print("POLL DONE", flush=True)
