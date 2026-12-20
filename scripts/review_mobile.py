"""Inspector regression on the V10 illustration at its default zoom."""
from playwright.sync_api import expect


def check_panel_rotation(page):
    panel = page.locator('.objectInspector')
    close = panel.get_by_role('button', name='Lukk', exact=True)
    colour = panel.get_by_role('button', name='Ny farge', exact=True)

    def rotate(width, height):
        page.set_viewport_size(dict(width=width, height=height))
        # Let both window.resize and ResizeObserver run before checking visibility.
        page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))')

    def drag(dx, dy):
        head = panel.locator('.inspectorHead').bounding_box()
        x, y = head['x'] + 38, head['y'] + 15
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y + dy, steps=4)
        page.mouse.up()
        moved = panel.locator('.inspectorHead').bounding_box()
        assert abs(moved['x'] - head['x'] - dx) < 2 and abs(moved['y'] - head['y'] - dy) < 2, moved

    rotate(390, 844)
    box = page.locator('.blenderCanvas').bounding_box()
    page.mouse.click(box['x'] + .3 * box['width'], box['y'] + .65 * box['height'])
    expect(panel.locator('h3')).to_have_text('Dyne • Fluffy')
    drag(0, -237)
    rotate(844, 390)
    expect(colour).to_be_in_viewport(ratio=.99)
    drag(505, 0)
    rotate(390, 844)
    expect(panel).to_be_in_viewport(ratio=.99)
    expect(close).to_be_in_viewport(ratio=.99)
    rotate(320, 568)
    expect(panel.locator('.swatches button').first).to_be_in_viewport(ratio=.97)
    close.click()
    print('PASS inspector stays reachable after rotating both ways, first swatches visible at 320px')
