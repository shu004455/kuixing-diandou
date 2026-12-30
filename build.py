"""Build the self-contained browser version from the local game project."""
from pathlib import Path
import base64
import json
root = Path(__file__).resolve().parent
src = root / "kuixing"
html = (root / "web/template.html").read_text(encoding="utf-8")
payload = {f.relative_to(src).as_posix(): base64.b64encode(f.read_bytes()).decode()
           for f in sorted(src.rglob("*")) if f.is_file() and
           (f.parent == src / "assets" or f.name in
            {"game.js","game.json","core.js","hero.js","atlas.js","config.js",
             "layout.js","cover.js","README.md","OFL-Nunito.txt","project.config.json"})}
config = json.loads((src / "project.config.json").read_text(encoding="utf-8"))
if config.get("appid"):
    raise ValueError("请先清空 project.config.json 的 appid 再构建公开网页。")
code = "\n".join((src / name).read_text(encoding="utf-8") for name in ["hero.js","atlas.js","core.js"])
out = root / "docs/index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html.replace("/*BUNDLE*/",json.dumps(payload)).replace("/*CODE*/",code),encoding="utf-8")
