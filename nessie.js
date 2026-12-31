"use strict";
/* the Loch Ness Monster: a boss you fight out in open water */
(function (global) {
    "use strict";
    const ROUND = { cap: 'round', join: 'round' };
    const HOME_X = 3200 + (20 - 1) * 3400 + 1700, HOME_Y = 3600;
    // more than twice the health of the last cave boss, and shields on top
    const MAX_HP = 20000, HEARTS = 8;
    const BODY = 0x55e0c4, ACC = 0xff8fa3;
    global.MoceanNessie = function (ctx) {
        const { player, g, label } = ctx;
        let x = HOME_X, y = HOME_Y, vx = 0, vy = 0, face = 1;
        let hp = MAX_HP, hearts = HEARTS, awake = false, dead = false, flash = 0, inv = 0;
        let rest = 120, wind = 0, dash = 0, dx = 0, dy = 0, turn = 0, dieT = 0;
        const DIE = 260;
        let shots = [];
        let disarmed = 0, phase = 0, shield = 0, charges = 0, spiral = 0, spiralA = 0;
        let wave = null;
        let glass = [];
        const hud = document.createElement('div');
        hud.id = 'nessie-hud';
        hud.innerHTML = '<div class="hearts"></div><div class="boss-name">The Loch Ness Monster</div><div class="boss-bar"><div></div></div>';
        document.body.appendChild(hud);
        const heartsEl = hud.querySelector('.hearts'), barEl = hud.querySelector('.boss-bar div');
        const head = () => ({ x: x + 152 * face, y: y - 180 });
        const body = () => ({ x: x - 40 * face, y: y + 8 });
        // does a circle touch her? the body is a long ellipse, the head a circle
        function touches(px, py, r) {
            const b = body(), h = head();
            const ex = (px - b.x) / (250 + r), ey = (py - b.y) / (65 + r);
            return ex * ex + ey * ey < 1 || Math.hypot(px - h.x, py - h.y) < 42 + r || Math.hypot(px - (x + 125 * face), py - (y - 80)) < 25 + r;
        }
        function reset() {
            awake = false;
            hp = MAX_HP;
            hearts = HEARTS;
            shots = [];
            wind = dash = 0;
            rest = 120;
            disarmed = phase = shield = charges = spiral = 0;
            wave = null;
            glass = [];
        }
        function shatter() {
            shield = 0;
            for (let i = 0; i < 70; i++) {
                const a = i / 70 * Math.PI * 2, far = i % 3 ? 1 : 0.6, sp = 3 + Math.random() * 9;
                glass.push({ x: x - 30 * face + Math.cos(a) * 320 * far, y: y - 50 + Math.sin(a) * 190 * far, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, a: Math.random() * 6.3, t: 45 + Math.random() * 35, size: 12 + Math.random() * 22 });
            }
            ctx.popText('SHIELD SHATTERED', 'good');
            ctx.playBlip();
        }
        // pierce: the laser and Ultima break a shield instead of bouncing off it
        function damage(n, pierce = false) {
            if (dead)
                return;
            if (!awake) {
                awake = true;
                ctx.popText('NESSIE WAKES', 'warn');
            }
            if (shield > 0) {
                if (!pierce)
                    return;
                shatter();
            }
            // one huge hit can't skip past a shield
            const floor = MAX_HP * (3 - phase) / 4;
            hp = Math.max(floor, hp - n);
            flash = 6;
            if (hp > floor)
                return;
            if (floor > 0) {
                phase++;
                shield = 360;
                rest = 20;
                ctx.popText(phase === 3 ? 'NESSIE IS FURIOUS' : 'NESSIE RAISES A SHIELD', 'warn');
                return;
            }
            dead = true;
            awake = false;
            shots = [];
            wave = null;
            glass = [];
            shield = spiral = charges = 0;
            dieT = 0;
            wind = dash = 0;
            ctx.burstBubbles(x, y, 60);
            ctx.playBlip();
            ctx.popText('NESSIE DEFEATED', 'good');
            ctx.died?.(x, y, 160);
            ctx.addXP(12000, 'Nessie beaten!');
            ctx.onDefeat();
        }
        function hurt(fromX, fromY, bite = 1) {
            if (inv > 0)
                return;
            inv = 60;
            if (ctx.shielded()) {
                ctx.popText('Blocked!', 'flip');
                return;
            }
            hearts -= bite;
            const a = Math.atan2(player.y - fromY, player.x - fromX);
            player.vx += Math.cos(a) * 10 * bite;
            player.vy += Math.sin(a) * 10 * bite;
            ctx.burstBubbles(player.x, player.y, 10);
            ctx.playBlip();
            if (hearts > 0) {
                ctx.popText('-' + bite + ' \u2665', 'warn');
                return;
            }
            // washed up well clear of her, and she calms down
            player.x = HOME_X - 2200;
            player.y = 900;
            player.vx = player.vy = 0;
            reset();
            x = HOME_X;
            y = HOME_Y;
            ctx.popText('Swept away!', 'warn');
        }
        const spit = (a, sp, seek) => { const h = head(); shots.push({ x: h.x, y: h.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: seek ? 260 : 200, seek }); };
        function lunge() {
            wind = charges > 0 ? 26 : 40;
            const a = Math.atan2(player.y - y, player.x - x);
            dx = Math.cos(a);
            dy = Math.sin(a);
        }
        // six attacks in turn. every broken quarter of her health makes them nastier
        function attack() {
            const h = head(), at = Math.atan2(player.y - h.y, player.x - h.x);
            const kind = turn++ % 6;
            if (kind === 0) {
                const n = 4 + phase;
                for (let i = -n; i <= n; i++)
                    spit(at + i * 0.13, 7.5 + phase * 0.6);
            }
            else if (kind === 1) {
                lunge();
                charges = 1 + phase;
            }
            else if (kind === 2) {
                const n = 18 + phase * 4;
                for (let i = 0; i < n; i++) {
                    spit(at + i * Math.PI * 2 / n, 5.5 + phase * 0.5);
                    spit(at + (i + 0.5) * Math.PI * 2 / n, 3.8 + phase * 0.4);
                }
            }
            else if (kind === 3) {
                const n = 4 + phase * 2;
                for (let i = 0; i < n; i++)
                    spit(at + i * Math.PI * 2 / n, 4, 0.09 + phase * 0.02);
            }
            else if (kind === 4) {
                spiral = 120 + phase * 30;
                spiralA = at;
            }
            else {
                wave = { x, y, r: 80, gap: at + (Math.random() < 0.5 ? 0.9 : -0.9) };
                ctx.popText('TAIL WAVE', 'warn');
            }
            rest = 92 - phase * 15 + (kind === 4 ? 100 : 0);
        }
        function move(dt) {
            if (dash > 0) {
                dash -= dt;
                x += dx * (17 + phase) * dt;
                y += dy * (17 + phase) * dt;
                vx = dx * 4;
                vy = dy * 4;
                if (dash <= 0 && charges > 1) {
                    charges--;
                    lunge();
                }
            }
            else if (wind > 0) {
                wind -= dt;
                vx *= 0.9;
                vy *= 0.9;
                if (wind <= 0)
                    dash = 45;
            }
            else {
                // hang a little way off when fighting, drift home when not
                const tx = awake ? player.x - 420 * (player.x > x ? 1 : -1) : HOME_X + Math.sin(performance.now() * 0.0001) * 700;
                const ty = awake ? player.y + 60 : HOME_Y;
                const d = Math.hypot(tx - x, ty - y), sp = d > 40 ? (awake ? 4.6 + phase * 0.7 : 1.4) : 0;
                const k = 1 - Math.pow(0.96, dt);
                vx += ((tx - x) / (d || 1) * sp - vx) * k;
                vy += ((ty - y) / (d || 1) * sp - vy) * k;
                x += vx * dt;
                y += vy * dt;
            }
            y = Math.max(260, Math.min(ctx.floorY(x) - 160, y));
            const look = awake ? player.x - x : vx;
            if (dash <= 0 && wind <= 0 && Math.abs(look) > 0.4)
                face += ((look > 0 ? 1 : -1) - face) * Math.min(1, 0.08 * dt);
        }
        // she rears up, thrashes, rolls over and sinks, then bursts into light
        function die(dt) {
            const before = dieT;
            dieT += dt;
            const k = Math.min(1, dieT / DIE);
            hud.style.display = 'none';
            label.visible = false;
            const thrash = Math.max(0, 1 - k * 2), sink = Math.max(0, k - 0.3) / 0.7;
            g.visible = true;
            flash = Math.floor(dieT / (5 + 20 * k)) % 2 === 0 && k < 0.75 ? 1 : 0;
            draw(0, true);
            g.pivot.set(x, y);
            g.position.set(x + Math.sin(dieT * 0.4) * 26 * thrash, y + sink * sink * 260 - Math.sin(Math.min(1, k / 0.3) * Math.PI) * 60);
            g.rotation = Math.sin(dieT * 0.22) * 0.35 * thrash + sink * 1.4 * face;
            g.alpha = 1 - Math.max(0, k - 0.75) * 4;
            if (Math.floor(before / 14) !== Math.floor(dieT / 14))
                ctx.burstBubbles(g.position.x + Math.sin(dieT) * 240, g.position.y + Math.cos(dieT * 1.7) * 70, 9);
            // the light of the end, drawn over where she sank
            if (k > 0.75) {
                const q = (k - 0.75) * 4, cy = g.position.y;
                g.alpha = 1;
                g.pivot.set(0, 0);
                g.position.set(0, 0);
                g.rotation = 0;
                g.clear();
                g.lineStyle(0);
                g.beginFill(0xdff6ff, (1 - q) * (1 - q));
                g.drawCircle(x, cy, 80 + q * 260);
                g.endFill();
                for (let i = 0; i < 4; i++) {
                    g.lineStyle(16 * (1 - q) + 1, i % 2 ? 0x55cbd5 : 0xffffff, 1 - q);
                    g.drawCircle(x, cy, 60 + Math.max(0, q - i * 0.12) * 700);
                }
                g.lineStyle(6 * (1 - q) + 1, 0x9be8ff, 1 - q);
                for (let i = 0; i < 18; i++) {
                    const a = i * Math.PI / 9;
                    g.moveTo(x + Math.cos(a) * 90 * q, cy + Math.sin(a) * 90 * q);
                    g.lineTo(x + Math.cos(a) * (90 + q * 520), cy + Math.sin(a) * (90 + q * 520));
                }
            }
            if (k >= 1) {
                dieT = -1;
                g.clear();
                g.visible = false;
                g.alpha = 1;
                g.pivot.set(0, 0);
                g.position.set(0, 0);
                g.rotation = 0;
            }
        }
        function update(dt, playing) {
            if (playing && dead && dieT >= 0) {
                die(dt);
                return;
            }
            if (!playing || dead) {
                g.visible = label.visible = false;
                hud.style.display = 'none';
                return;
            }
            const far = Math.hypot(player.x - x, player.y - y);
            if (inv > 0)
                inv -= dt;
            if (flash > 0)
                flash -= dt;
            if (awake && far > 2600)
                reset();
            if (!awake && !ctx.peaceful() && far < 700 && player.y > 120) {
                awake = true;
                ctx.popText('NESSIE WAKES', 'warn');
            }
            if (disarmed > 0)
                disarmed -= dt;
            else
                move(dt);
            if (awake) {
                rest -= dt;
                if (disarmed <= 0 && rest <= 0 && wind <= 0 && dash <= 0 && !ctx.peaceful())
                    attack();
                if (shield > 0) {
                    shield -= dt;
                    if (shield <= 0)
                        shatter();
                }
                if (spiral > 0) {
                    const before = spiral;
                    spiral -= dt;
                    spiralA += 0.055 * dt;
                    if (Math.floor(before / 6) !== Math.floor(spiral / 6))
                        for (let i = 0; i < 3; i++)
                            spit(spiralA + i * Math.PI * 2 / 3, 5 + phase * 0.4);
                }
                if (wave) {
                    wave.r += (9 + phase) * dt;
                    const d = Math.hypot(player.x - wave.x, player.y - wave.y), a = Math.atan2(player.y - wave.y, player.x - wave.x);
                    if (Math.abs(d - wave.r) < 22 && Math.abs(Math.atan2(Math.sin(a - wave.gap), Math.cos(a - wave.gap))) > 0.5)
                        hurt(wave.x, wave.y);
                    if (wave && wave.r > 1500)
                        wave = null;
                }
                if (disarmed <= 0 && touches(player.x, player.y, 12))
                    hurt(x, y, dash > 0 ? 2 : 1);
            }
            for (const s of shots) {
                if (s.seek && s.life > 90) {
                    const to = Math.atan2(player.y - s.y, player.x - s.x), sp = Math.min(7.5, Math.hypot(s.vx, s.vy) + 0.03 * dt);
                    const a = Math.atan2(s.vy, s.vx), turnBy = Math.max(-s.seek * dt / 3, Math.min(s.seek * dt / 3, Math.atan2(Math.sin(to - a), Math.cos(to - a))));
                    s.vx = Math.cos(a + turnBy) * sp;
                    s.vy = Math.sin(a + turnBy) * sp;
                }
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                s.life -= dt;
                if (Math.hypot(s.x - player.x, s.y - player.y) < 26) {
                    s.life = 0;
                    hurt(s.x, s.y);
                }
                if (!awake)
                    break;
            }
            for (const p of glass) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 0.16 * dt;
                p.a += 0.15 * dt;
                p.t -= dt;
            }
            glass = glass.filter(p => p.t > 0);
            shots = shots.filter(s => s.life > 0 && s.y > 0);
            draw(far);
        }
        function draw(far, dying = false) {
            const now = performance.now(), bob = Math.sin(now * 0.0018) * 10;
            if (!dying) {
                g.visible = far < 3200;
                label.visible = g.visible && !awake;
                hud.style.display = awake ? 'block' : 'none';
            }
            if (awake) {
                const full = '\u2665'.repeat(Math.max(0, hearts)) + '<span>' + '\u2665'.repeat(HEARTS - Math.max(0, hearts)) + '</span>';
                if (heartsEl.innerHTML !== full)
                    heartsEl.innerHTML = full;
                barEl.style.width = Math.max(0, hp / MAX_HP * 100) + '%';
            }
            if (!g.visible)
                return;
            g.clear();
            // drawn like everything else down here: bright rounded outlines
            const f = face, body = flash > 0 ? 0xffffff : BODY, acc = flash > 0 ? 0xffffff : ACC;
            const X = (u) => x + u * f, Y = (v) => y + v + bob;
            const line = (w, color, alpha = 1) => g.lineStyle({ width: w, color, alpha, ...ROUND });
            const to = (u, v) => g.moveTo(X(u), Y(v));
            const lt = (u, v) => g.lineTo(X(u), Y(v));
            const q = (cu, cv, u, v) => g.quadraticCurveTo(X(cu), Y(cv), X(u), Y(v));
            const sw = Math.sin(now * 0.003), tail = Math.sin(now * 0.004) * 22;
            const flipper = (u, v, swing, alpha) => {
                line(7, body, alpha);
                to(u, v);
                q(u - 20 + swing * 25, v + 75, u - 85 + swing * 45, v + 108);
                q(u - 70 + swing * 20, v + 50, u - 48, v + 4);
                line(3, acc, alpha * 0.8);
                to(u - 14, v + 16);
                q(u - 34 + swing * 18, v + 58, u - 66 + swing * 32, v + 86);
            };
            flipper(72, 36, -sw, 0.45);
            flipper(-90, 38, sw, 0.45);
            // back, neck and head in one stroke, then throat and belly
            line(9, body);
            to(-330, 34 + tail);
            q(-235, -4 - tail * 0.4, -150, -30);
            q(-30, -80, 58, -28);
            q(122, -30, 112, -112);
            q(104, -185, 138, -206);
            q(170, -224, 206, -188);
            q(214, -176, 202, -172);
            lt(166, -176);
            const gape = wind > 0 || spiral > 0 ? 22 : 7 + Math.sin(now * 0.005) * 3;
            to(168, -170);
            q(188, -166 + gape, 204, -168 + gape);
            q(190, -148 + gape, 158, -154);
            q(140, -140, 148, -90);
            q(166, 6, 92, 36);
            q(-20, 96, -150, 42);
            q(-240, 24 + tail * 0.4, -330, 34 + tail);
            line(7, body);
            to(-330, 34 + tail);
            q(-370, 8 + tail, -392, -14 + tail * 1.5);
            q(-362, 34 + tail, -392, 80 + tail * 1.5);
            q(-366, 56 + tail, -330, 34 + tail);
            // spines down her back and neck
            line(4, acc);
            for (const [u, v] of [[-205, -14], [-155, -32], [-100, -52], [-45, -55], [10, -44], [100, -68], [96, -110], [99, -150], [112, -186]]) {
                to(u - 12, v + 3);
                lt(u - 17, v - 25);
                lt(u + 9, v - 2);
            }
            line(3, acc, 0.55);
            for (let i = 0; i < 6; i++) {
                to(-130 + i * 36, -2 - (i % 2) * 6);
                q(-112 + i * 36, 22, -126 + i * 36, 46);
            }
            for (let i = 0; i < 5; i++) {
                to(128 + i * 1.5, -62 - i * 20);
                q(140 + i * 1.5, -58 - i * 20, 147, -70 - i * 20);
            }
            line(3, acc);
            for (let i = 0; i < 4; i++) {
                to(174 + i * 7, -174);
                lt(177 + i * 7, -166);
                lt(180 + i * 7, -174);
            }
            to(128, -206);
            q(108, -236, 84, -238);
            line(4, awake ? 0xff5a4a : acc);
            g.drawCircle(X(164), Y(-192), 10);
            g.lineStyle(0);
            g.beginFill(awake ? 0xff5a4a : acc);
            g.drawCircle(X(167), Y(-192), 4);
            g.endFill();
            flipper(40, 46, sw, 1);
            flipper(-122, 42, -sw, 1);
            if (shield > 0) {
                const k = Math.min(1, shield / 30), fl = 0.5 + 0.5 * Math.sin(now * 0.02);
                g.lineStyle(6, 0x9be8ff, (0.5 + 0.3 * fl) * k);
                g.beginFill(0x9be8ff, 0.07 * k);
                g.drawEllipse(x - 30 * f, y - 50, 320, 190);
                g.endFill();
                g.lineStyle(2, 0xffffff, 0.4 * k);
                g.drawEllipse(x - 30 * f, y - 50, 334 + fl * 6, 202 + fl * 6);
            }
            for (const p of glass) {
                const al = Math.min(1, p.t / 20);
                g.lineStyle(1.5, 0xffffff, al);
                g.beginFill(0x9be8ff, al * 0.5);
                g.drawPolygon([p.x + Math.cos(p.a) * p.size, p.y + Math.sin(p.a) * p.size, p.x + Math.cos(p.a + 2.3) * p.size * 0.5, p.y + Math.sin(p.a + 2.3) * p.size * 0.5, p.x + Math.cos(p.a + 3.9) * p.size * 0.35, p.y + Math.sin(p.a + 3.9) * p.size * 0.35]);
                g.endFill();
            }
            if (wave) {
                for (const [w, al] of [[16, 0.25], [5, 0.95]]) {
                    line(w, ACC, al * Math.max(0, 1 - wave.r / 1500));
                    g.moveTo(wave.x + Math.cos(wave.gap + 0.5) * wave.r, wave.y + Math.sin(wave.gap + 0.5) * wave.r);
                    g.arc(wave.x, wave.y, wave.r, wave.gap + 0.5, wave.gap - 0.5 + Math.PI * 2);
                }
            }
            if (wind > 0) {
                line(5, 0xff4a4a, 0.35 + 0.35 * Math.sin(now * 0.03));
                g.moveTo(x, y);
                g.lineTo(x + dx * 760, y + dy * 760);
            }
            for (const s of shots) {
                line(3.5, s.seek ? 0xffd36a : BODY);
                g.drawCircle(s.x, s.y, 13);
                g.lineStyle(0);
                g.beginFill(s.seek ? 0xffd36a : ACC);
                g.drawCircle(s.x, s.y, 5);
                g.endFill();
            }
            g.lineStyle(0);
            label.x = x + 30 * f;
            label.y = y - 260;
        }
        // what the player's attacks need. her hide is thick, so your Strength upgrades count here too
        const deal = (n, pierce = false) => damage(n * 6 * ctx.power(), pierce);
        function hit(px, py, r, dmg, already) {
            if (dead || already.has(g) || !touches(px, py, r))
                return false;
            already.add(g);
            deal(dmg);
            return true;
        }
        // somewhere to aim: whichever of head and body is closer
        function target(px, py, range) {
            if (dead)
                return null;
            const h = head(), b = body();
            const t = Math.hypot(h.x - px, h.y - py) < Math.hypot(b.x - px, b.y - py) ? h : b;
            return Math.hypot(t.x - px, t.y - py) < range ? t : null;
        }
        function beam(px, py, a, len, dmg, pierce = false) {
            if (dead)
                return;
            for (let d = 0; d < len; d += 40)
                if (touches(px + Math.cos(a) * d, py + Math.sin(a) * d, 55)) {
                    deal(dmg, pierce);
                    return;
                }
        }
        function blast(px, py, range, part) {
            if (dead || Math.hypot(x - px, y - py) > range)
                return;
            shots = [];
            wave = null;
            spiral = 0;
            damage(MAX_HP * part * 0.18, true);
        }
        function disarm(px, py, range, frames) {
            if (dead || !target(px, py, range))
                return;
            disarmed = frames;
            shots = [];
            wave = null;
            spiral = charges = wind = dash = 0;
            vx = vy = 0;
            rest = 60;
        }
        const dizzy = () => !dead && disarmed > 0 ? [{ x: head().x, y: head().y - 60 }] : [];
        const near = () => !dead && Math.hypot(player.x - x, player.y - y) < 1100;
        // call her to wherever the player is, alive, whole and already awake
        function summon() {
            reset();
            dead = false;
            dieT = 0;
            flash = 0;
            g.alpha = 1;
            g.rotation = 0;
            g.pivot.set(0, 0);
            g.position.set(0, 0);
            x = player.x + 650;
            y = Math.max(260, Math.min(ctx.floorY(x) - 160, player.y));
            vx = vy = 0;
            face = -1;
            awake = true;
            inv = 60;
            ctx.popText('NESSIE WAKES', 'warn');
            ctx.playBlip();
        }
        return { get max() { return HEARTS; }, summon, update, hit, target, beam, blast, disarm, dizzy, near, get state() { return { x, y, hp, hearts, awake, dead, phase, shield }; } };
    };
})(window);
