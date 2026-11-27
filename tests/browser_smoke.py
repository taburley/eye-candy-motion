"""Run public examples from just the installed skill, served locally with external requests blocked."""
import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ASSET = ".agents/skills/eye-candy-motion/assets/"


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


@contextmanager
def standalone_install():
    with TemporaryDirectory() as directory:
        target = Path(directory) / ".agents" / "skills" / "eye-candy-motion"
        shutil.copytree(ROOT / "skills" / "eye-candy-motion", target)
        assert (target / "SKILL.md").is_file()
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalFiles, directory=directory))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


def width_ok(page):
    extent = page.evaluate("()=>[document.documentElement.scrollWidth,innerWidth]")
    assert extent[0] <= extent[1] + 1, f"Page overflows horizontally at {extent}"


def readable(page, selectors):
    # Opaque CSS text on solid panels. Separately inspect the WebGL canvas.
    failures = page.locator(selectors).evaluate_all("""els=>{
        const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        const channels=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
            const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;return [r,g,b,a/255]};
        const over=(a,b)=>a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3]));
        const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
            .reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
        const failed=[];
        for (const el of els.filter(e=>e.getClientRects().length&&e.textContent.trim())){
            let path=[],node=el;while(node){path.push(node);node=node.parentElement}
            const bg=path.reverse().reduce((v,n)=>over(channels(getComputedStyle(n).backgroundColor),v),[255,255,255]);
            const style=getComputedStyle(el),fg=over(channels(style.color),bg),a=lum(fg),b=lum(bg);
            const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),size=parseFloat(style.fontSize);
            const threshold=(size>=24||(size>=18.66&&parseInt(style.fontWeight)>=700))?3:4.5;
            if(ratio+.01<threshold)failed.push({text:el.textContent.trim().slice(0,45),ratio:+ratio.toFixed(2)});
        }
        return failed;
    }""")
    assert not failures, f"Text contrast below the tested threshold: {failures}"


def screenshot(page, out, name):
    if out:
        page.screenshot(path=str(out / (name + ".png")), animations="disabled")


def conveyor(page, origin, out, name):
    page.goto(origin + ASSET + "conveyor.html")
    condition = page.locator("#sample")
    pause = page.locator("#pause")
    summary = page.locator("#summary")
    tread = page.locator("#tread")
    reduced = page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    expect(summary).to_have_text("Running · 1 m/s")
    assert tread.evaluate("e=>e.getAnimations().length>0") == (not reduced)
    condition.focus()
    expect(condition).to_be_focused()
    condition.press("ArrowDown")
    expect(summary).to_have_text("Signal stale · last reading 1 m/s")
    expect(page.locator("#evidence")).to_contain_text("Observation at 15 s")
    assert not tread.evaluate("e=>e.getAnimations().length")
    page.get_by_text("Read the observation table", exact=True).press("Enter")
    expect(page.locator("#rows tr").last).to_have_text("30No new sample")
    # Only actual time points are drawn. A gap cannot be bridged by a trend line.
    expect(page.locator("#trend circle")).to_have_count(4)
    condition.select_option("stopped")
    expect(summary).to_have_text("Stopped · 0 m/s")
    expect(page.locator("#rows tr").last).to_have_text("300")
    end=page.locator("#trend circle").last.get_attribute("cy")
    baseline=page.locator("#trend text").filter(has_text=re.compile("^0$"))
    assert abs(float(end)-float(baseline.get_attribute("y")))<=5
    assert not tread.evaluate("e=>e.getAnimations().length")
    for line in page.locator("#trend polyline").all():
        times=line.evaluate("e=>Array.from(e.points,p=>p.x)")
        assert all(right-left <= 60 for left,right in zip(times,times[1:])),"Trend bridges a missing sample interval"
    condition.select_option("missing")
    expect(summary).to_have_text("Speed unavailable")
    expect(page.locator("#rows tr").last).to_contain_text("No new sample")
    condition.select_option("fast")
    expect(summary).to_have_text("Running · 3 m/s")
    expect(page.locator("#evidence")).to_contain_text("0–2 m/s")
    pause.focus()
    pause.press("Enter")
    expect(pause).to_have_attribute("aria-pressed","true")
    assert not tread.evaluate("e=>e.getAnimations().length")
    expect(summary).to_have_text("Running · 3 m/s")
    pause.press("Enter")
    expect(pause).to_have_attribute("aria-pressed","false")
    expect(pause).to_be_focused()
    width_ok(page)
    readable(page,"h1,h2,label,summary,th,td,button,#evidence,#summary")
    screenshot(page,out,name+"-conveyor")
    page.goto(origin + ASSET + "conveyor.html#transfer-stock")
    expect(page.locator("#transfer-stock")).to_have_attribute("open","")
    occupied = page.locator("#loading-rack .occupied")
    expect(occupied).to_have_count(42)
    expect(page.locator("#loading-rack .empty")).to_have_count(6)
    expect(page.locator("#rack-period")).to_contain_text("14 shipped · 42 in rack")
    page.locator("#pickup-plan").select_option("missed")
    day = page.get_by_role("slider",name=re.compile("Closing stock"))
    day.press("Home")
    for _ in range(2):
        day.press("ArrowRight")
    expect(occupied).to_have_count(8)
    day.press("ArrowRight")
    expect(occupied).to_have_count(4)
    expect(page.locator("#rack-day")).to_contain_text("4 needed other storage")
    expect(day).to_be_focused()
    width_ok(page)
    readable(page, "#transfer-stock label,#rack-date,#rack-period,#rack-count,#rack-day")
    if out:
        page.locator("#transfer-stock").screenshot(path=str(out / (name+"-rack.png")),animations="disabled")


