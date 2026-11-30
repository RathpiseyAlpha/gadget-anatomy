"""Check Gadget Anatomy in a real browser (headless Chrome, real mouse and keyboard), against the built site.

  node node_modules/vite/bin/vite.js build
  node node_modules/vite/bin/vite.js preview --port 4330 --strictPort      (leave running)
  python -I tools/check.py [http://localhost:4330/]

Every check can fail: each one reads what the page shows after a real action.
"""
import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from cdp import Page  # noqa: E402

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4330/"
AXE = (HERE.parent / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")
ERRS = "window.__errs=[]; addEventListener('error', e => window.__errs.push(String(e.message))); addEventListener('unhandledrejection', e => window.__errs.push(String(e.reason)));"
results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))


def wait(p, cond, timeout=6.0):
    end = time.time() + timeout
    while time.time() < end:
        if p.js(cond):
            return True
        time.sleep(0.15)
    return False


def key(p, k, code=None, vk=0):
    p.call("Input.dispatchKeyEvent", type="keyDown", key=k, code=code or k, windowsVirtualKeyCode=vk)
    p.call("Input.dispatchKeyEvent", type="keyUp", key=k, code=code or k, windowsVirtualKeyCode=vk)


def click_at(p, x, y):
    for t in ("mousePressed", "mouseReleased"):
        p.call("Input.dispatchMouseEvent", type=t, x=x, y=y, button="left", clickCount=1)


def pressed(p, scope=".plist"):
    return p.js(f"return document.querySelector('{scope} [aria-pressed=true]')?.dataset.part || null;")


def card_title(p):
    return p.js("return document.querySelector('.part-card h2')?.textContent || '';")


def page(w=1366, h=768, theme="light", gl=True):
    p = Page(URL, w, h)
    src = ERRS + f"try {{ localStorage.setItem('ga-theme', '{theme}'); }} catch (e) {{}}"
    if not gl:
        src += "const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); };"
    p.call("Page.addScriptToEvaluateOnNewDocument", source=src)
    return p


