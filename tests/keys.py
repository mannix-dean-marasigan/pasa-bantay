"""Lists every English phrase the app can show. Used to check the Filipino file is complete."""
import re,pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
def keys():
    js=(ROOT/"app.js").read_text("utf-8"); out=set()
    for m in re.finditer(r'\bT\((?:[\w.!]+\?)?"((?:[^"\\]|\\.)*)"(?::"((?:[^"\\]|\\.)*)")?',js): out|={x for x in m.groups() if x}
    consts=js[js.index("const JOB="):js.index("const DAYS=7")]+js[js.index("const c=(a,s"):js.index("const cut=o.length")]
    for m in re.finditer(r'"((?:[^"\\]|\\.)*)"',consts):
        s=m[1].replace("*","")
        if s in("lead","aid","evac","warn","reg","monitor","relief","info"): continue
        if re.fullmatch("people|paper|hand|skill|back|records|birthdays|week|p-.*|onduty",s): continue
        out.add(s)
    out|={m[1] for m in re.finditer(r'ALARM="([^"]+)"',js)}|{"Load pasted backup","Reset to sample team","Start with an empty team"}
    for m in re.finditer(r'(?:per\("\w+","|box\("|TITLE=|openPick\(k,r\)\{|T\(\{2:|tab\(\[|TPL=|^\w+:\[|STEP=\{|pOpts\(all,|"No one"\))[^\n]*',js,re.M):
        for s in re.findall(r'"([A-Z][^"]*)"',m[0]): out.add(s)
    html=(ROOT/"index.html").read_text("utf-8")
    out|={"Full crew can be proposed","Lean crew can be proposed","Essential crew can be proposed","day","night"}
    return {k for k in out if re.search("[a-z]{2}",k,re.I)}
def page_keys(pg):
    "phrases fixed in the page itself"
    return set(pg.evaluate("[...window.PB_MISSING]"))
if __name__=="__main__":
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome"); g=b.new_page(); g.add_init_script("localStorage.setItem('pasabantay-lang','fil')"); g.on("pageerror",lambda e:print("ERR",e))
        g.goto((ROOT/"index.html").as_uri()); g.wait_for_timeout(300); k=keys()|page_keys(g); print(len(k)); print("\n".join(sorted(k))); b.close()
