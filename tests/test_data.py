"""Saving, backups, records, handover, language, phone layout and offline opening."""
import json,threading,functools,http.server
from common import *
from keys import keys,page_keys
VIEWS=("week","callout","people","birthdays","records")
def opened(g,s=None):
    if s: g.click(f"#subnav [data-s={s}]")
    g.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
def old_backup():
    with app() as (g,_):
        go(g,"people"); opened(g,"back"); old=[{"id":"x y","name":"<img src=x onerror=alert(1)>","birth":"2009-08","job":"warn","second":"reg","busy":"","trained":False,"served":False,"consent":True}]
        g.fill("#bk",json.dumps(old)); g.click("#bload"); assert "again" in g.inner_text("#bmsg"); g.click("#bload"); assert len(data(g)["people"])==1 and g.locator("main img").count()==0
def bad_backups():
    with app() as (g,_):
        go(g,"people"); opened(g,"back"); n=g.inner_text("#ptitle")
        for t in("","{}","null",'[{"name":"A"}]','{"people":[{"id":"\\"><b>","name":"A","birth":"2009-08","job":"warn","second":"reg"}]}','{"people":[{"id":"a","name":"A","birth":"2009-08","job":"constructor","second":"reg"}]}'):
            g.fill("#bk",t); g.click("#bload"); assert "not a Pasa" in g.inner_text("#bmsg"),t; assert g.inner_text("#ptitle")==n
def round_trip():
    with app() as (g,_):
        fill(g); sign(g,"s0"); go(g,"people"); opened(g,"back"); g.click("#bcopy"); a=data(g); t=g.input_value("#bk"); g.click("#bempty"); g.wait_for_timeout(700); g.click("#bempty"); assert data(g)["people"]==[]; shut(g); opened(g,"back")
        g.fill("#bk",t); g.click("#bload"); g.click("#bload"); b=data(g); assert a==b
def delete_undo():
    with app() as (g,_):
        sign(g,"s0"); a=data(g); go(g,"people"); g.click("[data-e=s0]"); g.click("#f-del"); b=data(g); assert all(p["id"]!="s0" for p in b["people"]) and not any(l["p"]=="s0" and not l["out"] for l in b["log"]) and "s0" not in b["papers"]; g.click("#undo"); assert data(g)==a
def undo_everything():
    with app() as (g,_):
        fill(g); a=data(g); go(g,"records"); g.click("[data-dx=d1]"); assert data(g)["drills"]==[]; g.click("#undo"); assert data(g)==a
        go(g,"people"); opened(g,"hand"); g.wait_for_timeout(700); g.click("[data-hx=h1]"); g.click("#undo"); assert data(g)==a; go(g,"callout"); g.click("#newflood"); assert data(g)["yes"]=={}; g.click("#undo"); assert data(g)==a
def own_team():
    with app() as (g,_):
        g.click("#own"); assert g.is_visible("#strip"); g.wait_for_timeout(700); g.click("#own"); assert data(g)["people"]==[] and g.is_hidden("#strip"); g.fill("#f-name","Test Person"); g.fill("#f-birth","2009-08"); g.click("#f-save"); assert data(g)["people"][0]["name"]=="Test Person"; go(g,"week"); assert g.is_visible("#w-now") and g.is_visible("#wnav")
def own_team_undo():
    with app() as (g,_):
        fill(g); a=data(g); g.dblclick("#own"); assert data(g)==a,"a fast double tap must not wipe the team"; g.wait_for_timeout(700); g.click("#own"); g.wait_for_timeout(100)
        if data(g)["people"]: g.wait_for_timeout(700); g.click("#own")
        assert data(g)["people"]==[]; shut(g); st(g,3); assert g.is_hidden("#p-crew") and g.is_visible("#p-none"); g.click("#undo"); assert data(g)==a
def double_tap_signout():
    with app() as (g,_):
        for i in("s0","s6","s7"): sign(g,i)
        g.dblclick("#onduty [data-out] >> nth=0"); assert len([l for l in data(g)["log"] if not l["out"]])==2
def back_button():
    with app() as (g,_):
        go(g,"callout"); go(g,"people"); g.go_back(); assert g.is_visible("#week") and g.is_hidden("#people")
def papers_do_not_jump():
    with app() as (g,_):
        go(g,"people"); opened(g,"paper"); g.locator("#pp-s3-conduct").scroll_into_view_if_needed(); y="document.querySelector('#pp-s3-conduct').getBoundingClientRect().top"; a=g.evaluate(y); g.click("#pp-s3-conduct"); assert data(g)["papers"]["s3"]["conduct"] and abs(g.evaluate(y)-a)<2
def copy_needs_place():
    with app() as (g,_):
        st(g,3); g.click("#next"); g.click("#mcopy"); assert "brackets" in g.inner_text("#m-m"); m=g.input_value("#msg"); assert "PROPOSED" in m; g.fill("#msg",m.replace("[place] by [time]","the hall by 1 pm")); g.click("#mcopy"); assert g.inner_text("#m-m")==""