# ---------------------------------------------------------------- 1. Using it
p = page()
try:
    p.goto(URL, wait=1.5)
    # Thumbnails are drawn one a frame after the page shows; the reused laptop takes longest. Wait for all of them.
    wait(p, "return [...document.querySelectorAll('.device img')].filter(i => i.src.startsWith('data:image/png') && i.naturalWidth > 100).length === 8", 20)
    s = p.js("""return {cards: document.querySelectorAll('.device').length, thumbs: [...document.querySelectorAll('.device img')].filter(i => i.src.startsWith('data:image/png') && i.naturalWidth > 100).length,
      compare: !!document.querySelector('a[href="#/compare"]'), foot: document.querySelector('.foot')?.textContent || ''};""")
    check("the shelf shows eight devices, each pictured from its 3D model", s["cards"] == 8 and s["thumbs"] == 8, json.dumps(s)[:120])
    check("the shelf links to the comparison and to the credits, and says it is not affiliated", s["compare"] and "Not affiliated with Apple, Samsung, Lenovo or iFixit" in s["foot"] and "licences" in s["foot"])

    p.js("document.querySelector('.device').click();")
    wait(p, "return !!document.querySelector('.stage canvas');")
    d = p.js("return {canvas: !!document.querySelector('.stage canvas'), list: document.querySelectorAll('.plist [data-part]').length, sel: document.querySelector('.plist [aria-pressed=true] .pname')?.textContent, title: document.querySelector('.title')?.textContent};")
    check("opening the iPhone shows it in 3D with its thirteen parts listed by job, the battery selected", d["canvas"] and d["list"] == 13 and d["sel"] == "Battery" and "iPhone 13 Pro" in d["title"], json.dumps(d))
    check("the battery's card: its job, two sentences, an example, and that its place is approximate",
          card_title(p) == "Battery" and p.js("return document.querySelector('.part-card').textContent.includes('Connect and power') && document.querySelector('.part-card .eg') !== null && document.querySelector('.part-card').textContent.includes('approximate');"))

    p.js("document.querySelector('.plist [data-part=\"phone-board\"]').click();")
    time.sleep(0.4)
    b = p.js("return {title: document.querySelector('.part-card h2')?.textContent, img: document.querySelector('.part-card img')?.getAttribute('src'), cred: document.querySelector('.part-card figcaption')?.textContent, hash: location.hash};")
    check("picking Main board in the list shows its card with the iPhone's own board photo, credited, and the address follows",
          b["title"] == "Main board" and b["img"] == "photos/iphone13pro-board.jpg" and "CC BY-NC-SA 3.0" in (b["cred"] or "") and b["hash"] == "#/d/iphone/phone-board", json.dumps(b)[:200])

    p.js("document.querySelector('.plist [data-part=\"phone-board\"]').focus();")
    key(p, "ArrowDown", vk=40)
    time.sleep(0.3)
    check("the down arrow moves to the next part in the list (grouped by job: Main board, then Screen)", pressed(p) == "phone-screen" and p.js("return document.activeElement.dataset.part") == "phone-screen", pressed(p))

    # A click on the model picks the part under the pointer: aim just under the dot where the Screen label's line starts.
    p.js("document.querySelector('.plist [data-part=\"phone-sim\"]').click();")
    time.sleep(3.0)
    pos = p.js("""const l = [...document.querySelectorAll('.lbl')].find(e => e.querySelector('.t').firstChild.textContent === 'Screen' && e.style.display !== 'none'); if (!l) return null;
      const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + Number(l.dataset.ax), r.top + Number(l.dataset.ay) + 6];""")
    if pos:
        click_at(p, pos[0], pos[1])
        time.sleep(0.5)
    check("clicking the screen in 3D selects the screen", pos is not None and pressed(p) == "phone-screen", f"{pressed(p)} at {pos}")

    before = p.js("return [document.getElementById('apart').textContent, Number(document.getElementById('apartRange').value)]")
    p.js("document.getElementById('apart').click();")
    label_now = p.js("return document.getElementById('apart').textContent")
    time.sleep(0.8)
    mid = p.js("return Number(document.getElementById('apartRange').value)")
    wait(p, "return Number(document.getElementById('apartRange').value) === 0", 5)
    after = p.js("return [document.getElementById('apart').textContent, Number(document.getElementById('apartRange').value)]")
    p.js("document.body.focus();")
    key(p, "t", "KeyT", 84)
    again = p.js("return document.getElementById('apart').textContent")
    check("the model opens taken apart; Put together plays it back (the slider follows), and the T key takes it apart again",
          before == ["Put together", 1] and label_now == "Take apart" and 0 < mid < 1 and after == ["Take apart", 0] and again == "Put together", f"{before} -> {label_now}, {mid} -> {after} -> {again}")

    p.js("document.querySelector('[data-mode=photo]').click();")
    time.sleep(0.6)
    ph = p.js("return {pins: document.querySelectorAll('.stage .pin').length, canvas: !!document.querySelector('.stage canvas'), credit: document.querySelector('.stage .credit')?.textContent || '', apart: document.querySelector('.explode').hidden, hash: location.hash};")
    check("the photo view shows the real teardown with six pins, credited; no 3D and no Take apart", ph["pins"] == 6 and not ph["canvas"] and "Tobias Isakeit" in ph["credit"] and ph["apart"] and ph["hash"].endswith("?photo"), json.dumps(ph)[:200])
    p.js("document.querySelectorAll('.stage .pin')[0].click();")
    time.sleep(0.3)
    check("a pin selects its part, in the list too", pressed(p) == "phone-battery" and card_title(p) == "Battery", pressed(p))

    p.js("[...document.querySelectorAll('.part-card a')].find(a => a.textContent.includes('Android')).click();")
    time.sleep(2.0)
    g = p.js("return {title: document.querySelector('.title')?.textContent, sel: document.querySelector('.plist [aria-pressed=true]')?.dataset.part, img: document.querySelector('.part-card img')?.getAttribute('src'), pins: document.querySelectorAll('.stage .pin').length};")
    check("'See it in the Android phone' opens the Galaxy at the same part, with the Galaxy's own battery photo",
          "Galaxy S23" in (g["title"] or "") and g["sel"] == "phone-battery" and g["img"] == "photos/galaxys23-battery.jpg" and g["pins"] == 6, json.dumps(g))

    p.goto(URL + "#/compare/phone-board", wait=2.0)
    c = p.js("return {on: document.querySelectorAll('.cmp .pin[aria-pressed=true]').length, which: [...document.querySelectorAll('.cmp .pin[aria-pressed=true]')].map(b => b.dataset.part), card: document.querySelector('#card h2')?.textContent};")
    check("compare: the main board lights up on both phones, with its card", c["on"] == 2 and set(c["which"]) == {"phone-board"} and c["card"] == "Main board", json.dumps(c))
    p.js("[...document.querySelectorAll('.legend button')].find(b => b.textContent.includes('SIM')).click();")
    time.sleep(0.3)
    check("picking SIM tray in the legend lights it on both photos", p.js("return [...document.querySelectorAll('.cmp .pin[aria-pressed=true]')].map(b => b.dataset.part).join()") == "phone-sim,phone-sim")

    p.goto(URL + "#/x/pc-ram", wait=2.5)
    x = p.js("return {canvas: !!document.querySelector('.stage canvas'), labels: [...document.querySelectorAll('.lbl')].filter(l => l.style.display !== 'none').map(l => [l.querySelector('.t').firstChild.textContent, l.querySelector('small')?.textContent]), measure: document.querySelector('.measure')?.textContent || ''};")
    check("the RAM close-up turns the stick in 3D with its pieces labelled (name and note) and its measured size", x["canvas"] and len(x["labels"]) == 4 and ["Notch", "fits one way only"] in x["labels"] and "133.35 mm" in x["measure"], json.dumps(x)[:200])

    p.goto(URL + "#/show/laptop/lap-fan", wait=2.5)
    a1 = p.js("return [document.getElementById('pname').textContent, document.getElementById('pnum').textContent]")
    key(p, "ArrowRight", vk=39)
    time.sleep(0.3)
    a2 = p.js("return [document.getElementById('pname').textContent, location.hash]")
    big = p.js("return parseFloat(getComputedStyle(document.getElementById('pname')).fontSize)")
    check("the projector shows one part in large type; the right arrow moves to the next part", a1 == ["Fan and heat pipe", "5"] and a2[0] == "RAM" and a2[1] == "#/show/laptop/lap-ram" and big >= 60, f"{a1} -> {a2}, {big}px")
    check("the projector shows nothing about anyone: no names, no scores", not p.js("return /score|student|progress/i.test(document.body.innerText)"))
    key(p, "Escape", vk=27)
    time.sleep(1.0)
    check("Escape leaves the projector to the same part in the viewer", p.js("return location.hash") == "#/d/laptop/lap-ram", p.js("return location.hash"))

    # Journeys
    p.goto(URL, wait=2.0)
    p.js("[...document.querySelectorAll('.jcard')].find(a => a.textContent.includes('Open a website')).click();")
    wait(p, "return !!document.getElementById('count')")
    time.sleep(1.0)
    j1 = p.js("return {count: document.getElementById('count').textContent, title: document.getElementById('stitle').textContent, place: document.querySelector('.ribbon [aria-current]')?.textContent, back: document.getElementById('back').disabled, canvas: !!document.querySelector('.board canvas')}")
    check("a journey opens at step 1 of 9 from the home page, inside the laptop, with its map", j1["count"].startswith("Step 1 of 9") and j1["place"] == "Inside the laptop" and j1["back"] and j1["canvas"], json.dumps(j1))
    p.js("document.getElementById('next').click();")
    key(p, "ArrowRight", vk=39); key(p, "ArrowRight", vk=39); key(p, "ArrowRight", vk=39)
    time.sleep(0.4)
    j2 = p.js("return {count: document.getElementById('count').textContent, title: document.getElementById('stitle').textContent, hash: location.hash, place: document.querySelector('.ribbon [aria-current]')?.textContent, done: [...document.querySelectorAll('.ribbon .done')].map(l => l.textContent), who: document.getElementById('who').textContent}")
    check("Next and the right arrow move along; the ribbon marks where it is and where it has been", j2["count"].startswith("Step 5 of 9") and j2["title"] == "A DNS server finds the address" and j2["hash"] == "#/j/open-a-website/5"
          and j2["place"] == "The internet" and len(j2["done"]) == 3 and "DNS server" in j2["who"], json.dumps(j2)[:240])
    p.js("document.querySelector('[data-step=\"8\"]').click();")
    j3 = p.js("return [document.getElementById('count').textContent, document.getElementById('next').textContent, document.activeElement.id]")
    check("a step number jumps there (focus moves to the step); the last step offers Start again", j3[0].startswith("Step 9 of 9") and j3[1] == "Start again" and j3[2] == "stitle", json.dumps(j3))
    p.js("document.getElementById('next').click();")
    check("Start again goes back to step 1", p.js("return document.getElementById('count').textContent").startswith("Step 1 of 9"))
    p.js("[...document.querySelectorAll('#who a')][0].click();")
    time.sleep(2.0)
    check("a step's 'See the ... in the laptop' opens that part in 3D", p.js("return location.hash").startswith("#/d/laptop/lap-"), p.js("return location.hash"))

    # M7a: three more journeys (SPEC 14.1), each opened from the home page and stepped to its end.
    for jid, title, n_steps, places, last in (
        ("tap-to-pay", "Tap to pay (NFC)", 8, ["Inside your phone", "The shop's card reader", "Payment network and bank"], "The reader beeps"),
        ("borrow-a-book", "Borrow a library book (RFID)", 7, ["The book", "The checkout desk", "The library's computer"], 'The desk says "borrowed"'),
        ("packet-trip", "A packet's trip", 9, ["Your home", "Your provider", "Across the internet", "The website's data centre"], "Home again"),
    ):
        p.goto(URL, wait=2.0)
        p.js(f"[...document.querySelectorAll('.jcard')].find(a => a.textContent.includes({json.dumps(title)})).click();")
        wait(p, "return !!document.getElementById('count') && !!document.querySelector('.board canvas')")
        time.sleep(0.8)
        jn = p.js("return {count: document.getElementById('count').textContent, ribbon: [...document.querySelectorAll('.ribbon li')].map(l => l.textContent.replace('✓', '').trim()), hash: location.hash, steps: document.querySelectorAll('#steps button').length}")
        p.js(f"document.querySelector('[data-step=\"{n_steps - 1}\"]').click();")
        time.sleep(0.5)
        jl = p.js("return [document.getElementById('stitle').textContent, document.getElementById('next').textContent, [...document.querySelectorAll('.ribbon .done')].length]")
        check(f"the journey '{title}' opens from the home page at step 1 of {n_steps} with its {len(places)} places, and its last step is '{last}'",
              jn["count"].startswith(f"Step 1 of {n_steps}") and jn["ribbon"] == places and jn["hash"] == f"#/j/{jid}/1" and jn["steps"] == n_steps
              and jl[0] == last and jl[1] == "Start again", json.dumps([jn, jl])[:260])

    # M7b: network scenes (SPEC 14.1). The Networks tab on the home page, a scene's layers one at a time, the address in the URL.
    p.goto(URL, wait=2.0)
    p.js("document.getElementById('tab-networks').click();")
    TOP = "return {maps: document.querySelectorAll('#panel-networks .jcard[data-kind=scene]').length, shown: [...document.querySelectorAll('.topic-panel')].filter(x => !x.hidden).map(x => x.id), sel: document.querySelector('.topic-tabs .tab[aria-selected=true]').firstElementChild.nextSibling.textContent, hash: location.hash}"
    tn = p.js(TOP)
    check("the Networks topic on the home page shows the five network maps, only its own cards, and its address", tn["maps"] == 5 and tn["shown"] == ["panel-networks"] and tn["sel"] == "Networks" and tn["hash"] == "#/t/networks", json.dumps(tn))
    p.js("document.getElementById('tab-networks').focus();")
    key(p, "ArrowLeft", vk=37)
    tj = p.js(TOP)
    check("the left arrow on a topic moves to the one before (Software)", tj["sel"] == "Software" and tj["shown"] == ["panel-software"] and tj["hash"] == "#/t/software", json.dumps(tj))
    every = p.js("return [...document.querySelectorAll('.topic-panel')].map(x => x.querySelectorAll('.jcard').length)")
    check("every topic has between two and eight cards, so its cards fit two rows", all(2 <= n <= 8 for n in every) and len(every) == 6, json.dumps(every))
    p.js("document.getElementById('tab-networks').click();")
    p.js("[...document.querySelectorAll('#panel-networks .jcard')].find(a => a.textContent.includes('A home network')).click();")
    wait(p, "return !!document.getElementById('count') && !!document.querySelector('.board canvas')")
    wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    time.sleep(0.8)
    SC = "return {count: document.getElementById('count').textContent, title: document.getElementById('stitle').textContent, pressed: [...document.querySelectorAll('[data-layer][aria-pressed=true]')].map(b => b.textContent), next: document.getElementById('next').textContent, back: document.getElementById('back').disabled, hash: location.hash, labels: [...document.querySelectorAll('.board .lbl')].map(l => l.textContent)}"
    s1 = p.js(SC)
    check("a scene opens with only Devices on: layer 1 of 5, the first layer's card, Add cables offered, Hide disabled",
          s1["count"].startswith("Layer 1 of 5") and s1["pressed"] == ["Devices"] and s1["next"] == "Add cables" and s1["back"] and s1["hash"] == "#/n/home", json.dumps(s1)[:240])
    p.js("document.getElementById('next').click();")
    p.js("document.querySelector('[data-layer=addresses]').click();")
    s2 = p.js(SC)
    check("Add cables turns cables on; a layer button turns Addresses on, puts the example addresses on the labels, and the card explains it",
          s2["pressed"] == ["Devices", "Cables", "Addresses"] and s2["title"] == "Every device has an address" and any("192.168.1.1" in x for x in s2["labels"]) and s2["hash"] == "#/n/home?l=cables,addresses" and s2["next"] == "Add radio", json.dumps(s2)[:300])
    p.js("document.getElementById('back').click();")
    s3 = p.js(SC)
    check("Hide the last layer takes Addresses off again, and the addresses leave the labels",
          s3["pressed"] == ["Devices", "Cables"] and not any("192.168" in x for x in s3["labels"]) and s3["hash"] == "#/n/home?l=cables", json.dumps(s3)[:300])
    for k in range(3): key(p, "ArrowRight", vk=39)
    s4 = p.js(SC)
    check("the right arrow adds layers in order until all five are on, and then offers Start again", s4["pressed"] == ["Devices", "Cables", "Radio", "Addresses", "Packets"] and s4["next"] == "Start again", json.dumps(s4)[:300])
    p.goto(URL + "#/n/pan?l=radio,packets", wait=2.0)
    wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    time.sleep(0.6)
    s5 = p.js(SC)
    check("a scene opens from its address with the layers asked for turned on (and Devices always)", s5["pressed"] == ["Devices", "Radio", "Packets"] and s5["count"].startswith("Layer 4 of 4"), json.dumps(s5)[:240])

    # SPEC decision 20: the boards draw the real things. The computer lab is a room at real size with its furniture
    # (free-licence models, every file loaded), eight PC stations, the server and the switch cabinet, and nine cables.
    p.goto(URL + "#/n/school-lab?l=cables", wait=2.0)
    ok_lab = wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    lab = p.js("const b = document.getElementById('board').dataset; return {missing: b.boardMissing, things: b.boardThings, cables: b.boardCables, labels: document.querySelectorAll('.board .lbl').length, glb: performance.getEntriesByType('resource').filter(e => e.name.endsWith('.glb')).length}")
    check("the computer lab is drawn as a real room: its furniture models all load, ten things (eight PCs, the server, the switch), nine cables",
          ok_lab and lab["missing"] == "" and lab["things"] == "10" and lab["cables"] == "9" and lab["labels"] == 10 and lab["glb"] >= 4, json.dumps(lab))
    for frag in ("#/n/undersea?l=cables", "#/j/repair-a-cable/3", "#/j/press-a-key/2"):
        p.goto(URL + frag, wait=1.5)
        ok = wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
        bd = p.js("const b = document.getElementById('board').dataset; return [b.boardMissing, b.boardThings, document.querySelectorAll('.board .lbl').length]")
        check(f"the board {frag} is drawn with every thing and no missing model", ok and bd[0] == "" and bd[1] == str(bd[2]) and bd[2] > 0, json.dumps(bd))

    # The view controls on the journey and scene boards (Archboard's: 3D or Flat, Rotate view, the R key, a grid floor).
    p.goto(URL + "#/n/home?l=cables,radio", wait=2.0)
    wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    time.sleep(0.8)
    VW = "return {view: document.getElementById('board').dataset.boardView, turns: document.getElementById('board').dataset.boardTurns, flat: document.querySelector('[data-view=flat]').getAttribute('aria-pressed'), buttons: document.querySelectorAll('.board-tools button:is([data-view],[data-rotate])').length, sum: [...document.querySelectorAll('.board .lbl')].filter(l => l.style.display !== 'none').reduce((a, l) => a + Math.round(l.getBoundingClientRect().left + 3 * l.getBoundingClientRect().top), 0)}"
    v0 = p.js(VW)
    p.js("document.querySelector('[data-view=flat]').click();")
    time.sleep(0.4)
    v1 = p.js(VW)
    p.js("document.querySelector('[data-view=\"3d\"]').click(); document.querySelector('[data-rotate]').click();")
    time.sleep(0.4)
    v2 = p.js(VW)
    key(p, "r", vk=82)
    time.sleep(0.4)
    v3 = p.js(VW)
    check("a board has a 3D / Flat switch and a Rotate view button: Flat looks straight down, Rotate turns a quarter, the R key turns again, and the labels follow",
          v0["buttons"] == 3 and v0["view"] == "3d" and v0["turns"] == "0" and v1["view"] == "flat" and v1["flat"] == "true" and v1["sum"] != v0["sum"]
          and v2["view"] == "3d" and v2["turns"] == "1" and v2["sum"] != v0["sum"] and v3["turns"] == "2" and v3["sum"] != v2["sum"], json.dumps([v0, v1, v2, v3]))
    p.goto(URL + "#/j/tap-to-pay/3", wait=2.0)
    wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    time.sleep(0.6)
    p.js("document.querySelector('[data-rotate]').click();")
    check("a journey board has the same view controls", p.js("return document.getElementById('board').dataset.boardTurns") == "1" and p.js("return document.querySelectorAll('.board-tools button:is([data-view],[data-rotate])').length") == 3)

    p.goto(URL + "#/d/legion/legioncooling", wait=3.0)
    lg = p.js("return {canvas: !!document.querySelector('.stage canvas'), list: document.querySelectorAll('.plist [data-part]').length, card: document.querySelector('.part-card h2')?.textContent, src: [...document.querySelectorAll('.part-card .meta a')].map(a => a.getAttribute('aria-label') || a.textContent), brand: /LEGION|PC ANATOMY/.test(document.body.innerText)}")
    check("the Legion (PC Anatomy's model) opens in 3D with ten parts; its cards name their sources and credit the model", lg["canvas"] and lg["list"] == 10 and lg["card"] == "Cooling system"
          and any("maintenance manual" in x for x in lg["src"]) and "PC Anatomy" in lg["src"] and not lg["brand"], json.dumps(lg)[:240])

    # Depth 2: a part that is an assembly opens into its own level, and Back leads up again.
    p.goto(URL + "#/d/legion/legionboard", wait=3.0)
    p.js("document.getElementById('openLink').click();")
    wait(p, "return location.hash.includes('in=legionboard') && document.querySelectorAll('.plist [data-part]').length === 13", 8)
    time.sleep(1.0)
    o1 = p.js("return {hash: location.hash, title: document.querySelector('.title')?.textContent, list: document.querySelectorAll('.plist [data-part]').length, back: document.getElementById('upLink')?.textContent, canvas: !!document.querySelector('.stage canvas'), photo: document.querySelector('[data-mode=photo]').disabled}")
    check("Open the main board shows the board on its own: 13 parts, its own 3D, a way back to the laptop, no photo view",
          o1["hash"].startswith("#/d/legion/legioncpu?in=legionboard") and o1["title"].startswith("Main board") and o1["list"] == 13 and o1["back"] == "Back to the gaming laptop" and o1["canvas"] and o1["photo"], json.dumps(o1))
    p.js("document.querySelector('.plist [data-part=\"legionstorage\"]').click();")
    time.sleep(0.3)
    p.js("document.getElementById('openLink').click();")
    wait(p, "return location.hash.includes('in=legionstorage')", 8)
    time.sleep(1.0)
    o2 = p.js("return {title: document.querySelector('.title')?.textContent, list: document.querySelectorAll('.plist [data-part]').length, back: document.getElementById('upLink')?.textContent, card: document.querySelector('.part-card h2')?.textContent}")
    check("on the board, the SSD opens too (a level inside a level), with the way back to the main board", o2["title"].startswith("SSD") and "Gaming laptop › Main board" in o2["title"] and o2["list"] == 6 and o2["back"] == "Back to the main board" and o2["card"] == "SSD controller", json.dumps(o2))
    p.js("document.getElementById('upLink').click();")
    wait(p, "return location.hash.includes('in=legionboard') && !location.hash.includes('legionstorage?')", 8)
    time.sleep(0.6)
    o3 = p.js("return [location.hash, document.querySelector('.plist [aria-pressed=true]')?.dataset.part]")
    check("Back to the main board returns to the board with the SSD selected", o3[0].startswith("#/d/legion/legionstorage?in=legionboard") and o3[1] == "legionstorage", json.dumps(o3))

    p.goto(URL + "#/d/iphone/phone-board", wait=3.0)
    p.js("document.getElementById('openLink').click();")
    wait(p, "return location.hash.includes('in=phone-board')", 8)
    time.sleep(1.0)
    p.js("document.querySelector('.plist [data-part=\"iphone-inside\"]').click();")
    time.sleep(0.3)
    p.js("document.getElementById('openLink').click();")
    wait(p, "return location.hash.includes('in=iphone-inside')", 8)
    time.sleep(1.0)
    p.js("document.querySelector('.plist [data-part=\"iphonechip-motion\"]').click();")
    time.sleep(0.3)
    gy = p.js("return {title: document.querySelector('.title')?.textContent, card: document.querySelector('.part-card')?.textContent || '', back: document.getElementById('upLink')?.textContent, nfc: !!document.querySelector('.plist [data-part=\"iphonechip-nfc\"]')}")
    check("iPhone: main board, then the chips inside the sandwich: the gyroscope (motion sensor) and the NFC chip are there, named as iFixit identifies them",
          gy["title"].startswith("Chips inside") and "gyroscope" in gy["card"] and "Bosch" in gy["card"] and gy["nfc"] and gy["back"] == "Back to the main board", json.dumps({k: (v[:80] if isinstance(v, str) else v) for k, v in gy.items()}))

    p.goto(URL + "#/credits", wait=1.5)
    cr = p.js("return {photos: document.querySelectorAll('.photo-list li').length, nc: document.body.innerText.includes('not for commercial use'), rows: document.querySelectorAll('tbody tr').length, links: [...document.querySelectorAll('.photo-list a')].filter(a => a.href.includes('creativecommons.org') || a.href.includes('artlibre')).length, pca: [...document.querySelectorAll('a')].some(a => a.href.includes('github.com/Yoosseph/pc-anatomy')) && document.body.innerText.includes('MIT'), lic: await fetch('licences/pc-anatomy-LICENSE.txt').then(r => r.ok ? r.text() : '').then(t => t.includes('MIT License') && t.includes('Yoseph'))};")
    check("the credits list all nine photos with their licences, the non-commercial reason, every published size, and credit PC Anatomy (MIT)", cr["photos"] == 9 and cr["links"] == 9 and cr["nc"] and cr["rows"] >= 9 and cr["pca"] and cr["lic"], json.dumps(cr))

    p.goto(URL, wait=1.5)
    p.js("document.getElementById('theme').click();")
    check("the theme button moves from light to dark and remembers it", p.js("return document.documentElement.dataset.theme === 'dark' && localStorage.getItem('ga-theme') === 'dark'"))
    check("no script errors anywhere", not p.js("return window.__errs"), json.dumps(p.js("return window.__errs")))
