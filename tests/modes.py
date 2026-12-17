"""在离线单文件里用鼠标和触屏检查两种玩法、编队与存档隔离。"""

from pathlib import Path
from playwright.sync_api import sync_playwright


GAME = (Path(__file__).resolve().parents[1] / "dist" / "Emoji大乱斗.html").as_uri()
CHICK = '.card[data-id="chick"]'
DRAGON = '.card[data-id="dragon"]'


def check_modes(browser, width, height, budget):
    mobile = width < 1000
    p = browser.new_page(viewport={"width": width, "height": height}, has_touch=mobile, is_mobile=mobile)
    p.context.set_offline(True)
    p.set_default_timeout(5000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:180]) if m.type == "error" else None)
    p.on("requestfailed", lambda r: errors.append(r.url[:100]))
    p.goto(GAME)
    ev = p.evaluate

    def state():
        return ev("JSON.parse(render_game_to_text())")

    def click(sel):
        loc = p.locator(sel).first
        if mobile:
            loc.tap()
        else:
            loc.click()

    def act(name):
        click(f'[data-action="{name}"]:visible')

    def point(sel):
        r = p.locator(sel).bounding_box()
        return {"x": r["x"] + r["width"] / 2, "y": r["y"] + r["height"] / 2}

    def touch(source, target=None):
        session = p.context.new_cdp_session(p)

        def send(kind, points):
            session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

        try:
            send("touchStart", [point(source)])
            if target:
                p.wait_for_timeout(80)
                send("touchMove", [point(target)])
                # 移动事件会随浏览器的下一帧合并派发。
                p.wait_for_function("document.querySelector('.gridGhost,.ghost')")
            else:
                p.wait_for_selector("dialog.detail[open]")
            p.wait_for_timeout(80)
            send("touchEnd", [])
            # 分开两次触控，避免浏览器把保存按钮的点击并入前一次拖放。
            p.wait_for_timeout(100)
        finally:
            session.detach()

    def drag(source, target):
        if mobile:
            touch(source, target)
        else:
            p.locator(source).drag_to(p.locator(target))

    def check_panel(selector, key, compact):
        panel = p.locator(selector)
        assert panel.locator(".trait").count() == 3
        assert not any(word in panel.inner_text() for word in ["移速", "出手间隔"])
        assert panel.evaluate("""(panel, [key, compact]) => {
          const all = EmojiDaLuanDou.animals, a = all[key];
          const box = panel.getBoundingClientRect();
          const jobs = [...panel.querySelectorAll('.specs .job')];
          if (jobs.length !== a.roles.length || jobs.some((job,i) =>
              job.dataset.role !== a.roles[i] || job.textContent.trim() !== a.roles[i])) return false;
          if (box.top < 0 || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth ||
              panel.scrollHeight > panel.clientHeight + 1 || !panel.innerText.includes(a.skill) ||
              !panel.innerText.includes(a.desc)) return false;
          return ['hp','range','atk'].every((stat, i) => {
            const row = panel.querySelectorAll('.trait')[i];
            const meter = row.querySelector('[role=meter]');
            const bar = meter.querySelector('i');
            const value = row.querySelector('.traitValue');
            const max = Math.max(...Object.values(all).map(item => item[stat]));
            return row.dataset.stat === stat && +meter.ariaValueNow === a[stat] &&
              +meter.ariaValueMax === max && (compact ? !value : +value.textContent === a[stat]) &&
              Math.abs(bar.getBoundingClientRect().width - meter.getBoundingClientRect().width * a[stat]/max) < 1;
          });
        }""", [key, compact]), (key, panel.inner_text())

    def hover(selector, key):
        p.hover(selector)
        p.wait_for_function("id => JSON.parse(render_game_to_text()).preview?.id === id", arg=key)
        check_panel("#tooltip", key, True)

    def check_budget(n):
        snapshot = state()
        assert snapshot["mode"] == "duel" and snapshot["budget"] == n
        assert not any(a["locked"] for a in snapshot["shop"])
        assert snapshot["gold"] == n and snapshot["batch"] == 1
        assert ev("Duel.p.enemy.reduce((s,u)=>s+Duel.refund(u),0)") == n
        assert p.locator("#fight").is_disabled()
        assert p.locator("#formation").is_disabled()

    def check_view():
        assert ev("document.documentElement.scrollWidth <= innerWidth")
        assert ev("""()=>{
          const offers = [...document.querySelectorAll('#shelf .card')]
          return offers.length===26 && offers.every(c=>{
            const b=c.getBoundingClientRect()
            const pt=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
            const a = EmojiDaLuanDou.animals[c.dataset.id]
            const icons = [...c.querySelectorAll('.roleIcon')]
            const roles = c.querySelector('.roleBadges').getBoundingClientRect()
            const price = c.querySelector('.cost').getBoundingClientRect()
            return b.top>=0 && b.bottom<=innerHeight && b.left>=0 && b.right<=innerWidth && c.contains(pt) &&
              c.dataset.role === a.role && icons.length === a.roles.length &&
              icons.every((icon,i) => icon.querySelector('svg') && icon.dataset.role === a.roles[i] &&
                  c.ariaLabel.includes(a.roles[i])) &&
              roles.left >= b.left && roles.right <= price.left && price.right <= b.right
          })
        }"""), p.viewport_size
        for selector in ["#batch", "#fight", "#formation", "#clear", ".card:last-child"]:
            pt = point(selector)
            assert ev(
                "([x,y,sel])=>!!document.elementFromPoint(x,y)?.closest(sel)",
                [pt["x"], pt["y"], selector],
            ), (selector, pt, p.viewport_size)

    assert state()["state"] == "home"
    act("story")
    check_view()
    assert len([a for a in state()["shop"] if not a["locked"]]) == 5
    assert p.locator(".card.sealed").count() == 21
    assert p.locator(DRAGON + " .gate").inner_text().strip() == "第15关"
    click(DRAGON)
    assert "第 15 关" in p.locator("dialog .unlockNote").inner_text()
    assert not p.locator("dialog [data-action=buy]").count()
    assert state()["gold"] == 12 and not state()["mine"]
    act("close")
    assert state()["slots"] == [] and state()["formation"] == "auto"
    assert p.locator("#fight").is_disabled()
    if mobile:
        touch(CHICK)
        check_panel("#modal", "chick", False)
        assert ev("Journey.p.team.length") == 0
        act("close")
    else:
        for key in ev("Journey.p.shop"):
            hover(f".card[data-id={key}]", key)
        hover("#t0", "pig")
        p.mouse.move(1, 1)
        assert p.locator("#tooltip").is_hidden()
        p.focus(CHICK)
        p.keyboard.press("Tab")
        check_panel("#tooltip", "hamster", True)
        assert state()["gold"] == 12
    click(CHICK)
    click('.card[data-id="cat"]')
    assert ev("Journey.p.team.map(u=>u.id)") == ["chick", "cat"]
    assert point("#m0")["x"] > point("#m1")["x"]
    if not mobile:
        hover("#m1", "cat")
        p.keyboard.press("Escape")
        assert p.locator("#tooltip").is_hidden()
    click("#m1")
    check_panel("#modal", "cat", False)
    act("move")
    assert "橘猫" in p.locator("#formationTip").inner_text()
    act("close")
    auto = state()["slots"]
    assert ev("""() => {
      const [a,b] = EmojiDaLuanDou.Formation.slots(Journey.p.team);
      return EmojiDaLuanDou.Formation.point(a).x > EmojiDaLuanDou.Formation.point(b).x;
    }""")

    # 手动拖到空位，再通过点选交换伙伴。未保存的更改在关闭时撤销。
    act("formation")
    assert p.locator("[data-cell].occupied").count() == 2
    dest = int(p.locator("[data-cell]:not(.occupied)").first.get_attribute("data-cell"))
    drag(f'[data-cell="{auto[0]}"]', f'[data-cell="{dest}"]')
    click("#saveFormation")
    assert state()["slots"] == [dest, auto[1]] and state()["formation"] == "custom"
    act("formation")
    click(f'[data-cell="{dest}"]')
    click(f'[data-cell="{auto[1]}"]')
    click("#saveFormation")
    assert state()["slots"] == [auto[1], dest]
    p.reload()
    act("story")
    assert state()["slots"] == [auto[1], dest]
    act("formation")
    click("#autoPlace")
    act("close")
    assert state()["slots"] == [auto[1], dest]
    act("formation")
    click("#autoPlace")
    click("#saveFormation")
    assert state()["formation"] == "auto" and state()["slots"] == auto
    before = ev("Journey.p")
    click("#back")

    # 预设、自定义整数及输入错误。
    act("versus")
    custom = p.locator("#customBudget")
    assert custom.input_value() == "40"
    for value in ["", "0", "1.5", "501"]:
        custom.fill(value)
        assert p.locator('[data-action="duel"]').is_disabled()
    for n in [500, 20, 40, 80]:
        click(f'[data-action="budget"][data-index="{n}"]')
        assert custom.input_value() == str(n)
        assert p.locator('[data-action="budget"][aria-pressed="true"]').count() == 1
        assert p.locator('[data-action="duel"]').is_enabled()
    if budget != 80:
        custom.fill(str(budget))
    act("duel")
    check_budget(budget)
    check_view()
    assert len(state()["shop"]) == 26 and len({a["role"] for a in state()["shop"]}) == 5
    assert next(a["roles"] for a in state()["shop"] if a["id"] == "frog") == ["辅助", "射手"]
    for role in ["辅助", "射手"]:
        click(f'#roles button[data-role="{role}"]')
        expected = [a["id"] for a in state()["shop"] if role in a["roles"]]
        assert ev("[...document.querySelectorAll('.card.spotlight')].map(c=>c.dataset.id)") == expected
    click('#roles [data-role="刺客"]')
    assert ev("[...document.querySelectorAll('.card.spotlight')].map(c=>c.dataset.id)") == [
        "crab",
        "lobster",
    ]
    check_view()
    click('#roles [data-role="刺客"]')
    assert not p.locator(".spotlight").count()
    # 同一位置连续点按，商店节点不可重建。长按连买松手后不得补扣一笔。
    ev("window.cardRef=document.querySelector('.card[data-id=chick]');true")
    dest = point(CHICK)
    tap = p.touchscreen.tap if mobile else p.mouse.click
    for _ in range(9):
        tap(dest["x"], dest["y"])
    assert ev("cardRef.isConnected && Duel.p.team.length===9") and state()["gold"] == budget - 9
    if not mobile:
        p.mouse.down()
        p.wait_for_function("Duel.p.team.length>=12")
        n = ev("Duel.p.team.length")
        p.mouse.up()
        p.wait_for_timeout(250)
        assert n <= ev("Duel.p.team.length") <= n + 1
        assert state()["gold"] == budget - len(state()["mine"])
    act("clear")
    act("confirmClear")
    click(".card[data-id=crab]")
    click(".card[data-id=lobster]")
    act("formation")
    click('[data-unit="0"]')
    assert "刺客" in p.locator("#formationTip").inner_text()
    act("close")
    ev(
        "async()=>{document.querySelector('#fight').click();await advanceTime(860+1450);Effects.pause(true)}"
    )
    assert all(u["status"] == "dash" and u["x"] > width / 2 for u in state()["mine"]), state()["mine"]
    ev("async()=>{Effects.pause(false);await advanceTime(970);Effects.pause(true)}")
    assert all(u["status"] != "dash" and u["x"] > width / 2 for u in state()["mine"])
    act("skip")
    click(".report summary")
    assert p.locator(".report table").count() == 2
    assert p.locator(".report table").first.locator("tbody tr").count() == 2
    assert "横行夹击" in p.locator(".report").inner_text()
    click(".report summary")
    act("continue")
    act("clear")
    act("confirmClear")
    if not mobile:
        drag(CHICK, "#mine")
    else:
        click(CHICK)
    assert len(state()["mine"]) == 1
    click("#m0")
    act("sell")
    check_budget(budget)

    # 同款的数量、逐只送回与全队撤回。不能靠撤销改变对手机器人。
    enemy = ev("Duel.p.enemy")
    p.select_option("#batch", "10")
    click(CHICK)
    p.select_option("#batch", "5")
    click(CHICK)
    assert ev("Duel.p.team") == [{"id": "chick"}] * 15
    assert state()["gold"] == budget - 15
    assert p.locator(CHICK + " .owned").inner_text() == "×15"
    if mobile:
        click("#m0")
        act("sell")
    else:
        p.locator(CHICK).click(button="right")
    assert state()["gold"] == budget - 14
    assert p.locator(CHICK + " .owned").inner_text() == "×14"
    act("clear")
    act("close")
    assert len(state()["mine"]) == 14
    act("clear")
    act("confirmClear")
    assert state()["gold"] == budget and state()["mine"] == []
    assert ev("Duel.p.enemy") == enemy
    assert p.locator("#fight").is_disabled()

    # 批量购买龙，金币只够买部分时，按实际可买数量扣费。
    p.select_option("#batch", "5")
    click(DRAGON)
    assert ev("Duel.p.team") == [{"id": "dragon"}] * (budget // 24)
    assert state()["gold"] == budget % 24
    click(DRAGON)
    assert state()["gold"] == budget % 24
    p.select_option("#batch", "10")
    click(CHICK)
    assert state()["gold"] == max(0, budget % 24 - 10)
    assert len(state()["mine"]) == budget // 24 + min(10, budget % 24)
    check_view()
    if mobile:
        slots = state()["slots"]
        p.set_viewport_size({"width": height, "height": width})
        check_view()
        assert state()["slots"] == slots
        p.set_viewport_size({"width": width, "height": height})

    act("formation")
    click('[data-unit="0"]')
    target = p.locator("[data-cell]:not(.occupied)").first
    slot = int(target.get_attribute("data-cell"))
    click(f'[data-cell="{slot}"]')
    click("#saveFormation")
    assert state()["slots"][0] == slot
    squad = ev("Duel.p.team")
    gold = state()["gold"]
    click("#fight")
    assert state()["state"] == "battle"
    act("skip")
    p.wait_for_selector("dialog.result")
    act("rematch")
    assert ev("Duel.p.team") == squad and state()["gold"] == gold
    assert state()["formation"] == "custom" and state()["budget"] == budget
    click("#fight")
    act("skip")
    click("dialog [data-action=home]")
    assert state()["state"] == "home"

    p.reload()
    act("story")
    after = ev("Journey.p")
    assert after["album"]["dragon"] is True
    assert "dragon" not in before["album"]
    assert state()["batch"] == 1
    assert {k: v for k, v in after.items() if k != "album"} == {
        k: v for k, v in before.items() if k != "album"
    }

    # 最低、最高自定义预算和预设小额档。500 只同款仍能独立布阵并开战。
    if not mobile:
        click("#back")
        act("versus")
        click('[data-action="budget"][data-index="20"]')
        act("duel")
        check_budget(20)
        click(DRAGON)
        assert state()["gold"] == 20 and not state()["mine"]
        click("#back")
        act("versus")
        custom.fill("1")
        act("duel")
        check_budget(1)
        p.select_option("#batch", "10")
        click(CHICK)
        assert state()["gold"] == 0 and len(state()["mine"]) == 1
        click("#back")
        act("versus")
        custom.fill("500")
        act("duel")
        check_budget(500)
        p.select_option("#batch", "10")
        for _ in range(50):
            click(CHICK)
        assert state()["gold"] == 0
        assert len(set(state()["slots"])) == 500
        assert p.locator("#mine .fighter").count() == 500
        assert p.locator(CHICK + " .owned").inner_text() == "×500"
        act("formation")
        assert p.locator("[data-cell].occupied").count() == 500
        click("#customPlace")
        click("#saveFormation")
        assert state()["formation"] == "custom"
        click("#fight")
        assert state()["state"] == "battle"
        act("skip")
        p.wait_for_selector("dialog.result")
        act("continue")
        assert len(state()["mine"]) == 500
        assert state()["gold"] == 0
    p.close()
    assert not errors, errors
    print("PASS", width, height, "budget", budget, flush=True)


with sync_playwright() as api:
    browser = api.chromium.launch()
    for size in [(1440, 860, 80), (844, 390, 40), (390, 844, 57)]:
        check_modes(browser, *size)
    browser.close()
