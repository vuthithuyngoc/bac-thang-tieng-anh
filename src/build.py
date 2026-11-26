"""Build index.html from src/ and data/*.json. Run: python3 -I src/build.py <repo dir>"""
import json, sys, pathlib
root = pathlib.Path(sys.argv[1])
order = ["work","travel","health","env","tech","edu","money","people"]
T = {"noun","verb","adjective","adverb","phrasal verb","collocation","idiom"}
topics = []
for tid in order:
    d = json.loads((root/"data"/f"{tid}.json").read_text(encoding="utf-8"))
    ws = [w for g in d["groups"] for w in g["words"]]
    heads = [w["w"] for w in ws]
    assert len(set(heads)) == len(heads), (tid, [h for h in heads if heads.count(h) > 1])
    for g in d["groups"]:
        for w in g["words"]:
            assert w["type"] in T and w["ex"].count(w["gap"]) == 1 and w["lv"] == g["lv"] and w["img"], (tid, w["w"])
    topics.append(d)
    print(tid, len(d["groups"]), "nhóm", len(ws), "từ")
src = root/"src"
css = (src/"base.css").read_text(encoding="utf-8").replace("\n.nav button", "\n.nav a").replace(".tabbar button", ".tabbar a") + (src/"app.css").read_text(encoding="utf-8")
css += "\n.nav a,.tabbar a{text-decoration:none}\n.nav a{padding:8px 14px;border-radius:999px;font-weight:600;color:var(--muted)}\n.nav a[aria-current=\"page\"]{background:var(--sunk);color:var(--ink)}\n.brand{color:var(--ink)}\n"
js = "const TOPICS = " + json.dumps(topics, ensure_ascii=False) + ";\n" + (src/"grammar.js").read_text(encoding="utf-8") + "\n" + (src/"app.js").read_text(encoding="utf-8")
html = (src/"shell.html").read_text(encoding="utf-8").replace("/*__CSS__*/", css).replace("/*__JS__*/", js)
(root/"index.html").write_text(html, encoding="utf-8")
print("index.html", len(html.encode()), "bytes")
