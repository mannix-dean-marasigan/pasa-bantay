import atexit,contextlib,datetime,pathlib,sys,time
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/"index.html").as_uri()
_s={}
def browser(): # one shared browser keeps memory use low
    if not _s:
        _s["p"]=sync_playwright().start(); _s["b"]=_s["p"].chromium.launch(channel="chrome"); atexit.register(lambda:(_s["b"].close(),_s["p"].stop()))
    return _s["b"]
@contextlib.contextmanager
def app(when="2027-01-06T10:00:00",url=URL,**kw):
    c=browser().new_context(**{"viewport":{"width":1100,"height":800},**kw}); errs=[]
    try:
        g=c.new_page(); g.set_default_timeout(8000); g.on("pageerror",lambda e:errs.append(str(e))); g.clock.set_fixed_time(datetime.datetime.fromisoformat(when)); g.goto(url)
        yield g,errs
        assert not errs,errs
    finally: c.close()
def data(g): return g.evaluate("JSON.parse(localStorage.getItem('pasabantay2'))")
def go(g,v): g.click(f"nav [data-v={v}]")
def sign(g,who,act="flood"):
    "returns the refusal text, or an empty string when signed in"
    go(g,"week"); g.evaluate("document.querySelector('#d-in').open=true")
    if g.locator(f"#in-p option[value={who}]").count()==0: return "not offered"
    g.select_option("#in-p",who); g.select_option("#in-a",act); g.click("#inf button.go"); m=g.inner_text("#in-m"); return "" if m.startswith("✓") else m
def out(g,who):
    i=next(l["id"] for l in data(g)["log"] if l["p"]==who and not l["out"]); g.click(f"#o-{i}")
def run(tests):
    bad=0; only=sys.argv[1:]
    for t in tests:
        if only and t.__name__ not in only: continue
        s=time.time()
        try: t(); print("PASS",t.__name__,f"{time.time()-s:.1f}s",flush=True)
        except Exception as e: bad+=1; print("FAIL",t.__name__,repr(e)[:700],flush=True)
    sys.exit(bad>0)
