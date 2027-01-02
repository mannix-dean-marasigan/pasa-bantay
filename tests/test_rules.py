"""Safety rules: ages, training, consent, supervision, hours and rest. Sample ids: s0-s2 leads, s6-s7 first-aiders, s18-s29 under 18."""
import json
from common import *
def clear(g): st(g,2); g.click("#clear")
def no(g): return g.locator("#posts .no").count()
def tap(g,i,n=1):
    for _ in range(n): g.click(f"#y-{i}")
def crew_rules():
    with app() as (g,_):
        clear(g); tap(g,"s25"); assert no(g)==6,"a minor alone must not be placed"
        tap(g,"s0"); tap(g,"s6"); assert no(g)==3,"two adults on the day shift allow one minor"
        clear(g)
        for i in("s0","s1","s6","s7"): tap(g,i,2)
        g.click("#st-3"); t=g.inner_text("#posts").replace("\n"," "); assert "Shift lead, night Not replied yet" in t and g.locator("#posts .no").count()>=2,t
        clear(g); [tap(g,f"s{i}") for i in range(30) if g.is_enabled(f"#y-s{i}")]; assert no(g)==0 and "Lean" in g.inner_text("#cname"),g.inner_text("#crew")
        go(g,"people"); g.click("[data-e=s2]"); g.select_option("#f-third","evac"); g.click("#f-save"); go(g,"callout"); assert "Full" in g.inner_text("#cname") and g.locator("#posts > div").count()==14
def birthday_boundary():
    # s15 turns 18 in January 2027: an adult from 1 February, never earlier
    for when,want in(("2027-01-31T10:00:00","Support only"),("2027-02-01T10:00:00","not yet trained")):
        with app(when) as (g,_):
            g.evaluate("0"); go(g,"people"); g.fill("#q","Paolo"); assert want in g.inner_text("#tb"),(when,g.inner_text("#tb"))
def signin_supervision():
    with app() as (g,_):
        assert "adult shift lead" in sign(g,"s25"); assert sign(g,"s0")==""; assert "different adult" in sign(g,"s25"),"one adult is not enough"
        assert sign(g,"s6")==""; assert sign(g,"s25")==""; assert g.inner_text("#cover")==""
        out(g,"s6"); assert "under-18" in g.inner_text("#cover").lower(),"losing cover must warn"
def signin_night():
    for when,ok in(("2027-01-06T06:59:00",False),("2027-01-06T07:00:00",True),("2027-01-06T16:00:00",True),("2027-01-06T16:01:00",False),("2027-01-06T19:00:00",False)):
        with app(when) as (g,_):
            sign(g,"s0"); sign(g,"s6"); m=sign(g,"s25"); assert (m=="")==ok,(when,m)
def hours_and_rest():
    with app("2027-01-06T07:30:00") as (g,_):
        sign(g,"s0"); sign(g,"s6"); sign(g,"s25")
        g.clock.set_fixed_time("2027-01-06T15:35:00"); g.reload(); assert "8 hours" in g.inner_text("#onduty")
        out(g,"s25"); assert "8 hours" in sign(g,"s25")
        g.clock.set_fixed_time("2027-01-06T19:35:00"); g.reload(); assert "12 hours" in g.inner_text("#onduty"); out(g,"s0"); assert "rest" in sign(g,"s0")
        g.clock.set_fixed_time("2027-01-07T08:10:00"); g.reload(); assert sign(g,"s0")=="","rested for 12 hours"
def after_seven():
    with app("2027-01-06T15:00:00") as (g,_):
        sign(g,"s0"); sign(g,"s6"); sign(g,"s25"); g.clock.set_fixed_time("2027-01-06T19:01:00"); g.reload(); assert "7 p.m." in g.inner_text("#onduty") and "Zed" in g.inner_text("#todo")