finally:
    p.close()

# ---------------------------------------------------------------- 1b. Learn pages (SPEC decision 21), old addresses, the topics menu
p = page()
try:
    p.goto(URL + "#/t/software", wait=2.0)
    p.js("[...document.querySelectorAll('#panel-software .jcard')].find(a => a.textContent.includes('How software runs a computer')).click();")
    wait(p, "return !!document.querySelector('.lr-card #title')")
    L1 = "return {hash: location.hash, title: document.getElementById('title').textContent, count: document.getElementById('count').textContent, alt: document.getElementById('pic-title').textContent, readout: document.getElementById('readout').textContent, ribbon: document.querySelector('.lr-ribbon [aria-current]')?.textContent}"
    a = p.js(L1)
    check("How software runs a computer opens from the Software topic at step 1.1: no operating system, firmware on screen", a["hash"] == "#/learn/software/1.1" and a["title"] == "A laptop with no operating system" and "no bootable device" in a["alt"] and a["ribbon"].startswith("1"), json.dumps(a)[:200])
    key(p, "ArrowRight", vk=39); key(p, "ArrowRight", vk=39)
    time.sleep(0.3)
    b = p.js(L1)
    check("the right arrow moves through the steps and the address follows", b["hash"] == "#/learn/software/1.3" and b["title"] == "System software and application software", json.dumps(b)[:200])
    p.js("document.getElementById('c-os').click();")
    c = p.js("return {readout: document.getElementById('readout').textContent, alt: document.getElementById('pic-title').textContent, pressed: document.getElementById('c-os').getAttribute('aria-pressed'), focus: document.activeElement.id}")
    check("Remove the OS shows the firmware message again and says why the apps cannot start", c["readout"].startswith("No OS: the firmware finds nothing to start") and "operating system is removed" in c["alt"] and c["pressed"] == "true" and c["focus"] == "c-os", json.dumps(c)[:240])
    p.js("document.querySelector('.lr-ribbon [data-go=\"2.1\"]').click();")
    p.js("document.getElementById('c-turn').click();")
    s21 = p.js("return {hash: location.hash, readout: document.getElementById('readout').textContent}")
    check("2.1: Switch CPU turn moves the core to the next open app", s21["hash"] == "#/learn/software/2.1" and "Slides app" in s21["readout"], json.dumps(s21)[:200])
    p.js("document.querySelector('.lr-dots [data-go=\"2.2\"]').click();")
    p.js("document.getElementById('c-tab').click();")
    d = p.js("return {readout: document.getElementById('readout').textContent, chips: [...document.querySelectorAll('.s-chip')].length, pct: document.getElementById('ram-pct').textContent}")
    check("2.2: one more tab fills RAM; the OS moves part of the spreadsheet to the page file and says so; RAM in use reads 100 % full", d["chips"] == 1 and "page file" in d["readout"] and "the spreadsheet" in d["readout"] and d["pct"].startswith("100%") and "full" in d["pct"], json.dumps(d))
    p.js("document.getElementById('c-sheet').click();")
    e = p.js("return document.getElementById('readout').textContent")
    check("Use spreadsheet reads it back from the SSD and moves part of the slides out", e.startswith("The OS read the spreadsheet back") and "the slides" in e, e)

    # Remaining Scene 2 OS jobs (2.3-2.7), Scene 3 (GUI vs CLI), and Scene 4 (Utility software)
    p.js("document.querySelector('.lr-dots [data-go=\"2.3\"]').click(); document.getElementById('c-save').click();")
    s23 = p.js("return {ok: document.getElementById('readout').dataset.ok, text: document.getElementById('readout').textContent}")
    p.js("document.querySelector('.lr-dots [data-go=\"2.4\"]').click();")
    s24_none = p.js("return document.getElementById('readout').textContent")
    p.js("document.querySelector('[data-driver=\"ok\"]').click();")
    s24_ok = p.js("return document.getElementById('readout').textContent")
    p.js("document.querySelector('[data-driver=\"wrong\"]').click();")
    s24_bad = p.js("return document.getElementById('readout').textContent")
    check("2.3 & 2.4: Save writes Biology_Slides.pptx owned by Dara; printer driver states show unavailable, clean print, and garbled symbols",
          s23["ok"] == "1" and "Users/Dara/School/" in s23["text"] and "Driver unavailable" in s24_none and "handout prints cleanly" in s24_ok and "strange symbols" in s24_bad, json.dumps([s23, s24_none[:60], s24_ok[:60], s24_bad[:60]]))

    p.js("document.querySelector('.lr-dots [data-go=\"2.5\"]').click(); document.querySelector('[data-sec=\"perm\"]').click();")
    s25 = p.js("return document.getElementById('readout').textContent")
    p.js("document.querySelector('.lr-dots [data-go=\"2.7\"]').click(); document.getElementById('c-err').click();")
    s27_f = p.js("return {warn: document.getElementById('readout').dataset.warn, text: document.getElementById('readout').textContent}")
    p.js("document.getElementById('c-err').click();")
    s27_c = p.js("return document.getElementById('readout').dataset.ok")
    check("2.5 & 2.7: phone permission prompt explained; freezing spreadsheet isolates the crash while music and slides stay running",
          "Don’t allow" in s25 and s27_f["warn"] == "1" and "Music keeps playing" in s27_f["text"] and s27_c == "1", json.dumps([s25[:80], s27_f, s27_c]))

    p.js("document.querySelector('.lr-ribbon [data-go=\"3.1\"]').click(); document.querySelector('[data-ui-task=\"30\"]').click(); document.querySelector('[data-shell=\"ps\"]').click();")
    s31 = p.js("return {hash: location.hash, readout: document.getElementById('readout').textContent, svg: document.getElementById('pic').textContent}")
    check("3.1: 1 folder vs 30 folders toggles GUI/CLI comparison and displays tested PowerShell command",
          s31["hash"] == "#/learn/software/3.1" and "Student_01 to Student_30" in s31["readout"] and "ForEach-Object" in s31["svg"], json.dumps([s31["hash"], s31["readout"][:100]]))

    p.js("document.querySelector('.lr-ribbon [data-go=\"4.1\"]').click(); document.querySelector('[data-util=\"clean\"]').click();")
    s41_bad = p.js("return {warn: document.getElementById('readout').dataset.warn, text: document.getElementById('readout').textContent}")
    p.js("document.querySelector('[data-util=\"protect\"]').click();")
    s41_ok = p.js("return {ok: document.getElementById('readout').dataset.ok, text: document.getElementById('readout').textContent}")
    p.js("document.querySelector('.lr-dots [data-go=\"4.4\"]').click(); document.querySelector('[data-util=\"watch\"]').click();")
    s44_ok = p.js("return {ok: document.getElementById('readout').dataset.ok, text: document.getElementById('readout').textContent}")
    check("4.1-4.4: utility challenge explains wrong picks, quarantines .pdf.exe with Antivirus, and fixes runaway CPU with System monitor",
          s41_bad["warn"] == "1" and "do not fix" in s41_bad["text"] and s41_ok["ok"] == "1" and "quarantined" in s41_ok["text"] and s44_ok["ok"] == "1" and "Microsoft" in s44_ok["text"], json.dumps([s41_bad, s41_ok, s44_ok])[:260])

    p.goto(URL + "#/learn/install/1", wait=2.0)
    wait(p, "return !!document.querySelector('.lr-card #title')")
    titles = []
    for _ in range(11):
        titles.append(p.js("return document.getElementById('title').textContent"))
        p.js("document.getElementById('next').click();")
    titles.append(p.js("return document.getElementById('title').textContent"))
    end = p.js("return {hash: location.hash, next: document.getElementById('next').disabled, back: document.getElementById('back').disabled}")
    check("Install an operating system: Next walks all twelve steps, from the download to the desktop, then stops", len(set(titles)) == 12 and titles[0] == "Download the disk image" and titles[-1] == "Done: the Windows desktop" and end["hash"] == "#/learn/install/12" and end["next"], json.dumps(titles[:3] + titles[-2:]))
    p.js("document.querySelector('.lr-ribbon [data-go=\"1\"]').click();")
    p.js("document.querySelector('.lr-dots [data-go=\"4\"]').click();")
    p.js("document.getElementById('c-ok').click();")
    w4 = p.js("return {readout: document.getElementById('readout').textContent, warn: document.getElementById('readout').dataset.warn, alt: [...document.querySelectorAll('#pic text')].some(t => t.textContent.includes('WILL BE DESTROYED'))}")
    check("install step 4: Press OK shows Rufus's warning that everything on the stick will be erased", w4["alt"] and w4["warn"] == "1" and "will be erased" in w4["readout"], json.dumps(w4))

    p.goto(URL + "#/lab/sw-os", wait=2.0)
    check("the old 3D software board's address opens How software runs a computer", p.js("return document.querySelector('.lr-card #title')?.textContent") == "A laptop with no operating system")

    # Part 2 of software 2D scenes (SPEC decision 21): Scenes 5-7 at #/learn/software-types/<step>
    p.goto(URL + "#/lab/sw-apps", wait=2.0)
    wait(p, "return !!document.querySelector('.lr-card #title')")
    st51 = p.js(L1)
    p.js("document.querySelector('[data-os=\"mobile\"]').click();")
    st51_m = p.js("return document.getElementById('readout').textContent")
    check("the old #/lab/sw-apps address opens 2D Scenes 5-7 at step 5.1 (Desktop OS and mobile OS)",
          st51["title"] == "Desktop OS and mobile OS" and "HarmonyOS" in st51_m and "KaiOS" in st51_m, json.dumps([st51, st51_m[:100]]))
    key(p, "ArrowRight", vk=39)
    time.sleep(0.3)
    p.js("document.getElementById('c-wifi').click();")
    st52 = p.js("return {hash: location.hash, pressed: document.getElementById('c-wifi').getAttribute('aria-pressed'), readout: document.getElementById('readout').textContent, alt: document.getElementById('pic-title').textContent}")
    check("5.2: Turn off Wi-Fi keeps desktop & mobile notes running while blocking web & mobile web apps",
          st52["hash"] == "#/learn/software-types/5.2" and st52["pressed"] == "true" and "cannot reach their server" in st52["readout"] and "still work from local storage" in st52["alt"], json.dumps(st52)[:240])
    key(p, "ArrowRight", vk=39)
    time.sleep(0.3)
    p.js("document.getElementById('c-trial').click();")
    st61_t = p.js("return {btns: document.querySelectorAll('.lr-controls [data-lic]').length, readout: document.getElementById('readout').textContent, warn: document.getElementById('readout').dataset.warn}")
    p.js("document.getElementById('c-trial').click(); document.querySelector('.lr-controls [data-lic=\"open-source\"]').click(); document.getElementById('c-code').click();")
    st61_c = p.js("return {readout: document.getElementById('readout').textContent, svgText: document.getElementById('pic').textContent.includes('GNU GPL v3+')}")
    check("6.1: all 5 licences show; Jump past the trial locks Shareware; Show source code reveals GPL code for Open source",
          st61_t["btns"] == 5 and st61_t["warn"] == "1" and "Shareware" in st61_t["readout"] and st61_c["svgText"] and "Shotcut: GPL" in st61_c["readout"], json.dumps([st61_t, st61_c])[:240])
    key(p, "ArrowRight", vk=39)
    time.sleep(0.3)
    p.js("document.querySelector('[data-pick=\"spreadsheet\"]').click();")
    st71_bad = p.js("return {warn: document.getElementById('readout').dataset.warn, text: document.getElementById('readout').textContent}")
    p.js("document.querySelector('[data-pick=\"word\"]').click();")
    st71_ok = p.js("return {ok: document.getElementById('readout').dataset.ok, text: document.getElementById('readout').textContent, util: document.getElementById('c-round-util').textContent}")
    key(p, "ArrowRight", vk=39)
    time.sleep(0.3)
    p.js("document.getElementById('c-round-util').click();")
    st72 = p.js("return {hash: location.hash, matched: document.querySelectorAll('[data-pick][data-matched=\"1\"]').length}")
    check("7.1 & 7.2: checklist explains wrong picks, ticks right picks with bespoke screens, and covers all 10 application kinds",
          st71_bad["warn"] == "1" and "Not Spreadsheet" in st71_bad["text"] and st71_ok["ok"] == "1" and st71_ok["util"] == "Next task" and st72["hash"] == "#/learn/software-types/7.2" and st72["matched"] == 5, json.dumps([st71_bad, st71_ok, st72])[:260])
    olds = {}
    for old, topic in (("#/networks", "networks"), ("#/cloud-tab", "cloud"), ("#/undersea", "undersea"), ("#/journeys", "input-output"), ("#/t/storage", "storage")):
        p.goto(URL + old, wait=1.5)
        olds[old] = p.js("return [...document.querySelectorAll('.topic-panel')].filter(x => !x.hidden).map(x => x.id).join()") == f"panel-{topic}"
    check("the home page's old addresses and #/t/<topic> open the right topic", all(olds.values()), json.dumps(olds))

    p.goto(URL + "#/d/laptop", wait=2.0)
    p.js("document.getElementById('topicsBtn').click();")
    m1 = p.js("return {open: !document.getElementById('topicsList').hidden, exp: document.getElementById('topicsBtn').getAttribute('aria-expanded'), items: document.querySelectorAll('#topicsList a').length, focus: document.activeElement.closest('#topicsList') !== null}")
    key(p, "Escape", vk=27)
    m2 = p.js("return {open: !document.getElementById('topicsList').hidden, focus: document.activeElement.id}")
    check("the Topics menu in the top bar opens with the six topics and the devices, and Escape closes it back to its button", m1["open"] and m1["exp"] == "true" and m1["items"] == 7 and m1["focus"] and not m2["open"] and m2["focus"] == "topicsBtn", json.dumps([m1, m2]))
    p.js("document.getElementById('topicsBtn').click();")
    p.js("[...document.querySelectorAll('#topicsList a')].find(a => a.textContent.includes('Software')).click();")
    time.sleep(1.5)
    check("a topic in the menu opens the home page at that topic", p.js("return location.hash") == "#/t/software" and p.js("return !document.getElementById('panel-software').hidden"), p.js("return location.hash"))
    backs = {}
    for frag, title, back in (
        ("#/lab/storage-drives", "RAM, hard disks and SSDs", "Back to Memory and storage"),
        ("#/cloud/deployment", "Your own, rented, or both", "Back to Cloud"),
        ("#/j/tap-to-pay/1", "Tap to pay (NFC)", "Back to Networks"),
        ("#/n/undersea", "Under the sea", "Back to Under the sea"),
        ("#/learn/software/1.1", "How software runs a computer", "Back to Software"),
        ("#/learn/install/1", "Install an operating system", "Back to Software"),
        ("#/learn/software-types/5.1", "Apps, platforms and licences", "Back to Software"),
        ("#/d/iphone", "iPhone", "Back to Devices"),
        ("#/compare", "Two phones, same parts", "Back to Devices"),
        ("#/x/pc-ram?from=d:pc:pc-ram", "RAM up close", "Back to the desktop PC"),
        ("#/d/laptop/lap-cpu?from=j:open-a-website:1", "Laptop", "Back to Open a website"),
        ("#/credits", "Photos, sizes and licences", "Back to Home"),
    ):
        p.goto(URL + frag, wait=1.8)
        got = p.js("return [document.querySelector('.title')?.firstChild?.textContent, [...document.querySelectorAll('#barActions a')].map(a => a.textContent).find(t => t.startsWith('Back to')) || '']")
        backs[frag] = got == [title, back] or got
    check("every page is titled cleanly and shows an explicit verb-led Back link to its exact parent", all(v is True for v in backs.values()), json.dumps(backs))
    check("no script errors on the learn pages and the menu", not p.js("return window.__errs"), json.dumps(p.js("return window.__errs")))
