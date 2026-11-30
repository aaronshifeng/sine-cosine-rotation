"""Inject the built machine figures into the page (sin-cos-matrix.html).

Each figure's card goes at the top of its tab panel, between <!-- FIG:id --> markers, so re-running replaces it.
The Anatomy kit script (MIT License, Copyright (c) 2026 Ryan) and every figure's live script go in one block before </body> content ends.
Usage: python3 figures/embed.py
"""
import os, re, subprocess, json

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, "..", "sin-cos-matrix.html")
KIT_DIR = os.environ.get("ANATOMY_KIT") or os.path.join(os.path.expanduser("~"), ".claude", "skills", "anatomy")
KIT = os.path.join(KIT_DIR, "kit")
FIGS = [  # (figure id, tab panel id)
    ("crank-bench", "p-trig"),
    ("galton-board", "p-st"),
    ("card-line", "p-r"),
    ("workshop-cabinet", "p-py"),
    ("bead-tray", "p-ml"),
    ("token-press", "p-llm"),
]

s = open(PAGE, encoding="utf-8").read()

# 1 · styles: the kit's CSS plus a token set that matches the page's forest palette
css = open(os.path.join(KIT, "iso.css"), encoding="utf-8").read()
theme = """
/* machine figures: Anatomy kit tokens retuned to the page's dark forest palette */
.fig-embed.iso{--anatomy-page:#0f1b18;--anatomy-card:#111b18;--anatomy-paper:#111b18;--anatomy-face:#192521;--anatomy-top:#1a2622;
  --anatomy-shade-0:#0e1714;--anatomy-shade-1:#111a17;--anatomy-shade-2:#141e1a;--anatomy-shade-3:#17221e;--anatomy-lit-top:#24322d;--anatomy-lit-shade:#1b2824;
  --anatomy-hi:#d7e3de;--anatomy-mid:#6d7f78;--anatomy-lo:#3f4e49;--anatomy-faint:#293531;--anatomy-halo:#030706;--anatomy-dot:#e3ece8;
  --anatomy-text:#aebdb7;--anatomy-strong:#e8f0ec;--anatomy-muted:#7b8c86}
.machine{margin-top:clamp(28px,5vw,56px)}
.fig-embed{max-width:900px;margin:0 auto}
.fig-embed .iso-plate{border-radius:18px}
.fig-embed .iso-legend{color:var(--muted)}
"""
block = "/* FIG-CSS-START */" + css + theme + "/* FIG-CSS-END */"
if "/* FIG-CSS-START */" in s:
    s = re.sub(r"/\* FIG-CSS-START \*/.*?/\* FIG-CSS-END \*/", lambda m: block, s, flags=re.S)
else:
    s = s.replace("/* music player: floats inside the window frame, bottom right */", block + "\n/* music player: floats inside the window frame, bottom right */", 1)

# 2 · figure cards at the top of their panels
lives = []
for fid, panel in FIGS:
    out = os.path.join(HERE, fid, "out")
    frag_p = os.path.join(out, f"{fid}.frag.html")
    if not os.path.exists(frag_p):
        continue
    frag = open(frag_p, encoding="utf-8").read()
    live = open(os.path.join(out, f"{fid}.live.js"), encoding="utf-8").read()
    lives.append(live)
    section = f'<!-- FIG:{fid} --><section class="wrap machine" aria-label="Machine figure">{frag}</section><!-- /FIG:{fid} -->'
    if f"<!-- FIG:{fid} -->" in s:
        s = re.sub(rf"<!-- FIG:{re.escape(fid)} -->.*?<!-- /FIG:{re.escape(fid)} -->", lambda m: section, s, flags=re.S)
    else:
        m = re.search(rf'<div class="tpanel" id="{panel}"[^>]*>\n', s)
        assert m, panel
        s = s[: m.end()] + section + "\n" + s[m.end():]

# 3 · scripts: the kit once, then each figure's live code
kit = subprocess.run(["node", "-e", "import(require('url').pathToFileURL(process.argv[1]).href).then(m=>process.stdout.write(m.kitScript()))", os.path.join(KIT_DIR, "scripts", "inline-kit.mjs")], capture_output=True, text=True, check=True).stdout
safe = lambda t: re.sub(r"</(script)", r"<\\/\1", t, flags=re.I)
scripts = "<!-- FIG-JS-START --><script>/* Anatomy kit · MIT License · Copyright (c) 2026 Ryan */\n" + safe(kit) + "\n</script><script>\n" + safe("\n".join(lives)) + "\n</script><!-- FIG-JS-END -->"
if "<!-- FIG-JS-START -->" in s:
    s = re.sub(r"<!-- FIG-JS-START -->.*?<!-- FIG-JS-END -->", lambda m: scripts, s, flags=re.S)
else:
    s = s.rstrip() + "\n" + scripts + "\n"

open(PAGE, "w", encoding="utf-8").write(s)
print("embedded", [f for f, _ in FIGS if os.path.exists(os.path.join(HERE, f, "out", f"{f}.frag.html"))], len(s), "bytes")
