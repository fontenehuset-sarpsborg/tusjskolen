"""Check the room pixels, not just which lighting and style buttons are active."""
import base64
import json

from playwright.sync_api import expect


def check_style_shortcut(page):
    viewport = page.viewport_size
    sidebar = page.locator('.sidebar')
    scroll = sidebar.evaluate('el => el.scrollTop')
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    try:
        for width, height in [(320, 521), (320, 568), (390, 844), (844, 390), (1440, 900)]:
            page.set_viewport_size({'width': width, 'height': height})
            sidebar.evaluate('el => el.scrollTop = 0')
            page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))')
            # The canvas has a deliberate clipPath inside the original outline.
            # Test the whole drawing frame for clipping by the toolbar or list.
            paper = page.locator('.threeRoot')
            bounds = paper.bounding_box()
            button('Vis objektliste').click()
            expect(page.get_by_label('Blender-objekt', exact=True)).to_be_in_viewport(ratio=.95)
            expect(paper).to_be_in_viewport(ratio=.99)
            expect(button('Tusjguide')).to_be_in_viewport(ratio=.95)
            assert paper.bounding_box() == bounds, 'Opening the object list moved the drawing'
            if width == 1440:
                button('Skjul objektliste').click()
                continue
            button('Stil og lys').click()
            expect(page.locator('.objectChips')).to_have_count(0)
            expect(button('Tusj')).to_be_focused()
            expect(button('Tusj')).to_be_in_viewport(ratio=.95)
            expect(button('Dør på gløtt')).to_be_in_viewport(ratio=.95)
            expect(page.get_by_label('Døråpning', exact=True)).to_be_in_viewport(ratio=.95)
            if width in (320, 390):
                # Open the list while the panel is already scrolled to the lights.
                button('Vis objektliste').click()
                expect(page.locator('.objectChips')).to_be_visible()
            button('Til terning').click()
            expect(page.get_by_label('Neste kast',exact=True)).to_be_focused()
            expect(page.get_by_label('Neste kast',exact=True)).to_be_in_viewport(ratio=.95)
            expect(page.locator('.diceRow .fullButton')).to_be_in_viewport(ratio=.95)
    finally:
        page.set_viewport_size(viewport)
        sidebar.evaluate('(el, scroll) => { el.scrollTop = scroll }', scroll)
    print('PASS mobile style shortcut reaches the door controls')


def check_art_style(page, settings, shots):
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    opening = page.get_by_label('Døråpning', exact=True)
    outline = page.locator('.inkFrame img')
    initial = settings()
    assert initial['stil'] == 'Tusj' and initial['door'] == 0
    expect(page.get_by_title('Tilpass')).to_have_text('100%')
    original = outline.bounding_box()

    def sample(name):
        page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))')
        assert outline.bounding_box() == original, 'Lighting moved the line art'
        image = page.locator('.blenderCanvas').screenshot()
        if shots:
            (shots / (name + '.png')).write_bytes(image)
        # Decode the screenshot in Chromium. Reading a WebGL canvas after
        # presentation can otherwise give a cleared drawing buffer.
        data = page.evaluate("""async png => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + png;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 80;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, 80, 80);
          return Array.from(ctx.getImageData(0, 0, 80, 80).data);
        }""", base64.b64encode(image).decode())
        return list(zip(data[0::4], data[1::4], data[2::4]))

    button('Dør på gløtt').click()
    expect(opening).to_have_value('48')
    ajar = sample('Dor-tusj')
    room = settings()
    assert room['door'] == 48 and room['mood'] == 'Dør på gløtt'
    opening.press('End')
    expect(opening).to_have_value('100')
    wide = sample('Dor-apen')
    opening.press('Home')
    expect(opening).to_have_value('0')
    closed = sample('Dor-lukket')
    assert settings() == {**room, 'door': 0}

    def warm_fraction(pixels):
        return sum(r-r0 > 20 and r-r0 > b-b0+8
                   for (r, _, b), (r0, _, b0) in zip(pixels, closed)) / len(closed)

    narrow, broad = warm_fraction(ajar), warm_fraction(wide)
    assert .02 < narrow < .7 and broad > narrow + .02, (narrow, broad)
    print(f'PASS local warm beam expands with the opening ({narrow:.1%} to {broad:.1%})')

    # Restore the open door *within* the guide, without changing the mood.
    # A cached map keyed on the mood alone would silently show a closed room.
    button('Tusjguide').click()
    button('Alle tusjer').click()
    chart = page.locator('.markerMap')
    before = chart.evaluate('el => el.toDataURL()')
    button('Angre').click()
    expect(button('Alle tusjer')).to_have_attribute('aria-pressed', 'true')
    assert settings() == {**room, 'door': 100}
    assert chart.evaluate('el => el.toDataURL()') != before, 'Door missing in marker guide'
    button('Til atelieret').click()
    button('Angre').click()
    assert settings() == room

    samples = {'Tusj': ajar}
    for style in ['3D', 'Blåtime']:
        button(style).click()
        pixels = sample('Dor-' + style)
        assert settings() == {**room, 'stil': style}
        for name, previous in samples.items():
            changed = sum(max(abs(x-y) for x, y in zip(p, q)) > 10 for p, q in zip(pixels, previous))
            assert changed > .05 * len(ajar), f'{style} looks the same as {name}'
        samples[style] = pixels

    button('Filer').click()
    with page.expect_download() as download:
        button('Eksporter JSON').click()
    assert json.loads(download.value.path().read_bytes()) == settings()
    for _ in range(3):
        button('Angre').click()
    assert settings() == initial
    print('PASS guide responds to door alone, distinct styles, export and exact undo')
    check_style_shortcut(page)
