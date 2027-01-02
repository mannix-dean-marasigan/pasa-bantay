"""Replies (yes, no, no reply), who to ask, the flood card, the six-week outlook and pasting a list."""
from common import *
def three_answers():
    with app() as (g,_):
        st(g,2); g.click("#clear"); g.click("#y-s0"); assert data(g)["yes"]["s0"]=="both"
        for _ in range(3): g.click("#y-s0")
        d=data(g); assert "s0" not in d["yes"] and d["no"]=={"s0":True} and "Not coming" in g.inner_text("#y-s0"); g.reload(); assert data(g)["no"]=={"s0":True}; go(g,"callout"); g.click("#st-2"); g.click("#y-s0"); assert data(g)["no"]=={} and data(g)["yes"]=={},"back to no reply"
        g.click("#y-s25"); assert data(g)["yes"]["s25"]=="day"; g.click("#y-s25"); assert data(g)["no"]=={"s25":True},"an under-18 is never put on nights"
def filter_stays_still():
    with app() as (g,_):
        st(g,2); g.click("#rf-wait"); n=g.locator("#who button").count(); assert n==20,n; g.click("#y-s2"); assert g.locator("#who button").count()==n,"a name must not move when tapped"; assert "19" in g.inner_text("#rf-wait"); g.click("#rf-yes"); assert g.locator("#who button").count()==11; g.click("#st-1"); g.click("#st-2"); assert g.locator("#who button").count()==30
def reminder():
    with app() as (g,_):
        sign(g,"s5"); st(g,2); [g.click("#y-s2") for _ in range(4)]; g.click("#b-rem"); m=g.input_value("#msg"); assert "Carla" not in m and "Ana" not in m and "Ella" in m and "Fely" not in m,m
        g.click("#st-1"); g.click("#al-forced"); assert g.locator("#tpl option[value=remind]").count()==0 and "FORCED" in g.input_value("#msg"); g.click("#st-2"); assert g.is_hidden("#b-rem")
def who_to_ask():
    with app() as (g,_):
        st(g,2); g.click("#clear"); g.click("#st-3"); t=g.inner_text("#posts"); first=g.locator("#posts > div").nth(0).inner_text(); assert "Ana, Ben" in first and "Abby" not in t and "Xia" not in t,("under-18s are not suggested before two adults cover the day",t)
        g.click("#st-2"); g.click("#y-s0"); g.click("#y-s6"); g.click("#y-s1"); [g.click("#y-s1") for _ in range(3)]; g.click("#st-3"); t=g.inner_text("#posts"); assert "Ben" not in t,"someone who said no is not asked again"; assert "Not replied yet" in t
    with app("2027-01-06T20:00:00") as (g,_):
        st(g,2); g.click("#clear"); [g.click(f"#y-{i}") for i in("s0","s1","s6","s7")]; g.click("#st-3"); kids={p["name"] for p in data(g)["people"] if p["birth"]>"2009-01"}; t=g.inner_text("#posts"); assert not [k for k in kids if k in t],t
def flood_card():
    with app() as (g,_):
        assert g.is_hidden("#live"); st(g,1); g.click("#al-orange"); go(g,"week"); t=g.inner_text("#live"); assert "Orange" in t and "10 said yes, 20 no reply, 0 on flood" in t,t; g.click("#live"); assert g.is_visible("#p-crew"); g.click("#st-1"); g.click("#al-forced"); go(g,"week"); assert "send no one" in g.inner_text("#live"); g.click("#live"); assert g.is_visible("#p-msg")
def six_weeks():
    with app() as (g,_):
        wk(g,"free"); assert g.locator("#ahead li").count()==6 and "Lean" in g.inner_text("#ah-2"); g.click("[data-sheet=d-off]")
        for i in("s0","s1","s2","s3","s5","s6","s7"): g.select_option("#of-p",i); g.fill("#of-a","2027-01-20"); g.fill("#of-b","2027-01-20"); g.click("#of button"); g.click("[data-sheet=d-off]")
        shut(g); t=g.inner_text("#ah-2"); assert "Wed" in t and "no safe crew" in t,t; g.click("#ah-2"); assert "18 Jan" in g.inner_text("#fwk") and g.locator("#days .thin").count()==1
        g.click("#fprev"); assert "11 Jan" in g.inner_text("#fwk")
def paste_list():
    with app() as (g,_):
        go(g,"people"); g.click("#b-many"); assert g.is_disabled("#many-go")
        g.fill("#many","Name\tBirth month\tJob\nRosa P\t2009-08\tWarnings\tRegistration\nLito, Aug 2008\n<b>x</b>; 03/2009; relief; warn\nana, 2009-01\nNoDate, soon\nKulas, 2030-01\nMayet, 2009-02, cooking\nrosa p, 2009-08\nBad, 2009-13")
        assert "Add 3" in g.inner_text("#many-go") and g.locator("#many-l li").count()==6,g.inner_text("#many-l"); g.click("#many-go"); P={p["name"]:p for p in data(g)["people"]}; assert len(P)==33 and P["Rosa P"]["job"]=="warn" and P["Lito"]["birth"]=="2008-08" and P["<b>x</b>"]["second"]=="warn" and not P["Lito"]["consent"]
        assert "Lito" not in g.input_value("#many") and "NoDate" in g.input_value("#many"),"problem lines stay to be fixed"; shut(g); g.click("#undo"); assert len(data(g)["people"])==30
        g.click("#b-many"); g.fill("#many","Rosa P, Ago 2009"); g.click("#many-go"); assert g.locator("dialog[open]").count()==0; i=data(g)["people"][-1]["id"]; go(g,"callout"); assert g.is_disabled(f"#y-{i}"),"no consent, no flood duty"; go(g,"people"); g.click("#subnav [data-s=paper]"); g.click(f"#pp-{i}-consent"); assert data(g)["people"][-1]["consent"]; go(g,"callout"); assert g.is_enabled(f"#y-{i}")
def big_labels():
    with app(viewport={"width":320,"height":640},has_touch=True,is_mobile=True) as (g,_):
        g.add_style_tag(content="nav button{font-size:22px!important}"); g.wait_for_timeout(150); st(g,2); r=g.evaluate("[...document.querySelectorAll('nav button')].every(b=>b.scrollWidth<=b.clientWidth+1)&&document.querySelector('#bar').getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top+1"); assert r
if __name__=="__main__": run([three_answers,filter_stays_still,reminder,who_to_ask,flood_card,six_weeks,paste_list,big_labels])
