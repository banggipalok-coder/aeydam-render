#!/usr/bin/env python3
"""Upload slim EP02 V3 zip as private Kaggle dataset + push CPU kernel.
Usage: kaggle_push.py qc|full [dataset_slug]
Credential via Secure Vault surrogate; never printed."""
import json, sys, time, urllib.request, pathlib
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request

ROOT = pathlib.Path(__file__).resolve().parents[1]
ZIP = ROOT / "dist/aeydam-whatif-ep02-v3.zip"
OWNER = "adamyp"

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
            return json.loads(line[5:].strip())
    return json.loads(raw)

def rest(path, payload):
    body = json.dumps(payload).encode()
    req = urllib.request.Request("https://www.kaggle.com" + path, data=body,
        headers={"Content-Type": "application/json"}, method="POST")
    add_surrogate_to_request(req, "custom.kaggle", allowed_hosts=["www.kaggle.com"])
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=120) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")

def result_text(resp):
    try:
        return resp["result"]["content"][0]["text"]
    except Exception:
        return json.dumps(resp)[:2000]

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "qc"
    assert mode in ("qc", "full")
    dataset_slug = sys.argv[2] if len(sys.argv) > 2 else "aeydam-whatif-ep02-v3-20261207"
    if len(sys.argv) > 3 and sys.argv[3] == "skip-dataset":
        print("skipping dataset upload", flush=True)
        return push_kernel(mode, dataset_slug)
    data = ZIP.read_bytes()
    print("zip bytes", len(data), "mode", mode, "dataset", dataset_slug, flush=True)
    resp = mcp_call("upload_dataset_file", {"request": {
        "fileName": ZIP.name, "contentLength": len(data),
        "lastModifiedEpochSeconds": int(ZIP.stat().st_mtime)}})
    txt = result_text(resp)
    info = json.loads(txt)
    print("upload token received, keys:", sorted(info.keys()), flush=True)
    token = info.get("token") or info.get("uploadToken")
    create_url = info.get("createUrl") or info.get("create_url")
    assert token and create_url, txt[:500]
    req = urllib.request.Request(create_url, data=data, method="PUT",
        headers={"Content-Type": "application/zip", "Content-Length": str(len(data))})
    with urllib.request.urlopen(req, timeout=600) as r:
        print("PUT status", r.status, flush=True)
    status, body = rest("/api/v1/datasets/create/new", {
        "ownerSlug": OWNER, "slug": dataset_slug,
        "title": "AEYDAM WhatIf EP02 V3 render project",
        "isPrivate": True, "licenseName": "CC0-1.0",
        "files": [{"token": token}]})
    print("dataset create", status, body[:600], flush=True)
    if status not in (200, 201):
        # dataset may already exist from a previous attempt; continue to kernel push
        print("continuing: dataset may already exist", flush=True)
    return push_kernel(mode, dataset_slug)

def push_kernel(mode, dataset_slug):
    qc = "1" if mode == "qc" else "0"
    kernel_text = f'''
import os, shutil, subprocess, sys, json
from pathlib import Path
os.environ["EP02_QC_ONLY"] = "{qc}"
src = None
for p in Path("/kaggle/input").rglob("package.json"):
    try:
        if json.loads(p.read_text())["name"] == "aeydam-whatif-ep02-cinematic-v2":
            src = p.parent; break
    except Exception:
        pass
assert src, "project not found under /kaggle/input: " + str(list(Path("/kaggle/input").iterdir()))
print("project source:", src, flush=True)
dst = Path("/tmp/aeydam-ep02-v3")
if dst.exists(): shutil.rmtree(dst)
shutil.copytree(src, dst)
subprocess.run([sys.executable, str(dst / "tools/kaggle_render.py")], cwd=dst, check=True)
print("KERNEL DONE mode={mode}", flush=True)
'''
    kernel_slug = f"aeydam-whatif-ep02-v3-{mode}-render"
    status, body = rest("/api/v1/kernels/push", {
        "slug": f"{OWNER}/{kernel_slug}",
        "newTitle": f"AEYDAM WhatIf EP02 V3 {mode.upper()} render",
        "text": kernel_text, "language": "python", "kernelType": "script",
        "isPrivate": True, "enableGpu": False, "enableTpu": False,
        "enableInternet": True, "kernelExecutionType": "SaveAndRunAll",
        "datasetDataSources": [f"{OWNER}/{dataset_slug}"]})
    print("kernel push", status, body[:1200], flush=True)
    print(json.dumps({"mode": mode, "dataset": dataset_slug, "kernel": kernel_slug,
                      "kernelStatus": status}))

if __name__ == "__main__":
    main()