finally:
    p.close()

# ---------------------------------------------------------------- 1c. Realistic 3D lab rooms (SPEC decision 23)
p = page()
try:
    for frag in ("#/lab/io-station", "#/lab/io-display", "#/lab/storage-drives", "#/lab/storage-enterprise", "#/cloud/services", "#/cloud/deployment"):
        p.goto(URL + frag, wait=1.6)
        ok = wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 18)
        info = p.js("const b = document.getElementById('board')?.dataset || {}; return {ready: b.boardReady, missing: b.boardMissing, models: b.boardModels || '', canvas: !!document.querySelector('#board canvas'), presets: document.querySelectorAll('.focus-presets button').length}")
        has_furniture = "office-desk" in info["models"] and "school-chair" in info["models"]
        check(f"3D lab {frag} loads at 1:1 cm scale with office-desk + school-chair and no missing models",
              ok and info["missing"] == "" and has_furniture and info["canvas"], json.dumps(info))

    p.goto(URL + "#/n/pan?l=radio,packets", wait=1.2)
    wait(p, "return document.querySelector('#board')?.dataset.boardReady === 'true'", 15)
    p.js("document.querySelector('.board-label-toggle').focus()")
    key(p, " ", code="Space", vk=32)
    check("object labels can be hidden with the keyboard while the map still shows its room name",
          p.js("""
            return document.querySelector('.board-label-toggle').getAttribute('aria-pressed') === 'false'
              && [...document.querySelectorAll('#board .lbl')].every(el => getComputedStyle(el).display === 'none')
              && document.querySelector('#board .place-tag').getBoundingClientRect().height > 0
          """))

    p.goto(URL + "#/lab/storage-drives", wait=1.2)
    wait(p, "return document.querySelector('#board')?.dataset.boardReady === 'true'", 15)
    check("label visibility carries over from network maps to labs, including leader lines",
          p.js("return document.querySelector('.board-label-toggle').getAttribute('aria-pressed') === 'false' && getComputedStyle(document.querySelector('.lab-pins')).display === 'none'"))
    p.js("document.querySelector('.board-label-toggle').click()")
    check("showing object labels restores the lab callouts",
          wait(p, "return document.querySelector('.board-label-toggle').getAttribute('aria-pressed') === 'true' && [...document.querySelectorAll('#board .lbl')].some(el => el.getBoundingClientRect().height > 0)"))

    # Interactive smoke checks on revised 3D labs
    p.goto(URL + "#/lab/storage-drives", wait=1.8)
    wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    p.js("document.getElementById('btn-power').click();")
    st_off = p.js("return [document.getElementById('btn-power').textContent, document.getElementById('st-alert').textContent]")
    check("storage-drives: Switch power off updates button and shows volatile RAM power-loss alert",
          "Switch power on" in st_off[0] and "POWER OFF" in st_off[1], json.dumps(st_off))

    def inspect_object(value):
        p.js(f"const s = document.querySelector('.inspect-select'); s.value = {json.dumps(value)}; s.dispatchEvent(new Event('change'));")
        return wait(p, "return !!document.querySelector('.inspect-ruler:not([hidden])')?.textContent")

    check("storage workbench: an M.2 close-up shows its physical dimensions and a scale bar",
          inspect_object("m2") and "80 x 22 mm" in p.js("return document.querySelector('.inspect-readout').innerText"))
    p.js("document.querySelector('.inspect-select + button').click()")
    check("storage workbench: returning to the overview preserves the power cut",
          p.js("return document.querySelector('.inspect-select').value === '' && document.querySelector('#btn-power').getAttribute('aria-pressed') === 'true'"))

    p.goto(URL + "#/n/pan", wait=1.2)
    wait(p, "return !!document.querySelector('#board')?.board", 15)
    phone_point = p.js("""
      const b = document.querySelector('#board').board;
      const phone = b.nodeMeshes.get('phone');
      const at = phone.position.clone();
      at.y += 0.6;
      at.project(b.camera);
      const r = b.renderer.domElement.getBoundingClientRect();
      return [r.x + (at.x + 1) * r.width / 2, r.y + (1 - at.y) * r.height / 2];
    """)
    click_at(p, *phone_point)
    check("personal network: clicking the physical phone opens its close-up",
          wait(p, "return document.querySelector('.inspect-select')?.value === 'phone'"))

    p.goto(URL + "#/j/repair-a-cable/3", wait=1.2)
    wait(p, "return document.querySelector('#board')?.dataset.boardReady === 'true'", 15)
    check("cable repair: the cable sample gives its physical diameter",
          inspect_object("fault") and "34 mm outer diameter" in p.js("return document.querySelector('.inspect-readout').innerText"))
    p.js("document.querySelector('.inspect-select + button').click()")
    check("cable repair: returning to the map preserves the active lesson step",
          p.js("return location.hash === '#/j/repair-a-cable/3' && document.querySelector('.inspect-select').value === ''"))

    p.goto(URL + "#/cloud/deployment", wait=1.8)
    wait(p, "return document.getElementById('board')?.dataset.boardReady === 'true'", 15)
    p.js("document.getElementById('btn-cut-net').click();")
    cd_cut = p.js("return [document.getElementById('btn-cut-net').textContent, document.getElementById('d-alert').dataset.warn]")
    check("cloud/deployment: Unplug fibre toggles fibre ONT fault state cleanly",
          "Reconnect fibre" in cd_cut[0] and cd_cut[1] == "1", json.dumps(cd_cut))

    check("no script errors across all six 3D labs", not p.js("return window.__errs"), json.dumps(p.js("return window.__errs")))
