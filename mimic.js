"use strict";
/* "You": the last boss. a fish that fights back with everything you have learned */
(function (global) {
    "use strict";
    const TAU = Math.PI * 2;
    global.MoceanMimic = function (ctx) {
        const { player } = ctx;
        let room = { x0: 0, y0: 0, x1: 0, y1: 0 }, queue = [], gap = 0;
        let vx = 0, vy = 0;
        let zones = [], beams = [], deck = [];
        let next = 90, heals = 0, base = 0;
        let dash = 0, dx = 0, dy = 0, slow = 0, pull = 0, dark = 0, burn = 0, hidden = 0, fast = 0, big = 0, stars = 0, stream = 0, sword = 0;
        let tx = 0, ty = 0, boss = null;
        function reset() {
            zones = [];
            beams = [];
            deck = [];
            queue = [];
            gap = 0;
            vx = vy = 0;
            next = 90;
            heals = 0;
            base = 0;
            boss = null;
            dash = slow = pull = dark = burn = hidden = fast = big = stars = stream = sword = 0;
        }
        const rnd = (a, b) => a + Math.random() * (b - a);
        const toPlayer = (b) => Math.atan2(player.y - b.y, player.x - b.x);
        const fan = (b, n, spread, sp, home) => {
            const a = toPlayer(b);
            for (let i = 0; i < n; i++)
                ctx.shoot(b.x, b.y, a + (i - (n - 1) / 2) * spread, sp, home ? { home: true, life: 300 } : undefined);
        };
        const circle = (b, n, sp) => { for (let i = 0; i < n; i++)
            ctx.shoot(b.x, b.y, i * TAU / n + b.ang, sp); };
        const zone = (x, y, r, wait, color, dmg = 1, extra) => zones.push(Object.assign({ x, y, r, wait, live: 14, color, dmg }, extra));
        const beam = (a, wait, live, width, color, dmg = 1, turn = 0) => beams.push({ x: boss.x, y: boss.y, a, wait, live, width, color, dmg, turn });
        const lunge = (b, frames) => { const a = toPlayer(b); dx = Math.cos(a); dy = Math.sin(a); dash = frames; b.state = 'charge'; };
        const blink = (b, A) => {
            ctx.burstBubbles(b.x, b.y, 14);
            const a = Math.random() * TAU;
            b.x = Math.max(A.x0, Math.min(A.x1, player.x + Math.cos(a) * 240));
            b.y = Math.max(A.y0, Math.min(A.y1, player.y + Math.sin(a) * 240));
            ctx.burstBubbles(b.x, b.y, 14);
        };
        // his version of each of your powers
        const MOVES = {
            shapeshift: () => { big = 300; },
            dash: b => lunge(b, 22),
            glow: () => { zone(player.x, player.y, 140, 50, 0xfff6c0); },
            shield: b => { b.shieldT = 150; },
            wings: b => lunge(b, 34),
            rapid: b => { stream = 90; fan(b, 1, 0, 4.2); },
            triple: b => fan(b, 3, 0.25, 3.6),
            quad: b => fan(b, 4, 0.22, 3.6),
            octa: b => circle(b, 8, 3.4),
            heal: b => { if (heals < 5) {
                heals++;
                b.hp = Math.min(b.max, b.hp + b.max * 0.06);
                ctx.burstBubbles(b.x, b.y, 30);
            }
            else
                circle(b, 12, 3); },
            magnet: () => { pull = 150; },
            camo: () => { hidden = 200; },
            ink: () => { dark = 260; },
            whirl: () => { pull = 200; zone(player.x, player.y, 110, 90, 0x7a9bff); },
            chain: b => { for (let i = -1; i <= 1; i++)
                beam(toPlayer(b) + i * 0.4, 36, 10, 10, 0xffe14d); },
            pierce: b => fan(b, 5, 0.09, 5.2),
            sonar: b => { zone(player.x, player.y, 90, 34, 0x58ffd8); fan(b, 1, 0, 5.5); },
            ripple: () => { slow = 240; },
            riptide: b => { circle(b, 22, 2.6); const a = toPlayer(b); player.vx += Math.cos(a) * 14; player.vy += Math.sin(a) * 14; },
            ghost: (b, A) => blink(b, A),
            cannon: b => { beam(toPlayer(b), 45, 12, 36, 0xffffff, 2); },
            tsunami: (_b, A) => { const gap = rnd(0, 6) | 0; for (let i = 0; i < 8; i++)
                if (i !== gap && i !== gap + 1)
                    for (let y = A.y0; y <= A.y1; y += 120)
                        zone(A.x0 + (A.x1 - A.x0) * (i + 0.5) / 8, y, 58, 75, 0x55cfff); },
            surge: b => { fast = 260; lunge(b, 18); },
            nova: b => zone(b.x, b.y, 230, 55, 0xffffff, 2),
            flame: b => { fan(b, 1, 0, 4.5, true); zone(player.x, player.y, 70, 50, 0xff713b, 1, { follow: true }); burn = 100; },
            decoy: (b, A) => { blink(b, A); circle(b, 6, 2.4); },
            freeze: () => zone(player.x, player.y, 150, 55, 0xbfe9ff, 1, { live: 2 }),
            boomerang: b => { fan(b, 2, 0.6, 3.4, true); slow = 70; },
            leech: b => { beam(toPlayer(b), 40, 10, 14, 0xff4a6a); b.hp = Math.min(b.max, b.hp + b.max * 0.008); },
            mine: (_b, A) => { for (let i = 0; i < 7; i++)
                zone(rnd(A.x0, A.x1), rnd(A.y0, A.y1), 70, 90 + i * 8, 0xff4a4a); },
            stars: () => { stars = 360; },
            seekers: b => fan(b, 5, 0.7, 2.6, true),
            shrink: () => { slow = 150; ctx.popText('You feel small', 'warn'); },
            anchor: () => zone(player.x, player.y, 100, 45, 0x9aa8b8, 2),
            beam: b => beam(toPlayer(b) - 0.5, 40, 70, 46, 0xfff6c0, 1, 1.0 / 70),
            shoot: b => fan(b, 2, 0.12, 4),
            warp: (b, A) => { blink(b, A); fan(b, 3, 0.3, 3.4); },
            grapple: b => { beam(toPlayer(b), 26, 6, 8, 0x5fd17a); lunge(b, 26); },
            starfall: () => { for (let i = 0; i < 7; i++)
                zone(player.x + rnd(-200, 200), player.y + rnd(-160, 160), 62, 40 + i * 9, 0xffe28a); },
            laser: b => beam(toPlayer(b), 70, 60, 120, 0xff3b9b, 2, (Math.random() < 0.5 ? 1 : -1) * 0.008),
            ultima: () => { zone(Math.max(room.x0 + 60, Math.min(room.x1 - 60, player.x + rnd(-200, 200))), Math.max(room.y0 + 60, Math.min(room.y1 - 60, player.y + rnd(-160, 160))), 130, 120, 0xffd36a, 3, { safe: true }); },
            orb: b => circle(b, 5, 3),
            sword: b => { sword = 150; lunge(b, 24); },
            missiles: b => fan(b, 7, 0.38, 3, true),
            breath: b => { stream = 130; beam(toPlayer(b), 30, 60, 30, 0x55cbd5); },
            duck: () => zone(player.x, player.y, 180, 75, 0xffd42a, 2),
            disco: b => { for (let i = 0; i < 8; i++)
                beam(i * TAU / 8, 55, 90, 16, [0xff5ad1, 0xffd36a, 0x5affc8, 0x6ab8ff][i % 4], 1, 0.007); b.shieldT = 0; },
            hammer: b => { zone(b.x, b.y, 200, 50, 0xc77dff); ctx.lock(180); ctx.popText('Your powers are jammed!', 'warn'); }
        };
        function step(b, A, dt, stunned = false) {
            boss = b;
            room = A;
            base = ctx.size();
            const angry = b.hp < b.max / 2;
            const tick = (v) => Math.max(0, v - dt);
            dash = tick(dash);
            slow = tick(slow);
            pull = tick(pull);
            dark = tick(dark);
            hidden = tick(hidden);
            fast = tick(fast);
            big = tick(big);
            stars = tick(stars);
            sword = tick(sword);
            b.r = base * (big > 0 ? 1.6 : 1);
            // he swims like you: speeding up, coasting, darting away when crowded
            if (!stunned) {
                if (dash > 0) {
                    vx = dx * 13;
                    vy = dy * 13;
                }
                else {
                    b.state = 'rest';
                    const t = performance.now() * 0.0012;
                    tx = player.x + Math.cos(t) * 220;
                    ty = player.y + Math.sin(t * 1.3) * 170;
                    const d = Math.hypot(tx - b.x, ty - b.y) || 1, accel = (angry ? 0.75 : 0.55) * (fast > 0 ? 1.6 : 1);
                    vx += (tx - b.x) / d * accel * dt;
                    vy += (ty - b.y) / d * accel * dt;
                    const near = Math.hypot(b.x - player.x, b.y - player.y);
                    if (near < 90 && near > 0) {
                        vx += (b.x - player.x) / near * 1.4 * dt;
                        vy += (b.y - player.y) / near * 1.4 * dt;
                    }
                    const drag = Math.pow(0.93, dt);
                    vx *= drag;
                    vy *= drag;
                }
                b.x += vx * dt;
                b.y += vy * dt;
            }
            if (b.x < A.x0 || b.x > A.x1)
                vx = -vx * 0.5;
            if (b.y < A.y0 || b.y > A.y1)
                vy = -vy * 0.5;
            b.x = Math.max(A.x0, Math.min(A.x1, b.x));
            b.y = Math.max(A.y0, Math.min(A.y1, b.y));
            b.ang = toPlayer(b);
            if (stream > 0) {
                const before = stream;
                stream = tick(stream);
                if (Math.floor(before / 9) !== Math.floor(stream / 9))
                    ctx.shoot(b.x, b.y, b.ang + rnd(-0.14, 0.14), 4.4);
            }
            if (!stunned && sword > 0 && Math.hypot(player.x - b.x, player.y - b.y) < 125)
                ctx.hurt(b.x, b.y, 2);
            if (stars > 0)
                for (let i = 0; i < 4; i++) {
                    const a = stars * 0.06 + i * TAU / 4;
                    if (Math.hypot(player.x - b.x - Math.cos(a) * 110, player.y - b.y - Math.sin(a) * 110) < 26)
                        ctx.hurt(b.x, b.y, 1);
                }
            if (slow > 0) {
                const k = Math.pow(0.9, dt);
                player.vx *= k;
                player.vy *= k;
            }
            if (pull > 0) {
                const a = toPlayer(b) + Math.PI;
                player.vx += Math.cos(a) * 0.28 * dt;
                player.vy += Math.sin(a) * 0.28 * dt;
            }
            if (burn > 0) {
                burn = tick(burn);
                if (burn <= 0)
                    ctx.hurt(player.x, player.y, 1);
            }
            for (const z of zones) {
                if (z.wait > 0) {
                    z.wait -= dt;
                    if (z.follow) {
                        z.x += (player.x - z.x) * 0.03 * dt;
                        z.y += (player.y - z.y) * 0.03 * dt;
                    }
                    continue;
                }
                z.live -= dt;
                // a safe circle hurts you only if you are OUTSIDE it
                const inside = Math.hypot(player.x - z.x, player.y - z.y) < z.r;
                if (!z.hit && inside !== !!z.safe) {
                    z.hit = true;
                    ctx.hurt(z.x, z.y, z.dmg);
                }
            }
            zones = zones.filter(z => z.wait > 0 || z.live > 0);
            for (const l of beams) {
                if (l.wait > 0) {
                    l.wait -= dt;
                    continue;
                }
                l.live -= dt;
                l.a += l.turn * dt;
                const ux = Math.cos(l.a), uy = Math.sin(l.a), px = player.x - l.x, py = player.y - l.y;
                if (px * ux + py * uy > 0 && Math.abs(px * uy - py * ux) < l.width / 2 + 8)
                    ctx.hurt(l.x, l.y, l.dmg);
            }
            beams = beams.filter(l => l.wait > 0 || l.live > 0);
            if (stunned)
                return;
            next -= dt;
            if (next <= 0) {
                // two of your powers in a row, three when he is losing
                for (let n = angry ? 3 : 2; n > 0; n--) {
                    if (!deck.length) {
                        deck = ctx.abilities().filter(a => MOVES[a.id]);
                        for (let i = deck.length - 1; i > 0; i--) {
                            const k = Math.floor(Math.random() * (i + 1));
                            [deck[i], deck[k]] = [deck[k], deck[i]];
                        }
                    }
                    queue.push(deck.pop() || { id: 'shoot', name: 'Bubble Shot' });
                }
                next = angry ? 60 : 80;
                gap = 0;
            }
            gap -= dt;
            if (queue.length && gap <= 0) {
                const move = queue.shift();
                ctx.popText('You used ' + move.name, 'flip');
                MOVES[move.id](b, A);
                fan(b, 3, 0.2, 4.6);
                ctx.playBlip();
                gap = 16;
            }
        }
        function draw(g) {
            const b = boss;
            if (!b)
                return;
            const now = performance.now();
            for (const z of zones) {
                const hot = z.wait <= 0;
                if (z.safe) {
                    g.lineStyle(5, 0x7dff9e, 0.95);
                    g.beginFill(0x7dff9e, 0.18);
                    g.drawCircle(z.x, z.y, z.r);
                    g.endFill();
                    if (hot) {
                        g.lineStyle(900, z.color, 0.55);
                        g.drawCircle(z.x, z.y, z.r + 450);
                    }
                    else {
                        g.lineStyle(2, z.color, 0.5);
                        g.drawCircle(z.x, z.y, z.r + 30 + z.wait * 3);
                    }
                }
                else {
                    g.lineStyle(3, z.color, 0.9);
                    g.beginFill(z.color, hot ? 0.75 : 0.1 + 0.06 * Math.sin(now * 0.02));
                    g.drawCircle(z.x, z.y, z.r);
                    g.endFill();
                }
            }
            for (const l of beams) {
                const x = l.x + Math.cos(l.a) * 1400, y = l.y + Math.sin(l.a) * 1400;
                if (l.wait > 0) {
                    g.lineStyle(2, l.color, 0.6);
                    g.moveTo(l.x, l.y);
                    g.lineTo(x, y);
                }
                else
                    for (const [w, color, al] of [[l.width, l.color, 0.6], [l.width * 0.35, 0xffffff, 0.95]]) {
                        g.lineStyle(w, color, al);
                        g.moveTo(l.x, l.y);
                        g.lineTo(x, y);
                    }
            }
            if (stars > 0) {
                g.lineStyle(2, 0xffffff, 0.9);
                for (let i = 0; i < 4; i++) {
                    const a = stars * 0.06 + i * TAU / 4, pts = [];
                    for (let k = 0; k < 10; k++) {
                        const c = k * Math.PI / 5 + a, r = k % 2 ? 8 : 20;
                        pts.push(b.x + Math.cos(a) * 110 + Math.cos(c) * r, b.y + Math.sin(a) * 110 + Math.sin(c) * r);
                    }
                    g.beginFill(0xff8a5a);
                    g.drawPolygon(pts);
                    g.endFill();
                }
            }
            if (sword > 0) {
                const cut = Math.floor(sword / 14), side = cut % 2 ? 1 : -1, a = b.ang + side * 1.7;
                const c = Math.cos(a), sn = Math.sin(a), P = (u, v) => [b.x + c * u - sn * v, b.y + sn * u + c * v];
                const al = (sword % 14) / 14;
                g.lineStyle(6 * al, 0xcfe8ff, al);
                g.moveTo(b.x + Math.cos(b.ang - side * 1.7) * 118, b.y + Math.sin(b.ang - side * 1.7) * 118);
                g.arc(b.x, b.y, 118, b.ang - side * 1.7, a, side < 0);
                g.lineStyle(2, 0xbdfff0, 1);
                g.beginFill(0xbdfff0, 0.55);
                g.moveTo(...P(44, 0));
                g.quadraticCurveTo(...P(85, -15), ...P(125, 0));
                g.quadraticCurveTo(...P(85, 15), ...P(44, 0));
                g.endFill();
                g.lineStyle(3, 0xff9d5c, 1);
                g.moveTo(...P(26, 0));
                g.lineTo(...P(44, 0));
                g.moveTo(...P(40, -12));
                g.lineTo(...P(40, 12));
            }
            if (dark > 0) {
                g.lineStyle(1400, 0x04040a, Math.min(0.92, dark / 40));
                g.drawCircle(player.x, player.y, 860);
            }
            g.lineStyle(0);
        }
        return { step, draw, reset, get hidden() { return hidden > 0; }, get big() { return big > 0; } };
    };
})(window);
