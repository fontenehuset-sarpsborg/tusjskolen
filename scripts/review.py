"""Browser checks. Use a local bedroom export for private 3D coverage."""
import argparse
import base64
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright, expect
from review_practice import check_practice
from review_style import check_art_style
from review_mobile import check_panel_rotation
from review_print import check_print
from review_budget import check_budget

parser = argparse.ArgumentParser()
parser.add_argument('--glb', type=Path)
parser.add_argument('--live', action='store_true')
parser.add_argument('--shots', type=Path)
args = parser.parse_args()
if args.shots:
    args.shots.mkdir(parents=True, exist_ok=True)


class Preview(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith('/tusjskolen/'):
            return self.send_error(404)
        self.path = self.path[len('/tusjskolen'):]
        super().do_GET()


def calibration(page, button):
    # Digital controls only. Do not include a user's photograph in CI.
    button('Fargeprøver').click()
    dialog = page.locator('dialog.calibration')
    expect(dialog).to_be_visible()
    png = page.evaluate('''() => {
        const c = document.createElement('canvas');
        c.width=400; c.height=220;
        const ctx=c.getContext('2d');
        ctx.fillStyle='#fffdfa'; ctx.fillRect(0,0,400,220);
        ctx.fillStyle='#8494ac'; ctx.fillRect(200,0,200,220);
        return c.toDataURL().split(',')[1];
    }''')
    dialog.locator('input[accept="image/*"]').set_input_files(
        dict(name='control.png',buffer=base64.b64decode(png),mimeType='image/png'))
    photo = dialog.locator('.photoTarget>canvas')
    expect(photo).to_be_visible()
    dialog.get_by_label('Tusj 1',exact=True).select_option('BGY15')
    def tap(x):
        box = photo.bounding_box()
        page.mouse.click(box['x'] + box['width']*x, box['y'] + box['height']/2)
    tap(.2)
    tap(.4)
    expect(button('Lagre prøve')).to_be_disabled()
    tap(.8)
    dialog.locator('input[accept="image/*"]').set_input_files(
        dict(name='unreadable.png',buffer=b'not an image',mimeType='image/png'))
    expect(dialog.locator('.calPhoto [role=alert]')).to_contain_text('målepunkter er beholdt')
    expect(photo).to_be_visible()
    button('Lagre prøve').click()
    saved = lambda: page.evaluate("JSON.parse(localStorage.getItem('tusjskolen-paper-v1'))")
    assert saved()['profiles'][0]['samples'] == {'BGY15':'#8494ac'}
    button('Papirprofiler').click()
    with page.expect_download() as export:
        button('Eksporter profil').click()
    profile = json.loads(export.value.path().read_text())
    assert set(profile)=={'format','name','samples'}
    assert profile['samples']==saved()['profiles'][0]['samples']
    button('Angre profilendring').click()
    assert not saved()['profiles'][0]['samples']
    page.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
    expect(button('Fargeprøver')).to_be_focused()
    print('PASS local paper reference, blank rejection, ink sample, export and undo')


def recovery(page, button, settings):
    initial = settings()
    button('Behold denne').click()
    expect(button('Lagret som favoritt')).to_be_visible()
    page.evaluate("""() => {
      const old = Storage.prototype.setItem;
      window.endQuotaTest = () => { Storage.prototype.setItem = old; };
      Storage.prototype.setItem = function(key, value) {
        if (key === 'tusjskolen-v01') throw new DOMException('Full', 'QuotaExceededError');
        return old.call(this, key, value);
      };
    }""")
    button('Nye farger').click()
    warning = page.locator('.saveWarning')
    expect(warning).to_be_visible()
    with page.expect_download() as copy:
        button('Last ned kopi').click()
    data = copy.value.path().read_bytes()
    new = json.loads(data)
    assert new != initial and settings() == initial
    page.evaluate('window.endQuotaTest()')
    button('Prøv å lagre').click()
    expect(warning).to_have_count(0)
    assert settings() == new
    button('Favoritter').click()
    favorites = page.locator('.favoriteOpen')
    expect(favorites).to_have_count(2)
    favorites.filter(has_not=page.locator('.savedLocks')).click()
    assert settings() == initial
    button('Angre').click()
    assert settings() == new
    button('Gjør om').click()
    assert settings() == initial
    def restore(raw):
        button('Filer').click()
        with page.expect_file_chooser() as choose:
            button('Åpne JSON').click()
        choose.value.set_files(dict(name='room.json',mimeType='application/json',buffer=raw))
    restore(b'{"objects":[]}')
    expect(page.locator('.sceneNotice')).to_contain_text('Kunne ikke lese scenen')
    button('Lukk melding').click()
    assert settings() == initial
    restore(data)
    expect(page.locator('.sceneNotice')).to_contain_text('Rommet er åpnet')
    assert settings() == new
    button('Angre').click()
    assert settings() == initial
    print('PASS quota warning, retry, favorite, undo and validated JSON recovery')


def review(page):
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.set_default_timeout(45000)
    expect.set_options(timeout=30000)
    page.goto(url)
    loc = page.locator
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    button('Filer').click()
    expect(button('Åpne GLB')).to_be_visible()
    page.keyboard.press('Escape')
    expect(button('Filer')).to_be_focused()
    file = json.loads(Path('dist/models/latest.json').read_text())['file']
    version = file.split('_v')[1].split('-')[0]
    standard = 'Standard · V'+version
    expect(loc('.sourceLabel')).to_have_text(standard)
    expect(loc('.threeRoot')).to_have_attribute('data-camera','Illustrasjon')
    loc('.inkFrame img').evaluate('img=>img.decode()')
    # Clipping the canvas reveals both containers behind the ink. Neither
    # should add a sheet of paper or a second frame around the drawing.
    for selector in ['.modelPaper', '.threeRoot']:
        assert loc(selector).evaluate("""el => {
            const style = getComputedStyle(el);
            return style.backgroundColor === 'rgba(0, 0, 0, 0)' &&
                style.borderTopWidth === '0px' && style.boxShadow === 'none';
        }"""), f'Visible paper outside the original line art in {selector}'
    expect(button('Åpne lokal modell')).to_have_count(0)
    if args.shots:
        page.set_viewport_size(dict(width=1440,height=900))
        page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))")
        page.screenshot(path=args.shots / 'Standard.png')
    print('PASS automatic startup, '+standard+', camera and line art')
    check_print(page)
    for width in [320, 390, 844, 1440]:
        page.set_viewport_size(dict(width=width, height=900))
        assert page.evaluate('document.documentElement.scrollWidth') <= width, width
    slider = loc('.sidebarGroup input[type=range]').first
    initial = slider.input_value()
    box = slider.bounding_box()
    y = box['y'] + box['height']/2
    page.mouse.move(box['x'] + box['width']*0.65, y)
    page.mouse.down()
    page.mouse.move(box['x'] + box['width']*.23, y, steps=8)
    page.mouse.up()
    assert slider.input_value() != initial
    page.get_by_title('Angre').click()
    expect(slider).to_have_value(initial)
    print('PASS startup, widths, one drag = one undo')

    def settings():
        return page.evaluate('JSON.parse(localStorage.getItem("tusjskolen-v01"))')

    check_budget(page, settings)
    previous = settings()
    assert previous['mood'] == 'Dagslys' and previous['markerLimit'] == 18
    assert all(o['difficulty']=='Klassisk' for o in previous['objects'])
    cast = loc('.diceRow .fullButton')
    expect(cast).to_have_text('Kast terningen')
    cast.click()
    page.wait_for_function('()=>JSON.parse(localStorage.getItem("tusjskolen-v01")).shot')
    first = settings()
    assert first['lights'] != previous['lights'] and first['paletteHistory']
    assert first.get('materialOverrides') == previous.get('materialOverrides')
    assert [o['difficulty'] for o in first['objects']] == [o['difficulty'] for o in previous['objects']]
    button('Angre').click()
    assert settings() == previous
    button('Valg for terningen').click()
    expect(loc('#roll-options').get_by_label('Lys',exact=True)).to_be_checked()
    expect(loc('#roll-options').get_by_label('Utfordring')).to_have_value('mix')
    button('Bare farger').click()
    button('Ferdig').click()
    print('PASS default roll combines lighting and colour. Exact undo and independent preferences')
    expect(cast).to_have_text('Nye farger')
    expect(loc('.anchorRow i')).to_have_count(5)
    for i in range(2):
        if i:
            button('Valg for terningen').click()
            for field in ['Materialer', 'Nivå']:
                loc('#roll-options').get_by_label(field,exact=True).check()
            button('Ferdig').click()
        cast.click()
        page.wait_for_function('n=>JSON.parse(localStorage.getItem("tusjskolen-v01")).paletteHistory?.length===n',arg=i+1)
        rolled = settings()
        if i:
            assert rolled['materialOverrides']['rabbit'] == 'Pels'
        else:
            assert rolled.get('materialOverrides') == previous.get('materialOverrides')
            assert [o['difficulty'] for o in rolled['objects']] == [o['difficulty'] for o in previous['objects']]
        for field in ('lights','mood','markerLimit'):
            assert rolled[field] == previous[field]
        assert len(set(rolled['paletteHistory'])) == i+1
        assert rolled['meshOverrides']['Lukkede øyne']['color'] is None
        expect(loc('.paletteHeading h2')).to_have_text(rolled['paletteTitle'])
        colors = rolled['colorOverrides']
        bow = rolled['meshOverrides']['Sløyfe']['color']
        swatches = loc('.anchorRow button').evaluate_all("els=>els.map(el=>el.title.split(' · ').pop())")
        assert swatches == [colors['blanket'], bow, colors['bed'], colors['pillow'], colors['curtain']]
    pin = button('Behold sløyfe ved kast')
    pin.click()
    expect(pin).to_have_attribute('aria-pressed','true')
    pinned = settings()
    button('Behold denne').click()
    button('Favoritter').click()
    expect(loc('.savedLocks')).to_contain_text('Sløyfe')
    button('Lukk favoritter').click()
    button('Valg for terningen').click()
    button('Bare farger').click()
    button('Ferdig').click()
    cast.click()
    page.wait_for_function('()=>JSON.parse(localStorage.getItem("tusjskolen-v01")).paletteHistory.length===3')
    after = settings()
    for name in ['Sløyfe','Sløyfe.001','Sløyfeknute']:
        assert after['meshOverrides'][name]['locked'] and after['meshOverrides'][name]['color']==bow
    if args.shots:
        page.wait_for_timeout(300)
        page.screenshot(path=args.shots / 'Terning.png')
    button('Angre').click()
    assert settings() == pinned
    button('Gjør om').click()
    assert settings() == after
    for _ in range(4):
        button('Angre').click()
    assert settings() == previous
    expect(cast).to_have_text('Nye farger')
    button('Natt').click()
    expect(button('Gjør om')).to_be_disabled()
    page.keyboard.press('Control+z')
    expect(loc('.moods .active')).to_have_text('Dagslys')
    print('PASS colours only, opt-in fields, locks across bow parts, exact undo and redo')
    button('Skumring').click()
    button('Vis objektliste').click()
    button('Dyne').click()
    button('Lås farge ved terningkast').click()
    page.keyboard.press('Escape')
    expect(button('Dyne')).to_be_focused()
    page.keyboard.press('Escape')
    expect(button('Vis objektliste')).to_be_focused()
    expect(button('Behold dyne ved kast')).to_have_attribute('aria-pressed','mixed')
    expect(loc('.categoryLocks')).to_contain_text('Farger låst i Dyne')
    button('Angre').click()
    expect(button('Behold dyne ved kast')).to_have_attribute('aria-pressed','false')
    button('Vis objektliste').click()
    button('Kanin').focus()
    page.keyboard.press('Enter')
    expect(loc('.inspector')).to_be_focused()
    page.keyboard.press('Escape')
    expect(button('Kanin')).to_be_focused()
    button('Skjul objektliste').click()
    print('PASS keyboard undo, inspector focus and Escape')
    calibration(page,button)
    recovery(page,button,settings)
    check_art_style(page,settings,args.shots)
    check_practice(page,settings)
    assert not errors, errors
    if not args.glb:
        print('SKIP private bedroom checks (pass --glb)')
        return

    def shot(name):
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        if args.shots:
            page.screenshot(path=args.shots / (name+'.png'))

    def pick(x, y, name):
        r = loc('.blenderCanvas').bounding_box()
        page.mouse.click(r['x']+r['width']*x, r['y']+r['height']*y)
        expect(loc('h3')).to_have_text(name)

    load = loc('input[accept^=".glb"]')
    load.set_input_files(args.glb)
    expect(loc('.modelMessage')).to_contain_text('lagret lokalt',timeout=30000)
    expect(loc('.threeRoot')).to_have_attribute('data-camera','Illustrasjon')
    loc('.inkFrame img').evaluate('img=>img.decode()')
    assert loc('.inkFrame img').evaluate('img=>img.naturalWidth') == 2048
    button('Vis objektliste').click()
    chooser = page.get_by_label('Blender-objekt',exact=True)
    chooser.focus()
    chooser.select_option(label='Kaninøre.001')
    expect(loc('h3')).to_have_text('Kaninøre.001')
    page.keyboard.press('Escape')
    expect(chooser).to_be_focused()
    button('Skjul objektliste').click()
    # Start in a category without a mesh selection. Previously opened the duvet.
    button('Vis objektliste').click()
    button('Kanin').click()
    button('Teknikk').click()
    loc('.inspector .guideOpen').click()
    current = loc('.markerGuide option:checked')
    expect(current).to_have_text('Hode · Pels')
    expect(loc('.markerMap')).to_be_visible()
    shot('Tusjguide-hode')

    def guide_pick(x, y, slot):
        box = loc('.blenderCanvas').bounding_box()
        page.mouse.click(box['x'] + box['width'] * x, box['y'] + box['height'] * y)
        expect(current).to_have_text(slot)

    guide_pick(.3, .65, 'Dyne • Fluffy · Bomull')
    codes = loc('.guideSteps b')
    initial_codes = codes.all_text_contents()
    assert len(initial_codes) >= 2
    first = loc('.markerMap').evaluate('e=>e.toDataURL()')
    button('Neste trinn').click()
    assert loc('.markerMap').evaluate('e=>e.toDataURL()') != first
    shot('Tusjguide-trinn')
    button('Alle tusjer').click()
    shot('Tusjguide-alle')

    def ink_pixels():
        return loc('.markerMap').evaluate('e=>e.toDataURL()')

    flat = ink_pixels()
    button('Tusjlag').click()
    expect(loc('.inkOrder')).to_have_text(' → '.join(initial_codes[:2]))
    full = ink_pixels()
    assert full != flat
    shot('Tusjlag')
    # Isolate a two-stroke control from digital singles and other drying modes.
    button('Fargeprøver').click()
    button('Papirprofiler').click()
    pair = '+'.join(initial_codes[:2]) + ':wet'
    control = dict(format='tusjskolen-honolulu72-v1', name='Digital kontroll', samples={pair:'#887799'})
    loc('dialog input[accept*="json"]').set_input_files(
        dict(name='control.json',buffer=json.dumps(control).encode(),mimeType='application/json'))
    expect(loc('dialog [role=status]')).to_contain_text('Importert')
    expect(loc('dialog footer')).to_be_visible()
    button('Lukk').click()
    expect(loc('.measuredNote')).to_contain_text('Målt lagprøve')
    assert ink_pixels() != full
    button('Fargeprøver').click()
    button('Angre profilendring').click()
    page.keyboard.press('Escape')
    expect(loc('.measuredNote')).to_have_count(0)
    assert ink_pixels() == full
    print('PASS V10 wet pair in guide, profile undo and Escape')
    button('Overlapp').click()
    assert ink_pixels() != full
    shot('Overlapp')
    button('Ferdig').click()
    button('Til trinn 2').click()
    assert ink_pixels() != full
    button('Neste trinn').click()
    expect(loc('.inkOrder')).to_have_text(' → '.join(initial_codes[1:3]))
    assert ink_pixels() == full
    button('Ferdig').click()
    shot('Skygge')
    button('Forrige trinn').click()
    page.set_viewport_size(dict(width=390,height=844))
    loc('.sidebar').evaluate('e=>e.scrollTop=0')
    shot('Tusjlag-mobil')
    page.set_viewport_size(dict(width=1440,height=900))
    button('3').click()
    assert ink_pixels() != full
    button('La tørke').click()
    dry = ink_pixels()
    page.get_by_label('Mykhet',exact=True).press('Home')
    assert ink_pixels() != dry
    expect(button('Overlapp')).to_have_count(0)
    for _ in range(3):
        page.get_by_title('Angre').click()
    expect(button('Vått i vått')).to_have_attribute('aria-pressed','true')
    assert ink_pixels() == full
    print('PASS layer map, overlap, progress, wet and dry strokes, softness and undo')
    button('3D').click()
    expect(loc('.markerMap')).to_have_count(0)
    button('Trinn').click()
    loc('#guideLimit').focus()
    page.keyboard.press('Home')
    expect(loc('#guideLimit')).to_have_value('3')
    assert 1 <= loc('.penList div').count() <= 3
    page.get_by_title('Angre').click()
    expect(loc('#guideLimit')).to_have_value('18')
    assert codes.all_text_contents() == initial_codes
    with page.expect_download() as download:
        button('Last ned arbeidsark').click()
    html = download.value.path().read_text()
    assert 'data:image/png' in html and 'Hode' in html and '<script' not in html
    assert 'Øvelse i tusjlag' in html and ' → '.join(initial_codes[1:3]) in html
    assert all('>'+code+'<' in html for code in initial_codes)
    with page.expect_download() as exercise:
        button('Last ned én øvelse').click()
    one = exercise.value.path().read_text()
    assert 'class="outline"' in one and 'data:image/png' in one and 'Dyne' in one
    assert '<table' not in one and '<script' not in one
    # Keep the V10 slots separate at the same two screen points as the atelier.
    guide_pick(520/726,520/688,'Skuff · List')
    guide_pick(545/726,548/688,'Skuff · Trykk rosa')
    guide_pick(552/726,554/688,'Skuff · Trykk oker')
    for _ in range(5):
        page.get_by_title('Zoom inn').click()
    box = loc('.blenderCanvas').bounding_box()
    page.mouse.move(box['x']+.75*box['width'],box['y']+.75*box['height'])
    page.mouse.down()
    page.mouse.move(box['x']+.15*box['width'],box['y']+.15*box['height'],steps=6)
    page.mouse.up()
    guide_pick(.60,.76,'Skuff · List')
    page.get_by_label('Velg flate', exact=True).select_option(label='Vase · Keramikk')
    page.wait_for_function('''() => {
        const map = document.querySelector('.markerMap');
        const rect = map.getBoundingClientRect(), parent = map.parentElement.getBoundingClientRect();
        const data = map.getContext('2d').getImageData(0,0,map.width,map.height).data;
        for(let i=0;i<data.length;i+=4) {
            if(data[i]!==146 || data[i+1]!==35 || data[i+2]!==122 || data[i+3]!==255) continue;
            const x=rect.left+(i/4%map.width+.5)*rect.width/map.width;
            const y=rect.top+(Math.floor(i/4/map.width)+.5)*rect.height/map.height;
            if(x>parent.left && x<parent.right && y>parent.top && y<parent.bottom) return true;
        }
        return false;
    }''')
    expect(current).to_have_text('Vase · Keramikk')
    shot('Vase-zoom')
    # Return to the drawer for the existing selection-across-lighting check.
    page.get_by_label('Velg flate', exact=True).select_option(label='Skuff · List')
    expect(current).to_have_text('Skuff · List')
    assert loc('.markerMap').evaluate('e=>e.getBoundingClientRect().width') > 2*box['width']
    page.get_by_title('Tilpass').click()
    button('Til atelieret').click()
    expect(loc('.openStudy')).to_be_focused()
    assert not errors, errors
    print('PASS guide category, material slots, masks, limit, undo, worksheet, pan and zoom')

    button('Dagslys').click()
    button('Tusjguide').click()
    expect(loc('.markerMap')).to_be_visible()
    expect(current).to_have_text('Skuff · List')
    guide_pick(.15,.35,'Himmel · Bakgrunn')
    expect(codes).to_have_text(['Papir'])
    shot('Himmel-dag')
    page.get_by_title('Angre').click()
    expect(loc('.guideMeta')).to_contain_text('Skumring')
    expect(codes).to_have_text(['BV310'])
    shot('Himmel-skumring')
    button('Til atelieret').click()
    print('PASS restoring the mood recomputes the guide in place')

    for mood in ['Morgen','Dagslys','Natt','Skumring','Julelys']:
        button(mood).click()
        shot(mood)
    button('Dagslys').click()
    page.get_by_text('Lyskilder og skygger',exact=True).click()
    shadow = page.get_by_label('Skygger', exact=True)
    shadow.select_option('Av')
    shot('Uten-skygger')
    shadow.select_option('Normal')
    shot('Med-skygger')

    # Compare only the rendered layer. A UI label changing is not evidence
    # of a lighting change, and overlay pixels must remain stationary.
    def rendered():
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        return loc('.blenderCanvas').screenshot()

    button('Vindu').click()
    angle = page.get_by_label('Lysvinkel', exact=True)
    expect(angle).to_have_value('31')
    initial_frame = loc('.inkFrame img').bounding_box()
    angle.press('Home')
    low = rendered()
    angle.press('End')
    assert rendered() != low, 'Window elevation has no effect'
    assert initial_frame == loc('.inkFrame img').bounding_box()
    page.get_by_title('Angre').click()
    expect(angle).to_have_value('5')
    button('Dagslys').click()
    expect(angle).to_have_value('31')
    contact = page.get_by_label('Kontaktskygger', exact=True)
    contact.press('End')
    near = rendered()
    contact.press('Home')
    assert rendered() != near, 'Contact control has no effect'
    # Keep contacts at zero so they cannot mask a missing lamp shadow.
    button('Natt').click()
    page.get_by_label('Vindu', exact=True).uncheck()
    for label in ['Nattbordslampe', 'Vegglampe']:
        if label == 'Vegglampe':
            page.get_by_label('Nattbordslampe', exact=True).uncheck()
            page.get_by_label('Vegglampe', exact=True).check()
        shadow.select_option('Av')
        expect(contact).to_be_hidden()
        flat = rendered()
        shadow.select_option('Normal')
        assert rendered() != flat, label + ' casts no shadow'
    shadow.select_option('Høy')
    shot('Vegglampe')
    shadow.select_option('Normal')
    contact.fill('74')
    page.get_by_text('Lyskilder og skygger',exact=True).click()
    print('PASS window angle, fixed ink, contact and two independent lamp shadows')
    button('Skumring').click()
    page.get_by_title('Zoom ut').click()
    shot('Zoom')
    pick(.5-.05/1.15,.5-.05/1.15,'Hode')
    page.keyboard.press('Escape')
    page.get_by_title('Tilpass').click()
    shot('Tilpass')
    for _ in range(5):
        page.get_by_title('Zoom inn').click()
    expect(page.get_by_title('Tilpass')).to_have_text('201%')
    expect(loc('.blenderCanvas')).to_have_attribute('data-pannable','true')
    box = loc('.blenderCanvas').bounding_box()
    page.mouse.move(box['x']+.75*box['width'], box['y']+.75*box['height'])
    page.mouse.down()
    page.mouse.move(box['x']+.15*box['width'], box['y']+.15*box['height'], steps=6)
    page.mouse.up()
    expect(loc('.inspector')).to_have_count(0)
    shot('Panorering')
    pick(.60,.76,'Skuff')
    page.keyboard.press('Escape')
    load.set_input_files(dict(name='short.glb',buffer=b'glTF',mimeType='model/gltf-binary'))
    expect(loc('.modelMessage')).to_contain_text('Ufullstendig GLB')
    expect(page.get_by_title('Tilpass')).to_have_text('201%')
    page.get_by_title('Tilpass').click()
    expect(loc('.blenderCanvas')).to_have_attribute('data-pannable','false')
    print('PASS pan, click through ink and retain zoom after truncated import')
    pick(.3,.65,'Dyne • Fluffy')
    page.get_by_title('Lukk').click()
    pick(.45,.45,'Hode')
    button('Alle · Kanin').click()
    page.get_by_title('Lås objekt',exact=True).click()
    button('Kun dette objektet').click()
    expect(button('Ny farge')).to_be_disabled()
    blue = loc('.objectInspector').get_by_title('#6d91a4')
    expect(blue.locator('span')).to_have_text('Gråblå')
    expect(blue.locator('b')).to_have_text('64')
    blue.click()
    expect(blue).to_have_attribute('aria-pressed', 'true')
    expect(loc('.colourReadout')).to_contain_text('Lyshet 64/100')
    expect(loc('input[type=color]')).to_have_value('#6d91a4')
    page.get_by_title('Lukk').click()
    cast.click()
    pick(.45,.45,'Hode')
    expect(loc('input[type=color]')).to_have_value('#6d91a4')
    page.get_by_title('Lukk').click()
    page.get_by_title('Angre').click()
    print('PASS illustration camera, original line art, selection, locks and manual edits')

    load.set_input_files(dict(name='broken.glb',buffer=b'glTF'+bytes([2,0,0,0,24,0,0,0,4,0,0,0])+b'JSONnull',mimeType='model/gltf-binary'))
    expect(loc('.modelMessage')).to_contain_text('Ingen lagret modell ble erstattet')
    expect(loc('.zoom')).to_be_visible()
    page.reload()
    expect(loc('.zoom')).to_be_visible()
    expect(loc('.sourceLabel')).to_have_text(standard)
    button('Åpne lokal modell').press('Enter')
    expect(button('Til standardmodell')).to_be_focused()
    expect(loc('.threeRoot')).to_have_attribute('data-camera','Illustrasjon')
    button('Til standardmodell').press('Enter')
    expect(button('Åpne lokal modell')).to_be_focused()
    expect(loc('.threeRoot')).to_have_attribute('data-camera','Illustrasjon')
    pick(.45,.45,'Hode')
    expect(loc('input[type=color]')).to_have_value('#6d91a4')
    page.get_by_title('Lukk').click()
    print('PASS previous model and settings survive broken import and reload')

    check_panel_rotation(page)
    for width,height in [(320,568),(568,320)]:
        page.set_viewport_size(dict(width=width,height=height))
        button('Valg for terningen').click()
        expect(button('Ferdig')).to_be_in_viewport(ratio=.99)
        expect(button('Alt')).to_be_in_viewport(ratio=.99)
        page.keyboard.press('Escape')
        expect(button('Valg for terningen')).to_be_focused()
        style = page.add_style_tag(content='*{font-size:22px!important}')
        assert loc('.sidebar').bounding_box()['height'] >= 120
        expect(loc('.sidebar')).to_be_in_viewport(ratio=.95)
        style.evaluate('el=>el.remove()')
    for width,height in [(844,390),(390,844),(1440,900)]:
        page.set_viewport_size(dict(width=width,height=height))
        shot('screen-'+str(width))
        pick(.8,.88,'Skuff')
        page.keyboard.press('Escape')
        pick(.45,.45,'Hode')
        button('Materiale').click()
        h = loc('.inspectorHead').bounding_box()
        page.mouse.move(h['x']+30,h['y']+12)
        page.mouse.down()
        page.mouse.move(h['x']+30,5 if width==390 else height-5,steps=4)
        page.mouse.up()
        button('Farge').focus()
        page.keyboard.press('Enter')
        shot('panel-'+str(width))
        r = loc('.inspector').bounding_box()
        assert r['y'] >= -1 and r['y']+r['height'] <= height+1, r
        page.get_by_title('Lukk').click()
    page.set_viewport_size(dict(width=390,height=844))
    page.get_by_text('Visning og strek',exact=True).click()
    button('Kalibrer strek').click()
    loc('[aria-label=Skala]').scroll_into_view_if_needed()
    expect(loc('.threeRoot')).to_be_in_viewport(ratio=.99)
    shot('Kalibrering')
    button('Ferdig med kalibrering').click()
    page.get_by_text('Lyskilder og skygger',exact=True).click()
    page.get_by_label('Ekstralys', exact=True).check()
    loc('[aria-label=Dybde]').scroll_into_view_if_needed()
    expect(loc('.threeRoot')).to_be_in_viewport(ratio=.99)
    shot('Ekstralys')
    assert not errors, errors
    print('PASS mobile inspector, preview during calibration and lighting')

    # Delay the initial database read until after a failed user import.
    page.add_init_script("""{
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function(...args) {
        const request = open.apply(this,args);
        if (args[0] !== 'tusjskolen-local-model-v1') return request;
        IDBFactory.prototype.open = open;
        let ready;
        Object.defineProperty(request,'onsuccess',{set(fn){ready=fn;}});
        request.addEventListener('success', event => {
          window.resumeStartup = () => ready.call(request,event);
        });
        return request;
      };
    }""")
    page.reload()
    page.wait_for_function('typeof window.resumeStartup === "function"')
    load.set_input_files(dict(name='incomplete.glb',buffer=b'glTF',mimeType='model/gltf-binary'))
    expect(loc('.modelMessage')).to_contain_text('Ingen lagret modell ble erstattet', timeout=30000)
    page.evaluate('window.resumeStartup()')
    expect(loc('.zoom')).to_be_visible(timeout=30000)
    pick(.45,.45,'Hode')
    expect(loc('input[type=color]')).to_have_value('#6d91a4')
    assert not errors, errors
    print('PASS delayed startup restores the saved model after a failed import')
    # Simulate another tab saving before its storage notification arrives.
    page.evaluate('''() => {
      const key = "tusjskolen-v01";
      const saved = JSON.parse(localStorage.getItem(key));
      saved.meshOverrides["Dyne • Fluffy"] = {color: "#7a748e"};
      localStorage.setItem(key, JSON.stringify(saved));
    }''')
    loc('.objectInspector').get_by_title('#ad7ca6').click()
    page.wait_for_function('''() => {
      const edits = JSON.parse(localStorage.getItem("tusjskolen-v01")).meshOverrides;
      return edits.Hode.color === "#ad7ca6" && edits["Dyne • Fluffy"].color === "#7a748e";
    }''')
    assert not errors, errors
    print('PASS preserve another tab’s edit before storage notification')


url = 'https://fontenehuset-sarpsborg.github.io/tusjskolen/'
if not args.live:
    server = ThreadingHTTPServer(('127.0.0.1',0),partial(Preview,directory='dist'))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/tusjskolen/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        proxy={'server':os.environ['HTTPS_PROXY']} if args.live and os.getenv('HTTPS_PROXY') else None,
        args=['--enable-unsafe-swiftshader'])
    try:
        review(browser.new_page())
    finally:
        browser.close()
