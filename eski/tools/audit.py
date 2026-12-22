#!/usr/bin/env python3
"""TAARRUZ full audit: exercises every setting, every button, every mode and the keyboard,
and checks that each one actually does something and leaves no error behind.
Run from the repo root: python3 tools/audit.py"""
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8821
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
fails, errs = [], []

def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name + (('  ' + str(extra)) if extra and not ok else ''))
    if not ok: fails.append(name)

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            pg = await b.new_page(viewport={'width': 390, 'height': 844})
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            await pg.goto(f'http://localhost:{PORT}/index.html')
            await pg.wait_for_timeout(3000)
            await pg.click('#goTouch'); await pg.wait_for_timeout(600)
            await pg.evaluate("perf.lastChange = performance.now() + 1e9")   # hold quality still

            # ---- every slider: moves its setting, survives both ends, and is remembered
            keys = await pg.evaluate("[...document.querySelectorAll('#shSet .set')].map(e => e.dataset.k)")
            bad = []
            for k in keys:
                r = await pg.evaluate("""async (k) => {
                    const lb = document.querySelector(`#shSet .set[data-k="${k}"]`), inp = lb.querySelector('input');
                    const out = [];
                    for (const v of [inp.min, inp.max, inp.defaultValue || inp.min]) {
                        inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true }));
                        await new Promise(r => setTimeout(r, 90));
                        out.push(+S[k]);
                    }
                    const lab = lb.querySelector('b').textContent;
                    return { out, lab, saved: JSON.parse(localStorage.getItem('kf-settings') || '{}')[k] };
                }""", k)
                if r['out'][0] == r['out'][1] or not r['lab'] or r['saved'] is None: bad.append((k, r))
            check(f'all {len(keys)} sliders change their setting, show a value and are saved', not bad, bad)

            # ---- the panel openers really open their own panel, from a clean start
            opens = {'bPal': '#shPal', 'bSet': '#shSet'}
            wrong = []
            for bid, sel in opens.items():
                await pg.evaluate("closeSheets();"); await pg.wait_for_timeout(250)
                await pg.evaluate(f"document.querySelector('#{bid}').click()"); await pg.wait_for_timeout(450)
                if not await pg.evaluate(f"document.querySelector('{sel}').classList.contains('show')"): wrong.append(bid)
            await pg.evaluate("closeSheets();")
            check('every panel button opens its panel', not wrong, wrong)
            await pg.evaluate("document.querySelector('#bTut').click()"); await pg.wait_for_timeout(600)
            check('the tutorial button starts the tutorial', await pg.evaluate("!!document.querySelector('#tut.show, .tut.show, #tutBox')"))
            await pg.keyboard.press('Escape'); await pg.evaluate("closeSheets()"); await pg.wait_for_timeout(300)

            # ---- every other button: clicking it changes something and breaks nothing
            await pg.evaluate("document.querySelectorAll('.sheet').forEach(s => s.classList.add('show'))")
            btns = await pg.evaluate("[...document.querySelectorAll('.sheet button[id], .bar button[id]')].map(b => b.id)")
            skip = set(list(opens) + ['bReset', 'bCalib', 'bTut', 'bFs', 'bDiag', 'gmClose', 'gmHow', 'bTeachClr', 'bCam'])  # bCam needs a camera: tools/hand-test.py covers it
            dead = []
            for bid in btns:
                if bid in skip: continue
                before = await pg.evaluate("JSON.stringify([S, document.body.className])")
                n0 = len(errs)
                await pg.evaluate(f"document.querySelector('#{bid}').click()")
                await pg.wait_for_timeout(180)
                after = await pg.evaluate("JSON.stringify([S, document.body.className])")
                if before == after and len(errs) == n0: dead.append(bid)
                await pg.evaluate("document.querySelectorAll('.sheet').forEach(s => s.classList.add('show'))")
            check(f'all {len(btns)} other buttons do something', not dead, dead)
            await pg.evaluate("closeSheets()")

            # ---- a slider must ignore a plain touch and follow a drag, and every tab must fit
            await pg.evaluate("closeSheets(); document.querySelector('#bSet').click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("S.vol = 0.4; document.querySelector('#shSet [data-k=vol] input').value = 0.4")
            box = await pg.locator('#shSet [data-k=vol] input').bounding_box()
            await pg.mouse.click(box['x'] + box['width'] - 12, box['y'] + box['height'] / 2); await pg.wait_for_timeout(250)
            v1 = await pg.evaluate("S.vol")
            check('touching a slider changes nothing', abs(v1 - 0.4) < 1e-6, v1)
            await pg.mouse.move(box['x'] + 40, box['y'] + box['height'] / 2); await pg.mouse.down()
            await pg.mouse.move(box['x'] + 160, box['y'] + box['height'] / 2, steps=8); await pg.mouse.up()
            await pg.wait_for_timeout(250)
            check('dragging a slider changes it', (await pg.evaluate("S.vol")) > v1 + 0.1)
            tall = []
            for t in ('stSes', 'stEl'):
                await pg.evaluate(f"document.querySelector('#shSet .tabs [data-t={t}]').click()"); await pg.wait_for_timeout(200)
                r = await pg.evaluate("(() => { const s = document.querySelector('#shSet'); return [s.scrollHeight, s.clientHeight]; })()")
                if r[0] > r[1] + 4: tall.append((t, r))
            check('every settings tab fits without scrolling', not tall, tall)
            locked = await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('kf-settings')||'{}');
              d.density = 99; d.glow = 9; d.magic = 0; localStorage.setItem('kf-settings', JSON.stringify(d)); return 1; })()""")
            await pg.reload(); await pg.wait_for_timeout(2500)
            # saf kılıç modunda mühür/kıvılcım/uzay bilerek sıfır; kilit yine de kayıtlı veriyi yok saymalı
            check('the locked look values ignore anything saved',
                  await pg.evaluate("S.glow === 1 && S.density > 1000 && S.magic === 0 && S.space === 0"),
                  await pg.evaluate("[S.density, S.glow, S.magic, S.space]"))
            check('no look sliders are left in the settings',
                  await pg.evaluate("!document.querySelector('#shSet [data-k=density],#shSet [data-k=glow],#shSet [data-k=magic],#shSet [data-k=space],#shSet [data-k=sparks],#shSet [data-k=bloom],#shSet [data-k=size],#shSet [data-k=speed]')"))
            await pg.evaluate("closeSheets()")

            # ---- every tab in every panel really shows its own content
            await pg.evaluate("closeSheets()")
            bad = []
            for sheet, opener in (('#shSet', '#bSet'), ('#shPal', '#bPal')):
                await pg.evaluate("closeSheets()"); await pg.evaluate(f"document.querySelector('{opener}').click()"); await pg.wait_for_timeout(350)
                tabs = await pg.evaluate(f"[...document.querySelectorAll('{sheet} .tabs button')].map(b => b.dataset.t)")
                for t in tabs:
                    await pg.evaluate(f"document.querySelector('{sheet} .tabs [data-t={t}]').click()"); await pg.wait_for_timeout(200)
                    r = await pg.evaluate(f"""(() => {{ const el = document.getElementById('{t}');
                        const on = el && el.classList.contains('on') && el.getBoundingClientRect().height > 10;
                        const others = [...document.querySelectorAll('{sheet} > .tab')].filter(x => x !== el && x.getBoundingClientRect().height > 10).length;
                        return [!!on, others]; }})()""")
                    if not r[0] or r[1]: bad.append((sheet, t, r))
            await pg.evaluate("closeSheets()")
            check('every tab shows its own content and hides the rest', not bad, bad)

            # ---- reset really restores the defaults
            await pg.evaluate("S.density = 2000; S.glow = 0.5; S.hand = 'left'; S.magic = 0; save(); document.querySelector('#bReset').click()")
            await pg.wait_for_timeout(400)
            r = await pg.evaluate("[S.density === DEF.density, S.glow === DEF.glow, S.hand === 'both', S.magic === DEF.magic]")
            check('reset restores every default', all(r), r)

            # ---- settings survive a reload
            # look values are locked on purpose, so a reload is checked on the ones that do persist
            await pg.evaluate("S.vol = 0.35; S.hand = 'one'; save()")
            await pg.reload(); await pg.wait_for_timeout(2500)
            r = await pg.evaluate("[S.vol, S.hand]")
            check('settings survive a reload', abs(r[0] - 0.35) < 1e-6 and r[1] == 'one', r)

            # ---- keyboard controls all reach the game
            await pg.click('#goTouch'); await pg.wait_for_timeout(400)
            seen = set()
            for k in ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'q', 'e', 'x', 'h', 'j', 'u', 'g', ' ']:
                await pg.keyboard.press(k); await pg.wait_for_timeout(200)
                seen.add(await pg.evaluate("ctl.mode + ':' + modeKey"))
            check('keyboard reaches several different spells', len(seen) >= 6, sorted(seen))

            # ---- the picture never goes blank and never fills the screen with white
            await pg.evaluate("document.querySelectorAll('.sheet').forEach(s => s.classList.remove('show'))")
            await pg.wait_for_timeout(1500)
            # ekran görüntüsünün boyutu kötü bir ölçü: saf kılıç modunda resim kapkara zemin
            # üstünde keskin şekiller olduğu için çok iyi sıkışıyor. Pikselden bakıyoruz.
            drawn = await pg.evaluate("variance(document.querySelector('#stage canvas'))")
            check('something is actually drawn', drawn > 3, drawn)
            r = await pg.evaluate("[diagVis, nanFixes, count, Number.isFinite(ctl.cx)]")
            check('swords stay on screen and finite', r[0] > 10 and r[1] == 0 and r[3], r)

            check('no errors anywhere in the audit', not errs)
            for e in errs[:12]: print('    ', e)
            await b.close()
    finally:
        srv.terminate()
    print('\n' + ('ALL GOOD' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