def forced_evacuation():
    with app() as (g,_):
        sign(g,"s0"); sign(g,"s6"); st(g,1); g.click("#al-forced"); assert g.inner_text("#posts")=="" and "send no one" in g.inner_text("#cname")
        assert g.locator("#tpl option[value=crew]").count()==0 and "FORCED" in g.input_value("#msg"); go(g,"week"); assert "no under-18" in sign(g,"s25")
def crew_message_stays_true():
    with app() as (g,_):
        st(g,1); g.click("#al-red"); st(g,4); m=g.input_value("#msg"); assert "PROPOSED CREW" in m; g.fill("#msg",m.replace("[place] by [time]","the hall by 1 p.m.")); st(g,2); g.click("#y-s20"); assert g.input_value("#msg").endswith("the hall by 1 p.m..")
        g.click("#clear"); assert "NOT COMPLETE" in g.input_value("#msg") and "Ana" not in g.input_value("#msg"); g.click("#undo"); assert "PROPOSED CREW" in g.input_value("#msg")
def double_tap_signin():
    with app() as (g,_):
        wk(g,"on"); g.click("#b-in"); g.select_option("#in-p","s0"); n=len([l for l in (data(g) or {"log":[]})["log"] if not l["out"]]) if g.evaluate("!!localStorage.pasabantay2") else 0; g.dblclick("#inf button.go"); assert len([l for l in data(g)["log"] if not l["out"]])==n+1
def consent():
    with app() as (g,_):
        go(g,"people"); g.click("[data-e=s25]"); g.uncheck("#f-consent"); g.click("#f-save")
        go(g,"callout"); assert g.is_disabled("#y-s25")
        go(g,"week"); sign(g,"s0"); sign(g,"s6"); assert "consent" in sign(g,"s25")
def lead_needs_season():
    with app() as (g,_):
        go(g,"people"); g.click("[data-e=s0]"); g.uncheck("#f-served"); g.click("#f-save"); go(g,"week"); sign(g,"s0"); sign(g,"s4"); assert sign(g,"s25")!="","a first-season adult cannot be the shift lead"
def roster_rules():
    with app() as (g,_):
        fill(g); d=data(g); w=d["weeks"]["2027-01-04"]; assert all(w[k]["who"] and w[k]["back"] and w[k]["who"]!=w[k]["back"] for k in("mon1","mon2","train","talk")),w
        assert "Exam" in g.inner_text("#duties"); g.click("#w-mon1-swap"); w=data(g)["weeks"]["2027-01-04"]["mon1"]; assert w["who"]!="s8"
        off=data(g)["off"].get(w["who"],{}); assert not set(off)&{"2027-01-04","2027-01-05","2027-01-06"}
        for _ in range(5): g.click("#wnext"); g.click("#fill")
        n={}
        import datetime as D
        day={"mon1":0,"mon2":3,"train":5,"talk":4}
        for wk,o in data(g)["weeks"].items():
            for k,x in o.items():
                if x["who"]: m=(D.date.fromisoformat(wk)+D.timedelta(day[k])).isoformat()[:7]; n[m,x["who"]]=n.get((m,x["who"]),0)+1
        assert max(n.values())<=2,n
def reserve_not_rostered():
    with app() as (g,_):
        go(g,"people"); g.click("[data-e=s28]"); g.check("#f-reserve"); g.click("#f-save"); wk(g,"duty"); g.click("#w-talk-who"); assert g.locator("#pk-l [data-to=s27]").count()==1 and g.locator("#pk-l [data-to=s28]").count()==0
def evacuation_after_seven():
    with app("2027-01-06T15:00:00") as (g,_):
        sign(g,"s0"); sign(g,"s6"); sign(g,"s25"); st(g,1); g.click("#al-forced"); g.clock.set_fixed_time("2027-01-06T19:01:00"); g.reload(); wk(g,"on"); t=g.inner_text("#onduty"); assert "inside the centre" in t and "Relieve" not in t
        go(g,"callout"); assert "FORCED" in g.input_value("#msg") and g.locator("#tpl option[value=standby]").count()==0 and "Zed" in g.inner_text("#banner")
