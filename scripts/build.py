"""regenerate data.js from the Word books (needs pandoc): python3 scripts/build.py"""
import html as H, json, pathlib, re, subprocess
docs = pathlib.Path(__file__).resolve().parent.parent
def sections(name):
    html = subprocess.run(["pandoc", f"downloads/{name}.docx", "-t", "html", "--no-highlight", "--wrap=none",
        "--extract-media=assets/" + name], cwd=docs, check=True, capture_output=True, text=True).stdout
    for part in re.split(r"(?=<h1[ >])", html):
        m = re.match(r"<h1[^>]*>(.*?)</h1>", part, re.S)
        if m:
            title = H.unescape(" ".join(re.sub("<[^>]+>", "", m[1]).split()))
            yield title, part
chapters = [{"title": t, "book": h, "lab": ""} for t, h in sections("main-book")
            if t.startswith(("Chapter", "Glossary", "Further"))]
def chap(n): return next(c for c in chapters if c["title"].startswith(f"Chapter {n} "))
for title, html in sections("companion-workbook"):
    one = re.match(r"Chapter (\d+) Labs", title)
    if one: ids = [int(one[1])]
    elif title.startswith("Chapters"): ids = range(5, 13)
    elif title.startswith("About"): ids = [0]
    else: ids = [12]
    for n in ids: chap(n)["lab"] += html
for f in sorted((docs / "tutorials").glob("part-*.md")):
    n = int(f.name.split("-")[1])
    chap(n)["tut"] = subprocess.run(["pandoc", str(f), "-f", "gfm", "-t", "html", "--no-highlight", "--wrap=none"],
        check=True, capture_output=True, text=True).stdout
(docs / "data.js").write_text("window.BOOK=" + json.dumps(chapters) + ";")
print([(c["title"][:12], len(c["lab"])) for c in chapters])