def pump(page, origin, out, name):
    page.goto(origin + ASSET + "pump-cutaway/index.html")
    part=page.locator("#part")
    motor=page.locator("#drive")
    canvas=page.locator("#cutaway-canvas")
    camera=page.locator("#camera")
    for locator in (part,motor,canvas,camera):
        expect(locator).to_be_visible()
    assert canvas.evaluate("e=>!!e.getContext('webgl2')"),"The headless browser did not render a WebGL2 scene"
    page.wait_for_function("document.querySelector('#cutaway-canvas').getModelSnapshot?.().drawCalls>0")
    mesh=canvas.evaluate("e=>e.getModelSnapshot()")
    assert mesh['unit']=='mm' and mesh['vaneCount']==7,mesh
    for dimension,axis,expected in [('plateDiameter',1,280),('shaftDiameter',1,40)]:
        actual=mesh['bounds'][dimension][axis]
        assert abs(actual-expected)<0.5, f"{dimension} rendered at {actual} mm"
    part.select_option("impeller")
    expect(page.locator("#part-title")).to_contain_text("impeller",ignore_case=True)
    expect(page.locator("#dimensions")).to_contain_text(re.compile(r"280\s*mm",re.I))
    expect(page.locator("#part-description")).to_contain_text(re.compile(r"seven|7",re.I))
    part.select_option("shaft")
    expect(page.locator("#dimensions")).to_contain_text(re.compile(r"40\s*mm",re.I))
    camera.select_option("front")
    part.select_option("impeller")
    for state, caption in [('running','running'),('stopped','stopped'),('stale','stale'),('unknown','unavailable')]:
        motor.select_option(state)
        expect(page.locator("#drive-state")).to_contain_text(caption,ignore_case=True)
        expect(camera).to_have_value("front")
        expect(part).to_have_value("impeller")
        reading=page.locator("#rpm").inner_text()
        if state=="stopped": assert re.fullmatch(r"0\s*rpm",reading,re.I),reading
        if state=="running": assert re.search(r"1,?450\s*rpm",reading,re.I),reading
        if state in ("stale","unknown"): assert not re.search(r"\d",reading),reading
    # Image changes from a deliberate keyboard orbit, while retained data stays fixed.
    reduced=page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    motor.select_option("running")
    angle=canvas.evaluate('e=>e.getModelSnapshot().shaftAngleRad')
    if reduced:
        page.wait_for_timeout(150)
        assert angle==canvas.evaluate('e=>e.getModelSnapshot().shaftAngleRad')
    else:
        page.wait_for_function("angle=>document.querySelector('#cutaway-canvas').getModelSnapshot().shaftAngleRad!==angle",arg=angle)
        toggle=page.locator("#motion")
        toggle.press("Enter")
        angle=canvas.evaluate('e=>e.getModelSnapshot().shaftAngleRad')
        page.wait_for_timeout(160)
        assert angle==canvas.evaluate('e=>e.getModelSnapshot().shaftAngleRad')
        expect(page.locator("#rpm")).to_have_text("1,450 rpm")
        toggle.press("Enter")
    motor.select_option("stopped")
    canvas.focus()
    expect(canvas).to_be_focused()
    before=canvas.screenshot()
    canvas.press("ArrowRight")
    canvas.press("+")
    assert before!=canvas.screenshot(),"Canvas did not respond to keyboard navigation"
    expect(part).to_have_value("impeller")
    for view in ("exploded","assembled","cutaway"):
        page.locator(f"[data-view={view}]").press("Enter")
    for state in ["stopped","stale","unknown"] + (["running"] if reduced else []):
        motor.select_option(state)
        page.wait_for_timeout(250)
        image=canvas.screenshot()
        page.wait_for_timeout(200)
        assert image==canvas.screenshot(),f"Motion persisted during {state} / reduced={reduced}"
    width_ok(page)
    readable(page,"h1,h2,label,#drive-state,#part-title,#dimensions")
    screenshot(page,out,name+"-pump")