def no_way_round():
    with app() as (g,_):
        st(g,1); g.click("#al-red")
        for a in("duty","training","drill"): assert "only for flood duty" in sign(g,"s25",a),a
    with app("2027-01-06T01:00:00") as (g,_):
        assert "cannot start" in sign(g,"s25","training"); assert "trained adults" in sign(g,"s10"),"an untrained adult cannot start at night"; assert sign(g,"s0")=="" and "Two trained adults" in g.inner_text("#onduty"); assert sign(g,"s6")=="" and "Two trained adults" not in g.inner_text("#onduty")
def people_keep_their_post():
    with app() as (g,_):
        st(g,2); g.click("#y-s2"); st(g,3); lead=g.locator("#posts [data-post='lead day']").get_attribute("data-in"); aid=g.locator("#posts [data-post='aid day']").get_attribute("data-in"); g.click("#posts [data-post='lead day']"); g.click("#posts [data-post='aid day']")
        nm=lambda i:g.locator(f"#y-{i} span").text_content().split("Adult")[0]
        st(g,2); [g.click(f"#y-{aid}") for _ in range(3)]; st(g,3); first=g.locator("#posts > div").nth(0).inner_text(); assert nm(lead) in first and "On duty" in first,first
def message_follows_people():
    with app() as (g,_):
        st(g,3); g.click("#next"); m=g.input_value("#msg"); lead=m.split("Shift lead (day): ")[1].split("\n")[0]; i={"Ana":"s0","Ben":"s1"}[lead]; go(g,"people"); g.click(f"[data-e={i}]"); g.uncheck("#f-trained"); g.click("#f-save"); go(g,"callout"); assert lead not in g.input_value("#msg")
def resting_not_proposed():
    with app("2027-01-06T08:00:00") as (g,_):
        sign(g,"s0"); g.clock.set_fixed_time("2027-01-06T20:30:00"); g.reload(); out(g,"s0"); st(g,2); assert "Resting" in g.inner_text("#y-s0"); g.click("#y-s0"); st(g,3); assert "Ana" not in g.inner_text("#posts")
def picker():
    with app() as (g,_):
        go(g,"people"); g.click("[data-e=s25]"); g.uncheck("#f-consent"); g.click("#f-save"); wk(g,"duty"); g.click("#w-mon1-who")
        assert g.is_disabled("#pk-l [data-to=s25]"),"no consent, no duty"; assert g.is_disabled("#pk-l [data-to=s21]"),"already the backup"; assert "Exam" in g.inner_text("#pk-l [data-to=s8]")
        g.fill("#pk-q","carla"); assert g.locator("#pk-l [data-to]:visible").count()<=2; g.click("#pk-l [data-to=s2]"); assert data(g)["weeks"]["2027-01-04"]["mon1"]["who"]=="s2" and g.locator("dialog[open]").count()==0
def flood_steps():
    with app() as (g,_):
        go(g,"callout"); g.click("#al-orange"); g.click("#next"); assert g.is_visible("#p-who") and g.is_hidden("#p-alert"); g.click("#next"); assert g.is_visible("#p-crew"); g.click("#next"); assert "PROPOSED" in g.input_value("#msg") and g.is_hidden("#bar")
        g.click("#st-1"); g.click("#al-forced"); g.click("#next"); assert g.is_visible("#p-msg") and "FORCED" in g.input_value("#msg"),"a forced evacuation goes straight to its message"
if __name__=="__main__": run([evacuation_after_seven,no_way_round,people_keep_their_post,message_follows_people,resting_not_proposed,picker,flood_steps,after_seven,forced_evacuation,crew_message_stays_true,double_tap_signin,crew_rules,birthday_boundary,signin_supervision,signin_night,hours_and_rest,consent,lead_needs_season,roster_rules,reserve_not_rostered])