def colours():
    with app(color_scheme="dark") as (g,_):
        bg="getComputedStyle(document.body).backgroundColor"; assert g.evaluate(bg)=="rgb(243, 244, 245)","bright by default, even on a phone in dark mode"
        g.click("#gear"); g.click("#sw [data-c=violet]"); g.click("#theme"); g.reload(); assert g.evaluate(bg)=="rgb(14, 16, 18)" and g.evaluate("document.documentElement.dataset.accent")=="violet","choices are remembered"
def not_free_range():
    with app() as (g,_):
        wk(g,"free"); g.click("[data-sheet=d-off]"); g.click("#of button"); assert "Choose" in g.inner_text("#of-m"); g.select_option("#of-p","s20"); g.fill("#of-a","2027-01-06"); g.fill("#of-b","2027-01-08"); g.click("#of button"); assert len(data(g)["off"]["s20"])==3; g.click("[data-sheet=d-off]"); g.select_option("#of-r","free"); g.click("#of button"); assert not data(g)["off"].get("s20")
def records():
    with app() as (g,_):
        go(g,"records"); g.click("[data-sheet=d-drill]"); [g.click(f"#dw-{i}") for i in("s0","s6")]; g.fill("#d-w","Late start"); g.click("#df button.go"); d=data(g)["drills"][-1]; assert not d["ready"] and d["came"]==["s0","s6"]
        g.click("[data-sheet=d-drill]"); [g.click(f"#dw-s{i}") for i in(0,1,6,7,20,21,23,24)]; g.click("#df button.go"); assert data(g)["drills"][-1]["ready"]
        assert "8.0" in g.inner_text("#rep"),g.inner_text("#rep"); g.select_option("#v-p","s8"); assert "2.0" in g.inner_text("#srv")
def handover():
    with app() as (g,_):
        go(g,"people"); opened(g,"hand"); g.click("[data-sheet=d-hf]"); g.select_option("#h-from","s9"); g.select_option("#h-to","s9"); g.click("#hf button.go"); assert "different" in g.inner_text("#h-msg"); g.select_option("#h-to","s20"); g.click("#hf button.go"); h=data(g)["hand"][-1]; assert h["from"]=="s9"
        opened(g,"hand"); [g.check(f"#{h['id']}-{k}") for k in("guide","video","shared","access")]; assert "Handover complete" in g.inner_text("#hands")
def filipino():
    with app() as (g,_):
        lang(g); have=set(g.evaluate("Object.keys(PB_FIL)")); miss=(keys()|page_keys(g))-have; assert not miss,sorted(miss)
        bad=g.evaluate("Object.entries(PB_FIL).filter(([k,v])=>String(k.match(/\\{\\w+\\}/g)?.sort())!==String(v.match(/\\{\\w+\\}/g)?.sort())).map(x=>x[0])"); assert not bad,bad
def phone_width():
    for w in(320,360,390):
        with app(viewport={"width":w,"height":740},has_touch=True,is_mobile=True) as (g,_):
            for lg in range(2):
                if lg: lang(g)
                for v in VIEWS:
                    go(g,v)
                    for sb in(("team","hand","skill","paper","back") if v=="people" else("now","duty","free","on") if v=="week" else(1,2,3,4) if v=="callout" else(None,)):
                        wk(g,sb) if v=="week" else st(g,sb) if v=="callout" else 0
                        opened(g,sb if v=="people" else None); assert g.evaluate("document.documentElement.scrollWidth")<=w,(w,v,sb,lg,g.evaluate("document.documentElement.scrollWidth"))
def sheets_fit():
    with app(viewport={"width":320,"height":640},has_touch=True,is_mobile=True) as (g,_):
        for lg in range(2):
            if lg: lang(g)
            for i in g.evaluate("[...document.querySelectorAll('dialog')].map(d=>d.id)"):
                r=g.evaluate("i=>{const d=document.getElementById(i);d.showModal();const r=[d.scrollWidth,d.clientWidth,d.querySelector('[data-close]').getBoundingClientRect().right];d.close();return r}",i); assert r[0]<=r[1] and r[2]<=320,(i,r)
def offline():
    H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)); H.log_message=lambda *a:None
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k): super().__init__(*a,directory=str(ROOT),**k)
        def log_message(s,*a): pass
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
    with app(url=f"http://localhost:{srv.server_port}/") as (g,_):
        g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.reload(); fill(g); srv.shutdown(); srv.server_close(); g.context.set_offline(True); g.reload(); assert "Choose" not in g.locator("#w-talk-who").text_content(),"saved duty must survive offline"
if __name__=="__main__": run([colours,own_team_undo,double_tap_signout,back_button,papers_do_not_jump,copy_needs_place,undo_everything,own_team,not_free_range,old_backup,bad_backups,round_trip,delete_undo,records,handover,filipino,phone_width,sheets_fit,offline])
