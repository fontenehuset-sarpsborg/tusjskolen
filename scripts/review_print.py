"""The standalone print must use the original alpha, independent of WebGL."""
from playwright.sync_api import expect


def check_print(page):
    button = lambda label: page.get_by_role('button', name=label, exact=True)
    button('Filer').click()
    button('Skriv ut strektegning').click()
    dialog = page.get_by_role('dialog', name='Skriv ut strektegning')
    paper = dialog.get_by_role('combobox', name='Papirformat', exact=True)
    width = dialog.get_by_role('combobox', name='Motivbredde', exact=True)
    expect(paper).to_have_value('A4')
    expect(width).to_have_value('170')
    expect(button('Skriv ut')).to_be_enabled()
    assert dialog.locator('img').evaluate("""preview => {
        const original = document.querySelector('.inkFrame img');
        const canvas = document.createElement('canvas');
        canvas.width = 1786;
        canvas.height = 1787;
        if (preview.naturalWidth !== canvas.width || preview.naturalHeight !== canvas.height) return false;
        const ctx = canvas.getContext('2d', {willReadFrequently:true});
        function pixels(img, x, y) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, x, y);
            return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        }
        const source = pixels(original, -123, -86), print = pixels(preview, 0, 0);
        let ink = 0;
        for (let i=0; i<source.length; i+=4) {
            if (print[i] || print[i+1] || print[i+2] || print[i+3] !== source[i+3]) return false;
            if (source[i+3]) ink++;
        }
        return ink === 821761;
    }"""), 'Black stroke or original alpha changed'
    paper.select_option('A5')
    expect(width).to_have_value('120')
    paper.select_option('A3')
    width.select_option('270')
    with page.expect_download() as download:
        dialog.get_by_role('link', name='Last ned PDF').click()
    assert download.value.suggested_filename.endswith('A3-27cm.pdf')
    pdf = download.value.path().read_bytes()
    assert pdf.startswith(b'%PDF-') and b'/Count 1' in pdf and b'/DeviceGray' in pdf
    assert b'/Width 1786 /Height 1787' in pdf and b'/PrintScaling /None' in pdf
    paper.select_option('A4')
    width.select_option('170')
    try:
        page.emulate_media(media='print')
        expect(page.locator('#root')).to_be_hidden()
        image = page.locator('.outlinePage img')
        expect(image).to_be_visible()
        assert abs(image.bounding_box()['width'] * 25.4 / 96 - 170) < .1
    finally:
        page.emulate_media(media='screen')
    page.keyboard.press('Escape')
    expect(button('Filer')).to_be_focused()
    expect(page.locator('.outlinePage')).to_have_count(0)
    print('PASS original black strokes, print size, PDF download and return to atelier')