finally:
    p.close()

# ---------------------------------------------------------------- 2. A browser without 3D
p = page(gl=False)
try:
    p.goto(URL, wait=2.0)
    hrefs = p.js("return [...document.querySelectorAll('.device')].map(a => a.getAttribute('href'))")
    check("without WebGL the shelf opens devices in the photo view, with no pictures it cannot draw", all(h.endswith("?photo") for h in hrefs) and p.js("return document.querySelectorAll('.device img').length") == 0, json.dumps(hrefs))
    p.goto(URL + "#/d/laptop", wait=1.5)
    n = p.js("return {pins: document.querySelectorAll('.stage .pin').length, gl: document.querySelector('[data-mode=\"3d\"]').disabled, hint: document.getElementById('hint').textContent}")
    check("without WebGL the laptop opens as its photo with pins; 3D is greyed out and the page says why", n["pins"] == 8 and n["gl"] and "cannot draw 3D" in n["hint"], json.dumps(n))
    p.goto(URL + "#/j/pay-with-qr/2", wait=1.5)
    p.js("document.getElementById('next').click();")
    check("without WebGL a journey says so and still steps through in words", p.js("return !!document.querySelector('.board .nogl') && document.getElementById('count').textContent.startsWith('Step 3 of 7')"))
    p.goto(URL + "#/n/home", wait=1.5)
    p.js("document.getElementById('next').click();")
    check("without WebGL a scene says so and still adds its layers in words", p.js("return !!document.querySelector('.board .nogl') && document.getElementById('count').textContent.startsWith('Layer 2 of 5') && document.getElementById('stitle').textContent === 'Cables where it matters'"))
    p.goto(URL + "#/d/legion/legioncpu?in=legionboard", wait=1.5)
    nl = p.js("return {list: document.querySelectorAll('.plist [data-part]').length, nogl: !!document.querySelector('.nogl'), back: document.getElementById('upLink')?.textContent, card: document.querySelector('.part-card h2')?.textContent}")
    p.js("document.querySelector('.plist [data-part=\"legionstorage\"]').click();")
    opens = p.js("return document.getElementById('openLink')?.getAttribute('href') || ''")
    check("without WebGL an opened level still lists its parts, shows cards, opens deeper and leads back", nl["list"] == 13 and nl["nogl"] and nl["back"] == "Back to the gaming laptop" and nl["card"] == "CPU" and "in=legionstorage" in opens, json.dumps(nl) + " " + opens)
    p.goto(URL + "#/d/router", wait=1.5)
    check("without WebGL a device with no photo still lists its parts and shows their cards", p.js("return !!document.querySelector('.nogl') && document.querySelectorAll('.plist [data-part]').length === 6 && !!document.querySelector('.part-card h2')"))
    check("no script errors without WebGL", not p.js("return window.__errs"), json.dumps(p.js("return window.__errs")))
