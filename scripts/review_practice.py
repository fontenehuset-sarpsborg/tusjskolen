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
        button('Tusjguide').click()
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

    # The V10 lamp should produce drawable accents on the unzoomed paper.
    button('Natt').click()
    layer = loc('canvas.whiteHighlights')
    expect(layer).to_be_visible()
    assert 1 <= int(layer.get_attribute('data-count')) <= 3
    assert layer.evaluate('el=>getComputedStyle(el).pointerEvents') == 'none'
    page.get_by_label('Strekbredde', exact=True).select_option('0.7')
    button('Tusjguide').click()
    button('Vis høylys').click()
    expect(loc('.whiteReplay')).to_contain_text('0,7 mm')
    progress = page.get_by_label('Følg strøket', exact=True)
    progress.press('Home')
    expect(progress).to_have_value('0')
    button('Vis strøket').click()
    expect(progress).to_have_value('100')
    button('Til atelieret').click()
    page.get_by_label('Hvit tusj', exact=True).select_option('Av')
    expect(layer).to_be_hidden()
    for _ in range(3):
        button('Angre').click()
    assert settings() == initial
    print('PASS automatic white strokes, replay, switch-off and undo')

    # Switching direction is a preference. A cast makes one undoable change.
    direction = page.get_by_label('Neste kast', exact=True)
    direction.select_option('Utfordring')
    # Editing one checkbox in the same dialog must not silently replace
    # a two-marker challenge with the mixed generator.
    button('Valg for terningen').click()
    options = loc('#roll-options')
    study = options.get_by_label('Utfordring', exact=True)
    colors = options.get_by_label('Farger', exact=True)
    study.select_option('two')
    colors.uncheck()
    expect(study).to_be_disabled()
    colors.check()
    expect(study).to_have_value('two')
    button('Ferdig').click()
    expect(direction).to_have_value('Utfordring')
    assert settings() == initial
    loc('.diceRow .fullButton').click()
    expect(loc('.studySteps')).to_be_visible()
    codes = settings()['challenge']
    assert len(codes) == 2
    swatches = loc('.studySteps [role=listitem]')
    expect(swatches).to_have_count(6)
    expect(swatches.nth(4)).to_have_text(' → '.join(codes))
    expect(swatches.nth(4)).to_have_attribute('aria-label', ', så '.join(codes))
    button('Angre').click()
    assert settings() == initial
    expect(direction).to_have_value('Utfordring')
    button('Valg for terningen').click()
    button('Bare farger').click()
    button('Ferdig').click()
    expect(direction).to_have_value('')
    print('PASS creative direction, layer swatches, single undo and retained preference')
