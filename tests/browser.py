"""Build first with npm run build. Runs offline and never writes to a real user profile."""

from pathlib import Path
import struct
from playwright.sync_api import sync_playwright

import json

solutions = json.loads(Path("tests/routes.json").read_text(encoding="utf-8"))
out = Path(".local")
out.mkdir(exist_ok=True)
url = Path("dist/Emoji大乱斗.html").resolve().as_uri()
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={"width": 1440, "height": 860}, accept_downloads=True)
    p.on("pageerror", lambda err: errors.append(str(err)))
    p.on("console", lambda m: errors.append(m.text[:250]) if m.type == "error" else None)
    p.on("requestfailed", lambda r: errors.append(r.url[:100]))
    p.context.set_offline(True)
    p.set_default_timeout(4400)
    p.goto(url)
    run = p.evaluate
    run("document.fonts.ready")
    assert p.locator("#back").text_content() == "Emoji大乱斗"
    assert p.title() == "Emoji大乱斗 2.1"
    assert p.locator("#home h1").text_content() == "Emoji大乱斗"
    assert p.locator("#home .version").inner_text() == "v2.1"

    def click(action):
        selector = (
            action
            if action.startswith(("#", "[", "."))
            else ("dialog " if p.locator("dialog[open]").count() else "") + f"[data-action={action}]"
        )
        p.locator(selector).first.click()

    def buy(id):
        click(f".card[data-id={id}]")

    def read():
        return run("JSON.parse(render_game_to_text())")

    def step(ms):
        return run(
            """async(ms)=>{Effects.pause(false);await advanceTime(ms);Effects.pause(true);return Effects.view()}""",
            ms,
        )

    def shot(name):
        p.screenshot(path=out / ("Emoji大乱斗-2.1-" + name + ".png"))

    assert read()["state"] == "home"
    click("story")
    assert not read()["mine"] and read()["gold"] == 12
    click("lesson")
    assert len(p.locator(".picks>div").all()) == 2
    click("suggest")
    assert run("Array.from(document.querySelectorAll('.card.spotlight'),x=>x.dataset.id)") == [
        "dog",
        "cat",
    ]
    assert read()["gold"] == 12 and not read()["mine"]
    click("settings")
    p.locator("#musicVolume").press("ArrowLeft")
    p.locator("#effectsVolume").press("ArrowRight")
    assert run("Journey.p.musicVolume === 75 && Journey.p.effectsVolume === 75")
    click("native")
    click("toggle")
    assert p.locator("#musicVolume").is_disabled() and p.locator("#effectsVolume").is_enabled()
    click("close")
    buy("chick")
    assert p.locator("#m0 .glyph").is_visible()
    p.reload()
    click("story")
    assert run("Art.native && !Journey.p.music && Journey.p.musicVolume === 75 && Journey.p.effectsVolume === 75") and read()["gold"] == 11
    click("settings")
    click("native")
    click("toggle")
    click("close")
    click("map")
    assert p.locator(".stop").count() == 20
    assert "下关解锁" in p.locator(".unlockStrip").inner_text()
    click("close")
    click("album")
    assert p.locator(".collect:not(.locked)").count() == 1
    assert p.locator(".collect .roleBadges").count() == 26
    p.locator(".collect").filter(has_text="巨龙").click()
    assert all(term in read()["action"] for term in ("神兽", "24", "烈焰龙息", "灼伤"))
    click("album")
    click("close")
    click("#fight")
    click("skip")
    assert read()["pane"] == "result" and "重新组队" in read()["action"]
    click("continue")
    assert not read()["mine"] and read()["gold"] == 12
    assert run("Journey.p.retries") == 1
    buy("chick")
    buy("dog")
    p.locator(".card[data-id=dog]").click(button="right")
    assert read()["gold"] == 11
    click("#m0")
    click("sell")
    assert read()["gold"] == 12 and not read()["mine"]
    for i, solution in enumerate(solutions):
        assert read()["gold"] == run("Journey.p.budget")
        assert not read()["mine"] and read()["formation"] == "auto"
        assert len(read()["shop"]) == 26
        assert read()["level"] == i + 1
        assert read()["musicPhase"] == "shop"
        assert all(a["locked"] == (a["unlock"] > i + 1) for a in read()["shop"])
        assert (p.locator(".sealed").count() == 0) == (i >= 14)
        if i == 3:
            buy("dog")
            prev = run("Journey.p")
            click("map")
            assert p.locator('button.stop[data-index="4"]').is_disabled()
            click('.stop[data-index="2"]')
            assert read()["mode"] == "practice" and read()["gold"] == 16 and len(read()["theirs"]) == 3
            for unit in solutions[2].split():
                buy(unit)
            click("#fight")
            click("skip")
            assert "练习成功" in read()["action"]
            click("backStory")
            assert run("Journey.p") == prev and read()["mode"] == "story"
            p.locator(".card[data-id=dog]").click(button="right")
        for animal in solution.split():
            buy(animal)
        assert [m["id"] for m in run("Journey.p.team")] == solution.split()
        assert len(read()["mine"]) == len(solution.split()) and read()["gold"] == 0
        assert "level" not in read()["mine"][0]
        if i == 0:
            run("()=>{document.querySelector('#fight').click(); Effects.pause(true)}")
            assert read()["phase"] == "entrance" and read()["musicPhase"] == "battle"
            first = step(865)
            assert max(u["x"] for u in first["mine"]) < 400
            assert min(u["x"] for u in first["theirs"]) > 1040
            assert max(u["size"] for u in first["mine"]) < 70
            assert not step(3500)["shots"]
            for _ in range(30):
                battle = step(100)
                if battle["shots"]:
                    break
            assert battle["shots"] and battle["mine"][0]["x"] > first["mine"][0]["x"]
            shot("opening")
            p.keyboard.press("Space")
            assert read()["state"] == "paused"
            size = read()["mine"][0]["size"]
            p.set_viewport_size({"width": 390, "height": 844})
            p.wait_for_function("size=> Effects.view().mine[0].size < size", arg=size)
            assert read()["mine"][0]["size"] < size
            click("resume")
            click("speed")
            assert read()["speed"] == 2
            click("speed")
            click("speed")
            p.set_viewport_size({"width": 1440, "height": 860})
        else:
            click("#fight")
        if i == 16:
            assert run("EmojiDaLuanDou.simulate(Journey.p.team,EmojiDaLuanDou.stages[16].team).events.some(e=>e.burn)")
            run("async()=>{await advanceTime(9300);Effects.pause(true)}")
            shot("dragon")
            duration = run("EmojiDaLuanDou.simulate(Journey.p.team,EmojiDaLuanDou.stages[16].team,false).duration")
            step(duration - read()["time"] - 3000)
            assert read()["musicPhase"] == "climax"
        if i == len(solutions) - 1:
            run("async()=>{await advanceTime(50000)}")
        else:
            click("skip")
        p.wait_for_selector("dialog.result")
        assert p.locator("details.report table").count() == 2
        assert read()["musicPhase"] == "shop"
        assert bool(p.locator("dialog .unlockStrip").count()) == (i < 14)
        assert ("闯关成功" if i < len(solutions) - 1 else "20 关全部通过") in read()["action"], (
            i,
            read()["action"],
        )
        if i < len(solutions) - 1:
            assert run("Journey.p.team.length===0")
            click("continue")
    assert run("Journey.p.clears===1 && Journey.p.battles===21")
    assert "×2" in read()["action"]
    click("postcard")
    with p.expect_download() as d:
        p.click("#print a")
    target = out / "Emoji大乱斗-2.1-photo.png"
    assert d.value.suggested_filename == "Emoji大乱斗-月亮山谷-第1次.png"
    d.value.save_as(target)
    assert struct.unpack(">II", target.read_bytes()[16:24]) == (1500, 1000)
    click("return")
    click("continue")
    p.reload()
    click("#story")
    assert run("Journey.p.won") and len(read()["mine"]) == len(solutions[-1].split())
    click("#fight")
    click("restart")
    assert read()["gold"] == 12 and read()["mine"] == [] and run("Journey.p.clears") == 1
    # Legacy progress should survive, and the prior collection should still be lit.
    run(
        """localStorage.setItem('dango.journey.v1',JSON.stringify({stage:4,team:[{id:'cat',level:2}],album:{cat:2},gold:6,clears:2}))"""
    )
    p.reload()
    click("story")
    assert read()["gold"] == 36 and not read()["mine"]
    assert run("Journey.p.album.cat===true && Journey.p.clears===2")
    assert not errors, errors
    b.close()
print("PASS • settings, replay, 20 story stages, restart, migration, PNG, offline")