finally:
    p.close()

# ---------------------------------------------------------------- 3. One screen, no scrolling (laptop at 150% and up)
FIT = """const o = {page: document.documentElement.scrollHeight > innerHeight + 1};
  for (const s of ['.plist', '.side', '.cmp-main', '.lr-card']) { const e = document.querySelector(s); if (e && e.scrollHeight > e.clientHeight + 1) o[s] = e.scrollHeight - e.clientHeight; }
  return Object.keys(o).length === 1 && !o.page ? null : o;"""
for w, h in ((1280, 720), (1366, 768), (1920, 1080)):
    p = page(w, h)
    try:
        bad = []
        for frag in ("", "#/t/networks", "#/t/input-output", "#/learn/software/1.3", "#/learn/software/2.1", "#/learn/software/2.2", "#/learn/software/2.4", "#/learn/software/2.5", "#/learn/software/2.7", "#/learn/software/3.1", "#/learn/software/4.1", "#/learn/software/4.4", "#/learn/software-types/5.1", "#/learn/software-types/5.2", "#/learn/software-types/6.1", "#/learn/software-types/7.1", "#/learn/software-types/7.2", "#/learn/install/1", "#/learn/install/4", "#/learn/install/8", "#/learn/install/12", "#/j/open-a-website/5", "#/j/save-a-photo/7", "#/j/tap-to-pay/6", "#/j/borrow-a-book/4", "#/j/packet-trip/8", "#/n/home?l=cables,radio,addresses,packets", "#/n/campuses?l=cables,packets", "#/networks", "#/cloud/services", "#/cloud/deployment", "#/lab/io-station", "#/lab/io-display", "#/lab/storage-drives", "#/lab/storage-enterprise", "#/d/iphone/phone-board", "#/d/galaxy/phone-battery", "#/d/laptop/lap-fan", "#/d/pc/pc-ram", "#/d/router/rt-board", "#/d/legion/legionboard", "#/d/legion/legioncpu?in=legionboard", "#/d/legion/legiondisplay-panel?in=legiondisplay", "#/d/legion/legionstorage-nand?in=legionstorage", "#/d/iphone/iphonechip-motion?in=iphone-inside", "#/d/iphone/iphonechip-a15?in=iphone-outside", "#/d/iphone/iphonecam-cameras?in=phone-camera", "#/d/laptop/lap-ssd?photo", "#/compare/phone-battery", "#/x/pc-ram", "#/x/pc-cpu", "#/show/pc/pc-cpu"):
            p.goto(URL + frag, wait=1.6)
            r = p.js(FIT)
            if r:
                bad.append(f"{frag} {r}")
        check(f"{w}x{h}: every working page fits the screen; no page, list or card scrolls", not bad, "; ".join(bad)[:300])
    finally:
        p.close()

