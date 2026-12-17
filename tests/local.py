"""Use the built HTML offline. Play multiple rounds on a single shared browser."""

from pathlib import Path
from playwright.sync_api import sync_playwright


def play(browser, w, h, touch):
    page = browser.new_page(
        viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, reduced_motion="reduce"
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:140]) if m.type == "error" else None)
    page.context.set_offline(True)
    page.set_default_timeout(4200)
    page.goto(Path("dist/Emoji大乱斗.html").resolve().as_uri())
    ev = page.evaluate
    ev("document.fonts.ready")

    def state():
        return ev("JSON.parse(render_game_to_text())")

    def choose(selector):
        el = page.locator(selector).first
        el.tap() if touch else el.click()

    def act(action):
        choose(("dialog " if page.locator("dialog[open]").count() else "") + f"[data-action={action}]")

    def buy(id):
        choose(f".card[data-id={id}]")

    def capture(name):
        page.screenshot(path=f".local/duo-{w}-{name}.png")

    assert state()["modes"] == ["故事冒险", "人机对战", "双人对战"]
    act("story")
    buy("hamster")
    before = ev("Journey.p")
    choose("#back")
    act("local")
    page.fill("#customBudget", "501")
    assert page.locator("[data-action=duel]").is_disabled()
    choose('[data-action=budget][data-index="500"]')
    assert page.input_value("#customBudget") == "500"
    assert page.locator("[data-action=duel]").is_enabled()
    page.fill("#customBudget", "0")
    assert page.locator("[data-action=duel]").is_disabled()
    page.fill("#customBudget", "41")
    act("duel")
    assert state()["mode"] == "local" and state()["turn"] == 1 and state()["budget"] == 41
    assert state()["mine"] == [] and state()["theirs"] == []
    assert len(state()["shop"]) == 26 and not any(a["locked"] for a in state()["shop"])
    assert page.locator("#fight").is_disabled()
    buy("dragon")
    act("formation")
    choose('[data-unit="0"]')
    choose('[data-cell="0"]')
    choose("#saveFormation")
    assert state()["slots"] == [0]
    page.select_option("#batch", "5")
    buy("dog")
    act("battle")
    assert "还剩" in state()["action"]
    act("close")
    assert state()["gold"] == 2
    act("battle")
    act("seal")
    page.keyboard.press("Escape")
    assert state()["state"] == "pass" and state()["turn"] == 2
    assert "mine" not in state() and "gold" not in state()
    assert page.locator('.fighter,.card:not([data-owned="0"])').count() == 0
    assert ev("Journey.p") == before
    capture("pass")
    act("receive")
    now = state()
    assert now["turn"] == 2 and now["gold"] == 41 and now["batch"] == 1 and now["formation"] == "auto"
    assert now["mine"] == [] and now["theirs"] == []
    assert "已锁定" in page.locator("#theirs").inner_text()
    act("album")
    assert page.locator(".collect:not(.locked)").count() == 1
    act("close")
    buy("chick")
    act("formation")
    choose('[data-unit="0"]')
    choose('[data-cell="6"]')
    choose("#saveFormation")
    assert state()["slots"] == [6]
    act("battle")
    act("seal")
    snap = state()
    assert (
        snap["state"] == "reveal"
        and snap["slots"][0] == 0
        and len(snap["mine"]) == 6
        and len(snap["theirs"]) == 1
    )
    assert not page.locator("#market").is_visible()
    assert ev("Journey.p.album.dragon && Journey.p.album.chick")
    choose("#m0")
    assert not page.locator("dialog [data-action=sell]").count()
    act("close")
    choose("#back")
    assert state()["pane"] == "exitMatch"
    act("close")
    capture("reveal")
    if not touch:
        for selector, key in [("#m0", "dragon"), ("#t0", "chick")]:
            page.hover(selector)
            page.wait_for_function("id => JSON.parse(render_game_to_text()).preview?.id === id", arg=key)
    choose("#faceoff")
    assert page.locator("#tooltip").is_hidden()
    assert state()["state"] == "battle" and state()["mode"] == "local"
    assert (
        "玩家一" in page.locator("#score").inner_text()
        and "玩家二" in page.locator("#score").inner_text()
    )
    act("pause")
    act("skip")
    assert state()["score"] == [1, 0] and "玩家一获胜" in state()["action"]
    choose("details.report summary")
    assert all(x in page.locator("details.report").inner_text() for x in ["玩家一", "玩家二"])
    choose("details.report summary")
    act("nextLocal")
    assert state()["round"] == 2 and state()["turn"] == 2 and state()["score"] == [1, 0]
    assert state()["gold"] == 41 and not state()["mine"] and not state()["theirs"]
    for rnd, first, second, score in [(2, "dragon", "chick", [1, 1]), (3, "cat", "cat", [1, 1])]:
        buy(first)
        act("battle")
        act("seal")
        assert state()["turn"] == (1 if rnd == 2 else 2)
        act("receive")
        assert state()["gold"] == 41
        buy(second)
        act("battle")
        act("seal")
        assert state()["round"] == rnd
        choose("#faceoff")
        act("skip")
        assert state()["score"] == score
        assert ("玩家二获胜" if rnd == 2 else "平分秋色") in state()["action"]
        if rnd == 2:
            act("nextLocal")
    act("home")
    act("local")
    act("duel")
    assert state()["score"] == [0, 0] and state()["turn"] == 1
    buy("dog")
    choose("#back")
    act("leave")
    assert state()["state"] == "home"
    page.reload()
    act("story")
    assert {k: v for k, v in ev("Journey.p").items() if k != "album"} == {
        k: v for k, v in before.items() if k != "album"
    }
    assert not errors, errors
    print("PASS · local", w, h, "touch", touch, flush=True)
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for spec in [(1440, 860, False), (390, 844, True), (844, 390, True)]:
        play(browser, *spec)
    browser.close()
