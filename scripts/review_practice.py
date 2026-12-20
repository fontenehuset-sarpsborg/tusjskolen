"""Verify actual lesson and lighting changes against the public bedroom."""
from playwright.sync_api import expect


def check_practice(page, settings):
    initial = settings()
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    loc = page.locator
    button('Gråtoner').click()
    expect(button('Gråtoner')).to_have_attribute('aria-pressed', 'true')
    button('Gråtoner').click()
    for count in (1, 2):
        page.get_by_label('Øvelse', exact=True).select_option(str(count))
        codes = settings()['challenge']
        assert len(codes) == count
        button('Se tutorial').click()
        expect(loc('.budget summary')).to_have_text(
            f'Finn fram {count} {"tusj" if count == 1 else "tusjer"} til motivet')
        assert sorted(loc('.penList b').all_text_contents()) == sorted(codes)
        expect(loc('#guideLimit')).to_have_count(0)
        button('Til atelieret').click()
        button('Angre').click()
        assert settings() == initial
    print('PASS greyscale, exact study ink budgets, preserved room and undo')

    # The vase lesson is specific to the V10 model.
    if not button('Oransje vase i blått lys').count():
        return
    button('Oransje vase i blått lys').click()
    zoom = page.get_by_title('Tilpass')
    expect(zoom).to_have_text('325%')
    expect(loc('.markerGuide option:checked')).to_contain_text('Vase')
    expect(loc('.instruction')).to_contain_text('Kjølig')
    button('Nærmeste farge').click()
    expect(button('Nærmeste farge')).to_have_attribute('aria-pressed', 'true')
    steps = loc('.guideSteps b')
    blue = steps.all_text_contents()
    button('I dagslys').click()
    expect(button('I dagslys')).to_have_attribute('aria-pressed', 'true')
    day = steps.all_text_contents()
    assert blue and day and blue != day, (blue, day)
    button('Lag på lag').click()
    expect(button('Lag på lag')).to_have_attribute('aria-pressed', 'true')
    button('Til atelieret').click()
    expect(zoom).to_have_text('100%')
    assert settings() == initial
    print('PASS vase temperature, two teaching methods and return to original view')