# ---------------------------------------------------------------- 3b. Taking apart: the /breakdown frame check
# Each device is scrubbed to six points of its take-apart. At each: every label inside the stage, no two touching,
# the column in the same top-to-bottom order as the parts its lines go to (so no two lines cross). The six frames are
# saved side by side as check-sheet-<device>.png to look at (the contact sheet; .claude/skills/take-apart).
SHEET = [0, 0.2, 0.4, 0.6, 0.8, 1]
LAYOUT = """const st = document.getElementById('stage').getBoundingClientRect();
  const ls = [...document.querySelectorAll('.lbl')].filter(l => l.style.display !== 'none').map(l => { const r = l.getBoundingClientRect();
    return {name: l.querySelector('.t').firstChild.textContent, n: l.querySelector('.n').textContent, x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height, ay: Number(l.dataset.ay)}; });
  const bad = [];
  for (const a of ls) if (a.x < 0 || a.y < 0 || a.x + a.w > st.width + 0.5 || a.y + a.h > st.height + 0.5) bad.push('outside: ' + a.name);
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) { const a = ls[i], b = ls[j];
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) bad.push('overlap: ' + a.name + ' / ' + b.name); }
  // Going down the column, the parts' anchors must go down too (a tie within half a pixel is two parts passing each other).
  const byTop = [...ls].sort((a, b) => a.y - b.y);
  for (let i = 1; i < byTop.length; i++) if (byTop[i].ay < byTop[i - 1].ay - 0.5) bad.push('lines cross: ' + byTop[i - 1].name + ' / ' + byTop[i].name);
  return {bad, labels: ls.map(l => l.n + ' ' + l.name), column: document.querySelector('.labels').classList.contains('col')};"""
try:
    import base64
    import io
    from PIL import Image
except ImportError:
    Image = None
WANT = {"iphone": {"2 Screen", "5 Battery", "7 Rear cameras", "6 Main board", "7 Face ID module"}, "galaxy": {"4 Screen", "5 Battery", "3 Rear cameras"},
        "laptop": {"2 Keyboard", "3 Battery", "4 RAM", "4 SSD", "5 Fan and heat pipe"},
        "pc": {"2 Graphics card", "3 CPU cooler", "4 RAM", "5 CPU", "6 Power supply"}, "router": {"1 Antennas", "5 Main board", "4 Network ports"},
        "printer": {"2 Flatbed scanner", "3 Ink cartridges", "4 Print carriage", "5 Paper rollers", "5 Main board"},
        "pr-head": {"1 Locking latches", "2 CMYK ink tanks", "3 Heater & driver", "4 Nozzle plate", "4 Encoder sensor"},
        "laser": {"2 Toner cartridge", "3 Laser scan unit", "4 Fuser unit", "5 Pickup rollers", "6 Formatter board"},
        "ls-toner": {"1 OPC drum", "2 Charge roller", "2 Developer roller", "3 Doctor & wiper", "4 Toner hopper"},
        "pc-board": {"2 CPU socket", "2 RAM slots", "1 Power circuits", "3 PCIe slots", "1 M.2 SSD slots"},
        "pc-gpu": {"1 Cooling fans", "3 Fin heatsink", "4 GPU chip", "4 Graphics memory", "6 Backplate"},
        "pc-cooler": {"1 Cooling fan", "3 Fin stack", "4 Heat pipes", "5 Coldplate", "6 Thermal paste"},
        "pc-psu": {"2 Intake fan", "3 AC inlet & filter", "5 Primary stage", "4 Transformer", "3 Modular sockets"},
        "pc-ram": {"1 Heat spreader", "3 Memory chips", "3 On-stick power", "3 ID & temp chip", "4 Gold contacts"},
        "pc-ssd": {"1 Mounting screw", "2 SSD controller", "2 DRAM cache", "2 Flash chips", "3 M.2 contacts"},
        "pc-sata": {"1 Top cover", "2 SSD controller", "2 Flash chips", "3 SATA connectors", "5 Bottom case"},
        "pc-fans": {"1 Fan blades", "2 Rotor magnet", "3 Copper coils", "3 Shaft bearing", "5 Frame & pads"},
        "legion": {"3 Keyboard deck", "3 Screen", "4 Battery", "6 Cooling system", "7 Main board"},
        "legionboard": {"6 CPU", "6 Graphics chip", "2 RAM sticks", "3 SSD", "4 Wi-Fi card"},
        "legioncooling": {"2 Fans", "4 Heat pipes", "3 Cooling fins", "5 Contact plates", "6 Thermal paste"},
        "legionbattery": {"4 Battery cells", "3 Battery frame", "2 Battery chip", "1 Battery cable"},
        "legiondisplay": {"2 LCD panel", "4 Backlight", "5 Webcam", "5 Screen board", "5 Screen cable"},
        "legionstorage": {"2 SSD controller", "2 SSD cache", "2 Flash chips", "3 M.2 contacts", "1 SSD screw"},
        "legionmemory": {"1 Memory chips", "2 ID chip", "2 Tiny capacitors", "4 Stick board", "3 Gold contacts"},
        "iphone-screen": {"1 Cover glass", "2 OLED panel", "4 Panel backing", "3 Screen cable"},
        "iphone-camera": {"5 Three cameras", "3 Stabiliser magnets", "2 LiDAR Scanner", "4 Camera bracket", "1 Camera cable"},
        "iphone-faceid": {"2 Front camera", "2 Dot projector", "2 Infrared camera", "3 Module bracket", "1 Face ID cable"},
        "iphone-battery": {"3 Battery cell", "2 Battery board", "1 Battery cable", "4 Pull-tab glue"},
        "iphone-board": {"2 Outside chips", "5 Inside chips", "3 Upper board", "4 Interposer", "5 SIM reader"},
        "iphone-outside": {"2 A15 Bionic", "1 RAM", "3 Face ID driver", "3 U1 chip", "3 Compass"},
        "iphone-inside": {"1 Flash storage", "1 Wi-Fi, Bluetooth", "1 5G modem", "2 NFC chip", "2 Motion sensor"}}