def pump_fallback(browser,origin):
    context=browser.new_context(viewport={'width':390,'height':844})
    # Simulate a consumer device which does not provide a WebGL context.
    context.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.includes('webgl')?null:get.call(this,type,...args)
        };""")
    page=context.new_page()
    page.goto(origin+ASSET+"pump-cutaway/index.html")
    expect(page.locator("#canvas-note")).to_contain_text("unavailable",ignore_case=True)
    expect(page.locator("#camera")).to_be_disabled()
    page.locator("#part").select_option("shaft")
    expect(page.locator("#dimensions")).to_contain_text(re.compile(r"40\s*mm",re.I))
    expect(page.locator("#part-section path")).to_have_count(1)
    page.locator("#drive").select_option("stale")
    expect(page.locator("#drive-state")).to_contain_text("stale",ignore_case=True)
    expect(page.locator("#rpm")).not_to_contain_text(re.compile(r"\d"))
    context.close()
    print("PASS inspectable pump geometry and sample state on a device without WebGL")


def run(channel, out, example):
    if out:
        out.mkdir(parents=True,exist_ok=True)
    with standalone_install() as origin, sync_playwright() as pw:
        settings={"args":["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}
        if channel:settings["channel"]=channel
        browser=pw.chromium.launch(**settings)
        try:
            for width,theme,motion in [(1280,'light','no-preference'),(390,'dark','reduce')]:
                context=browser.new_context(viewport={'width':width,'height':860},color_scheme=theme,
                                            reduced_motion=motion,service_workers='block')
                page=context.new_page()
                page.set_default_timeout(10000)
                unexpected=[]
                def local_only(route):
                    if route.request.url.startswith(origin):route.continue_()
                    else:
                        unexpected.append("external "+route.request.url)
                        route.abort()
                context.route("**/*",local_only)
                page.on("pageerror",lambda e:unexpected.append(str(e)))
                page.on("response",lambda r:unexpected.append(f"{r.status} {r.url}") if r.status>=400 else None)
                for name,check in [("conveyor",conveyor),("pump",pump)]:
                    if example in (name,"all"):
                        check(page,origin,out,f"{width}-{theme}")
                        print(f"PASS {name}, {width}px, {theme}, {motion}")
                assert not unexpected,unexpected
                context.close()
            if example in ("all","pump"):pump_fallback(browser,origin)
        finally:
            browser.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel",help="Optional installed Chromium browser channel, e.g. msedge")
    parser.add_argument("--out",type=Path,help="Optional folder for synthetic example screenshots")
    parser.add_argument("--example",choices=["all","conveyor","pump"],default="all")
    a=parser.parse_args()
    run(a.channel,a.out,a.example)
