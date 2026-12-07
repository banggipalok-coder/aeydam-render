import os, shutil, subprocess, sys, json
from pathlib import Path
print("TPU PROBE nproc:", os.cpu_count(), "affinity:", len(os.sched_getaffinity(0)), flush=True)
print(subprocess.run(["free", "-h"], capture_output=True, text=True).stdout, flush=True)
print("TPU_NAME:", os.environ.get("TPU_NAME"), "ACCEL:", os.environ.get("KAGGLE_ACCELERATOR"), flush=True)
os.environ["EP02_QC_ONLY"] = "0"
src = None
for p in Path("/kaggle/input").rglob("package.json"):
    try:
        if json.loads(p.read_text())["name"] == "aeydam-whatif-ep02-cinematic-v2":
            src = p.parent
            break
    except Exception:
        pass
assert src, "project not found under /kaggle/input"
dst = Path("/tmp/aeydam-ep02-v3")
if dst.exists():
    shutil.rmtree(dst)
shutil.copytree(src, dst)
r = dst / "tools/kaggle_render.py"
s = r.read_text()
s = s.replace("or os.environ.get('KAGGLE_ACCELERATOR','').lower() in ('gpu','tpu') or os.environ.get('TPU_NAME')", "")
s = s.replace(
    "concurrency=4 if cpu>=4 and ram>=24 else 2 if cpu>=3 and ram>=16 else 1",
    "concurrency=min(24,cpu) if cpu>=8 and ram>=48 else 4 if cpu>=4 and ram>=24 else 2 if cpu>=3 and ram>=16 else 1",
)
r.write_text(s)
print("runner patched for TPU host", flush=True)
subprocess.run([sys.executable, str(r)], cwd=dst, check=True)
print("KERNEL DONE mode=tpu-full", flush=True)