for fw_, fh_ in ((1366, 768), (1280, 720)):
  p = page(fw_, fh_)
  try:
    p.goto(URL, wait=1.5)   # a real page load, so the error hook is in place
    armed = p.js("return Array.isArray(window.__errs)")
    # (sheet name, device, the assembly opened, the part selected): every level that opens, on every device.
    LEVELS = [("legionboard", "legion", "legionboard", "legionboard-pcb"), ("legioncooling", "legion", "legioncooling", "legioncooling-housing"), ("legionbattery", "legion", "legionbattery", "legionbattery-carrier"),
              ("legiondisplay", "legion", "legiondisplay", "legiondisplay-mounts"), ("legionstorage", "legion", "legionstorage", "legionstorage-substrate"), ("legionmemory", "legion", "legionmemory", "legionmemory-board"),
              ("iphone-screen", "iphone", "phone-screen", "iphonedisp-backing"), ("iphone-camera", "iphone", "phone-camera", "iphonecam-bracket"), ("iphone-faceid", "iphone", "iphone-truedepth", "iphonetd-bracket"),
              ("iphone-battery", "iphone", "phone-battery", "iphonebat-adhesive"), ("iphone-board", "iphone", "phone-board", "iphoneboard-lower"), ("iphone-outside", "iphone", "iphone-outside", "iphoneboard-upper"),
              ("iphone-inside", "iphone", "iphone-inside", "iphoneinside-boards"),
              ("pc-board", "pc", "pc-board", "pcboard-pcb"), ("pc-gpu", "pc", "pc-gpu", "pcgpu-pcb"), ("pc-cooler", "pc", "pc-cooler", "pccooler-mount"),
              ("pc-psu", "pc", "pc-psu", "pcpsu-board"), ("pc-ram", "pc", "pc-ram", "pcram-board"), ("pc-ssd", "pc", "pc-ssd", "pcnvme-board"),
              ("pc-sata", "pc", "pc-sata", "pcsata-board"), ("pc-fans", "pc", "pc-fans", "pcfan-cable"),
              ("pr-head", "printer", "pr-head", "prhead-frame"), ("ls-toner", "laser", "ls-toner", "lstoner-waste")]
    PAGES = [(d, f"#/d/{d}/{s}") for d, s in (("iphone", "phone-sim"), ("galaxy", "phone-sim"), ("laptop", "lap-cpu"), ("pc", "pc-chassis"), ("router", "rt-lights"), ("legion", "legion-speakers"), ("printer", "pr-tray"), ("laser", "ls-cassette"))]
    PAGES += [(n, f"#/d/{d}/{s}?in={k}") for n, d, k, s in LEVELS]
    for dev, frag in PAGES:
        p.goto(URL + frag, wait=4.2)
        if not wait(p, "return !!document.getElementById('apartRange')", 10):   # a slow model: wait for it, and name the page if it never comes
            check(f"{fw_}x{fh_} {frag} opens with its take-apart slider", False, p.js("return location.hash + ' | ' + (document.querySelector('h1')?.textContent || '')"))
            continue
        bad, frames, end = [], [], set()
        for t in SHEET:
            p.js(f"const r = document.getElementById('apartRange'); r.value = '{t}'; r.dispatchEvent(new Event('input'));")
            time.sleep(0.25)
            r = p.js(LAYOUT)
            bad += [f"t={t} {b}" for b in r["bad"]]
            if not r["column"]:
                bad.append(f"t={t} no column")
            if t == 1:
                end = set(r["labels"])
            if Image and fw_ == 1366:
                box = p.js("const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height];")
                png = p.call("Page.captureScreenshot", format="png", clip={"x": box[0], "y": box[1], "width": box[2], "height": box[3], "scale": 0.5})["data"]
                frames.append(Image.open(io.BytesIO(base64.b64decode(png))).convert("RGB"))
        if frames:
            fw, fh = frames[0].size
            sheet = Image.new("RGB", (fw * len(frames), fh), "white")
            for k, f in enumerate(frames):
                sheet.paste(f, (k * fw, 0))
            sheet.save(HERE / f"check-sheet-{dev}.png")
        check(f"{fw_}x{fh_} take-apart frames, {dev}: six points from together to apart; labels inside, apart, lines never crossing; numbered by the order parts come off",
              not bad and WANT[dev] <= end, "; ".join(bad)[:240] + f" end={sorted(end)}")
    if fw_ != 1366:
        continue
    # The stagger in the real page: at 30% the outer layers are moving and the battery (third layer) has not started.
    p.goto(URL + "#/d/iphone/phone-battery", wait=4.0)
    ay = []
    for t in (0, 0.3, 0.6):
        p.js(f"const r = document.getElementById('apartRange'); r.value = '{t}'; r.dispatchEvent(new Event('input'));")
        time.sleep(0.25)
        ay.append(p.js("return Number([...document.querySelectorAll('.lbl')].find(l => l.classList.contains('sel')).dataset.ay)"))
    check("one layer at a time: at 30% the battery has not moved yet; at 60% it has", abs(ay[0] - ay[1]) < 1 and abs(ay[2] - ay[0]) > 10, json.dumps(ay))
    # Save a clip (projector): a real recording of the model coming apart, saved as a download.
    p.goto(URL + "#/show/router/rt-board", wait=1.5)
    p.js("window.__dl = null; HTMLAnchorElement.prototype.click = function () { if (this.download) fetch(this.href).then(r => r.blob()).then(b => { window.__dl = [this.download, b.size, b.type]; }); };")
    p.js("document.getElementById('clip').click();")
    busy = p.js("return document.getElementById('clip').disabled && document.getElementById('clipMsg').textContent")
    wait(p, "return !!window.__dl", 15)
    dl = p.js("return [window.__dl, document.getElementById('clipMsg').textContent]")
    check("Save a clip records the router coming apart and saves it as a video", busy and dl[0] and dl[0][0].startswith("router-taken-apart.") and dl[0][1] > 20000 and dl[0][2].startswith("video/") and "Saved" in dl[1], json.dumps(dl))
    check("no script errors while taking apart and recording (the error hook was in place)", armed and p.js("return Array.isArray(window.__errs) && window.__errs.length === 0"), json.dumps(p.js("return window.__errs")))
  finally:
    p.close()

# ---------------------------------------------------------------- 4. Phones: the page actions sit in a menu
p = page(375, 812)
try:
    p.goto(URL + "#/d/iphone", wait=2.0)
    hidden = p.js("return getComputedStyle(document.getElementById('barActions')).display === 'none'")
    p.js("document.getElementById('more').click();")
    opened = p.js("return getComputedStyle(document.getElementById('barActions')).display !== 'none' && document.getElementById('more').getAttribute('aria-expanded') === 'true' && document.activeElement.closest('#barActions') !== null")
    key(p, "Escape", vk=27)
    closed = p.js("return getComputedStyle(document.getElementById('barActions')).display === 'none' && document.activeElement.id === 'more'")
    check("375px: the page actions are in a menu; the dots button opens it, Escape closes it and returns focus", hidden and opened and closed, f"{hidden} {opened} {closed}")
    side = p.js("const l = document.querySelector('.plist'); return [l.scrollWidth, l.clientWidth, [...document.querySelectorAll('.plist [data-part]')].every(b => b.getBoundingClientRect().right <= innerWidth)]")
    check("375px: the parts wrap into a grid; nothing scrolls sideways", side[0] <= side[1] and side[2], json.dumps(side))
finally:
    p.close()

# ---------------------------------------------------------------- 5. Sizes, themes, accessibility
for w, h in ((1280, 720), (1366, 768), (1536, 864), (1920, 1080), (375, 812)):
    for theme in ("light", "dark"):
        p = page(w, h, theme)
        try:
            for name, frag in (("shelf", ""), ("viewer", "#/d/laptop"), ("legion", "#/d/legion/legionboard"), ("level", "#/d/legion/legionstorage-nand?in=legionstorage"), ("compare", "#/compare"), ("closeup", "#/x/lap-ram"), ("journey", "#/j/save-a-photo/3"), ("learn", "#/learn/software/2.2"), ("learn-cli", "#/learn/software/3.1"), ("learn-util", "#/learn/software/4.1"), ("software-types-os", "#/learn/software-types/5.1"), ("software-types-lic", "#/learn/software-types/6.1"), ("software-types-check", "#/learn/software-types/7.1"), ("install", "#/learn/install/9"), ("cloud-services", "#/cloud/services")):
                p.goto(URL + frag, wait=2.2)
                m = p.js("const de = document.documentElement; return de.scrollWidth > de.clientWidth;")
                if not p.js("return !!window.axe;"):
                    p.call("Runtime.evaluate", expression=AXE)
                r = p.js("""const r = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
                  return r.violations.map(v => v.id + ': ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', '));""")
                check(f"{w}x{h} {theme} {name}: no sideways scroll, no WCAG 2.2 AA problems found by axe", not m and not r, f"sideways={m} {r[:3]}")
            if w == 1366:
                p.goto(URL + "#/d/pc", wait=2.0)
                p.js("document.activeElement?.blur(); window.__bad = [];")
                for _ in range(14):
                    key(p, "Tab", vk=9)
                    p.js("""const e = document.activeElement; if (!e || e === document.body) return; const s = getComputedStyle(e);
                      if (s.outlineStyle === 'none' || parseFloat(s.outlineWidth) < 2) window.__bad.push(e.textContent.trim().slice(0, 20) || e.tagName);""")
                check(f"{w}x{h} {theme}: every Tab stop shows a focus ring", not p.js("return window.__bad"), json.dumps(p.js("return window.__bad")))
        finally:
            p.close()

print(f"\n{sum(results)} of {len(results)} checks passed")
sys.exit(0 if all(results) else 1)
