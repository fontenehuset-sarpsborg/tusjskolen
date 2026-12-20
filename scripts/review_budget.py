"""The same room and paper should give the same ink in the studio and guide."""
from playwright.sync_api import expect


def check_budget(page, settings):
    loc = page.locator
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    before = settings()
    slider = loc('#markerLimit')
    expect(slider).to_have_value(str(before['markerLimit']))
    preview = loc('.atelierInk')
    expect(preview).to_be_visible()
    assert preview.evaluate("c=>getComputedStyle(c).pointerEvents")== 'none'

    # Read the actual painted layer rather than the colour labels or DOM.
    def pixels(canvas):
        return canvas.evaluate("""c => {
            const ctx = c.getContext('2d');
            const data = ctx.getImageData(0,0,c.width,c.height).data;
            // Stable grid of interior samples keeps the browser transfer small.
            const rgb = [];
            for(let y=80;y<c.height-80;y+=13) for(let x=86;x<c.width-86;x+=13) {
                const i = (y*c.width+x)*4;
                rgb.push((data[i]<<16) | (data[i+1]<<8) | data[i+2]);
            }
            return rgb;
        }""")

    def budget(n):
        slider.fill(str(n))
        expect(slider).to_have_value(str(n))
        expect(preview).to_be_visible()
        assert settings() == {**before, 'markerLimit':n}
        codes = loc('.penRoster b').all_text_contents()
        assert 0 < len(codes) == len(set(codes)) <= n
        return pixels(preview), sorted(codes)

    small, few = budget(3)
    button('Vis mål').click()
    expect(preview).to_have_count(0)
    large, many = budget(20)
    assert len(many) > len(few)
    assert sum(x!=y for x,y in zip(small,large)) > len(small)*.20
    button('Tusjguide').click()
    button('Tusjlag').click()
    chart = loc('.markerMap')
    assert pixels(chart) == large and sorted(loc('.penList b').all_text_contents()) == many
    loc('.budget summary').click()
    guide = loc('#guideLimit')
    guide.scroll_into_view_if_needed()
    guide.fill('3')
    expect(guide).to_be_in_viewport(ratio=.95)
    assert pixels(chart) == small and sorted(loc('.penList b').all_text_contents()) == few
    button('Nærmeste farge').click()
    nearest = pixels(chart)
    assert nearest != small
    button('Til atelieret').click()
    assert pixels(preview) == nearest and settings()['markerMethod']=='nearest'
    for expected in (small,large,small):
        button('Angre').click()
        assert pixels(preview) == expected
    button('Angre').click()
    assert settings() == before
    print('PASS 3 vs 20, same room, compare, matching guide ink and codes, method and undo')
