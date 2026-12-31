"use strict";
/* Tide Majic: six very silly, very strong spells */
(function (global) {
    "use strict";
    const TAU = Math.PI * 2;
    const SWING = 14;
    // the hammer: wind up, land, and five seconds of seeing stars
    const RAISE = 18, BONK = 34, REACH = 900, DAZE = 300;
    global.MoceanMajic = function (ctx) {
        const { player, keys, cave } = ctx;
        const g = new PIXI.Graphics();
        ctx.world.addChild(g);
        let rest = null;
        let sword = 0, swing = 0, swingA = 0, side = 1;
        let breath = 0, breathTick = 0, disco = 0, discoTick = 0;
        let missiles = [];
        let booms = [];
        let puffs = [];
        let duck = null;
        let hammer = 0, face = 1, daze = 0;
        let wasCave = false;
        const nearest = (x, y, range) => ctx.inCave() ? cave.nearest(x, y, range) : ctx.boss.target(x, y, range);
        // one blow. guardians and cave bosses in a cave, Nessie outside (her own number, her hide is tougher)
        function strike(x, y, r, inCaveDmg, seaDmg, seen) {
            inCaveDmg *= 4;
            seaDmg *= 4;
            return ctx.inCave() ? cave.hit(x, y, r, inCaveDmg, seen) : ctx.boss.hit(x, y, r, seaDmg, seen);
        }
        const solid = (x, y) => ctx.inCave() ? cave.wall(x, y) : y > ctx.floorY(x);
        function slash() {
            if (sword <= 0 || swing > 0)
                return;
            swing = SWING;
            side = -side;
            swingA = ctx.aim(player.displayAngle);
            rest = swingA + side * 1.7;
            const seen = new Set();
            for (const d of [40, 100])
                strike(player.x + Math.cos(swingA) * d, player.y + Math.sin(swingA) * d, 70, 80, 40, seen);
            ctx.playBlip();
        }
        function use(id) {
            const a = ctx.aim(player.displayAngle);
            if (id === 'sword') {
                sword = 600;
                rest = null;
                swing = 0;
                ctx.popText('SPACE to slash!', 'good');
            }
            else if (id === 'missiles') {
                for (let i = 0; i < 7; i++) {
                    const spread = a + (i - 3) * 0.38;
                    missiles.push({ x: player.x, y: player.y, vx: Math.cos(spread) * 7, vy: Math.sin(spread) * 7, life: 200 });
                }
            }
            else if (id === 'breath') {
                breath = 200;
            }
            else if (id === 'duck') {
                const at = nearest(player.x, player.y, 800) || { x: player.x + Math.cos(a) * 260, y: player.y + Math.sin(a) * 260 };
                duck = { x: at.x, y: at.y - 620, to: at.y, vy: 4, squash: 0 };
            }
            else if (id === 'disco') {
                disco = 420;
                cave.protect(60);
                ctx.popText('DANCE!', 'flip');
            }
            else if (id === 'hammer') {
                hammer = BONK;
                face = Math.cos(a) < 0 ? -1 : 1;
                cave.protect(RAISE + 10);
            }
            else
                return false;
            return true;
        }
        function boom(x, y) {
            booms.push({ x, y, r: 130, t: 22 });
            strike(x, y, 120, 25, 18, new Set());
            ctx.burstBubbles(x, y, 16);
        }
        function update(dt) {
            const inCave = ctx.inCave();
            if (inCave !== wasCave) {
                wasCave = inCave;
                missiles = [];
                booms = [];
                puffs = [];
                duck = null;
                breath = disco = hammer = daze = 0;
            }
            if (sword > 0) {
                sword -= dt;
                if (keys.space)
                    slash();
            }
            if (swing > 0)
                swing -= dt;
            for (const m of missiles) {
                m.life -= dt;
                const t = m.life < 188 ? nearest(m.x, m.y, 900) : null;
                if (t) {
                    const d = Math.hypot(t.x - m.x, t.y - m.y) || 1, k = 1 - Math.pow(0.88, dt);
                    m.vx += ((t.x - m.x) / d * 15 - m.vx) * k;
                    m.vy += ((t.y - m.y) / d * 15 - m.vy) * k;
                }
                m.x += m.vx * dt;
                m.y += m.vy * dt;
                if (Math.random() < 0.6)
                    puffs.push({ x: m.x, y: m.y, vx: 0, vy: -0.3, r: 4 + Math.random() * 4, t: 18 });
                if ((t && Math.hypot(t.x - m.x, t.y - m.y) < 45) || solid(m.x, m.y) || m.life <= 0) {
                    m.life = 0;
                    boom(m.x, m.y);
                }
            }
            missiles = missiles.filter(m => m.life > 0);
            if (breath > 0) {
                breath -= dt;
                breathTick -= dt;
                const a = ctx.aim(player.displayAngle);
                for (let i = 0; i < 3; i++) {
                    const off = a + (Math.random() - 0.5) * 0.5, sp = 11 + Math.random() * 7;
                    puffs.push({ x: player.x + Math.cos(a) * 26, y: player.y + Math.sin(a) * 26, vx: Math.cos(off) * sp, vy: Math.sin(off) * sp, r: 5 + Math.random() * 9, t: 30, water: true });
                }
                if (breathTick <= 0) {
                    breathTick = 6;
                    const seen = new Set();
                    for (const d of [70, 180, 300, 420])
                        strike(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, 30 + d * 0.2, 8, 5, seen);
                }
            }
            if (duck) {
                if (duck.squash > 0) {
                    duck.squash -= dt;
                    if (duck.squash <= 0)
                        duck = null;
                }
                else {
                    duck.vy += 1.1 * dt;
                    duck.y += duck.vy * dt;
                    if (duck.y >= duck.to) {
                        duck.y = duck.to;
                        duck.squash = 40;
                        strike(duck.x, duck.y, 210, 150, 90, new Set());
                        if (inCave)
                            cave.stun(duck.x, duck.y, 260, 150);
                        booms.push({ x: duck.x, y: duck.y, r: 300, t: 22 });
                        ctx.burstBubbles(duck.x, duck.y, 40);
                        ctx.popText('SQUEAK!', 'good');
                        ctx.playBlip();
                    }
                }
            }
            if (disco > 0) {
                disco -= dt;
                discoTick -= dt;
                if (discoTick <= 0) {
                    discoTick = 12;
                    if (inCave)
                        cave.stun(player.x, player.y, 480, 30);
                    const seen = new Set();
                    for (let i = 0; i < 8; i++)
                        for (const d of [110, 250, 390]) {
                            const a = spin() + i * TAU / 8;
                            strike(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, 45, 10, 6, seen);
                        }
                }
            }
            if (daze > 0)
                daze -= dt;
            if (hammer > 0) {
                const before = hammer;
                hammer -= dt;
                if (before > BONK - RAISE && hammer <= BONK - RAISE) {
                    const x = player.x + face * 120, y = player.y + 30;
                    // bonk first, then tidy up whatever the bonk set off
                    strike(x, y, 190, 30, 20, new Set());
                    (inCave ? cave : ctx.boss).disarm(player.x, player.y, REACH, DAZE);
                    daze = DAZE;
                    booms.push({ x, y, r: REACH * 0.6, t: 22 });
                    ctx.burstBubbles(x, y, 30);
                    ctx.popText('BONK!', 'good');
                    ctx.playBlip();
                }
            }
            for (const p of puffs) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= Math.pow(0.97, dt);
                p.vy *= Math.pow(0.97, dt);
                p.t -= dt;
            }
            puffs = puffs.filter(p => p.t > 0);
            for (const b of booms)
                b.t -= dt;
            booms = booms.filter(b => b.t > 0);
            draw();
        }
        const spin = () => performance.now() * 0.0022;
        /* drawn the way the fish are: rounded outlines, see-through fills, leaf fins with a pale midline */
        const pen = (width, color, alpha = 1) => g.lineStyle({ width, color, alpha, cap: 'round', join: 'round' });
        const place = (x, y, a, sx = 1, sy = 1) => {
            const c = Math.cos(a), s = Math.sin(a);
            return (u, v) => [x + c * u * sx - s * v * sy, y + s * u * sx + c * v * sy];
        };
        // start point, then quadratic curves as [cu, cv, u, v]
        function shape(P, start, curves, color, width = 2.5, fill = 0.18, al = 1) {
            pen(width, color, al);
            g.beginFill(color, fill * al);
            g.moveTo(...P(start[0], start[1]));
            for (const [cu, cv, u, v] of curves)
                g.quadraticCurveTo(...P(cu, cv), ...P(u, v));
            g.endFill();
        }
        function leaf(P, u0, v0, u1, v1, w, color, al = 1) {
            const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, d = Math.hypot(u1 - u0, v1 - v0) || 1;
            const nu = -(v1 - v0) / d * w, nv = (u1 - u0) / d * w;
            shape(P, [u0, v0], [[mu + nu, mv + nv, u1, v1], [mu - nu, mv - nv, u0, v0]], color, 2, 0.55, al);
            pen(1.2, 0xffffff, 0.4 * al);
            g.moveTo(...P(u0, v0));
            g.lineTo(...P(u1, v1));
        }
        // same look as the bubbles in the sea
        function bubble(x, y, r, al, color = 0xcfe8ff) {
            pen(1.5, color, 0.7 * al);
            g.drawCircle(x, y, r);
            pen(1.2, 0xffffff, al);
            g.moveTo(x + Math.cos(Math.PI * 1.05) * r * 0.55, y + Math.sin(Math.PI * 1.05) * r * 0.55);
            g.arc(x, y, r * 0.55, Math.PI * 1.05, Math.PI * 1.5);
        }
        function ring(x, y, r, width, color, al) {
            pen(width, color, al);
            g.drawCircle(x, y, r);
        }
        function draw() {
            g.clear();
            const now = performance.now();
            if (disco > 0) {
                const colors = [0xff8fa3, 0xffd45e, 0x7fe8d4, 0x9ec8ff], bx = player.x, by = player.y - 90;
                for (let i = 0; i < 8; i++) {
                    const a = spin() + i * TAU / 8, c = colors[(i + Math.floor(now / 240)) % 4];
                    g.lineStyle(0);
                    g.beginFill(c, 0.07);
                    g.drawPolygon([bx, by, player.x + Math.cos(a - 0.09) * 440, player.y + Math.sin(a - 0.09) * 440, player.x + Math.cos(a + 0.09) * 440, player.y + Math.sin(a + 0.09) * 440]);
                    g.endFill();
                    for (const d of [170, 290, 400])
                        bubble(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, 3 + (i + d) % 4, 0.8, c);
                }
                pen(1.5, 0xcfd8e0, 0.6);
                g.moveTo(bx, by - 55);
                g.lineTo(bx, by - 22);
                pen(2.5, 0xcfd8e0);
                g.beginFill(0xcfd8e0, 0.15);
                g.drawCircle(bx, by, 22);
                g.endFill();
                pen(1.2, 0xffffff, 0.4);
                for (const v of [-10, 0, 10]) {
                    const h = Math.sqrt(22 * 22 - v * v);
                    g.moveTo(bx - h, by + v);
                    g.quadraticCurveTo(bx, by + v + 6, bx + h, by + v);
                }
                for (let i = 0; i < 3; i++) {
                    const u = Math.cos(now * 0.002 + i * Math.PI / 3) * 22;
                    g.moveTo(bx, by - 22);
                    g.quadraticCurveTo(bx + u * 1.9, by, bx, by + 22);
                }
            }
            for (const p of puffs) {
                const al = Math.min(1, p.t / 14);
                if (p.water) {
                    // a current of thin streaks and bubbles
                    pen(2, 0x9be8ff, al * 0.55);
                    g.moveTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5);
                    g.quadraticCurveTo(p.x - p.vx + p.r * 0.3, p.y - p.vy - p.r * 0.3, p.x, p.y);
                    if (p.r > 9)
                        bubble(p.x, p.y, p.r * 0.6, al);
                }
                else
                    bubble(p.x, p.y, p.r * 0.7, al * 0.8);
            }
            // outlined rockets: coral nose, leaf tail fins, a flickering flame
            for (const m of missiles) {
                const P = place(m.x, m.y, Math.atan2(m.vy, m.vx)), f = 8 + Math.random() * 9;
                shape(P, [-14, -4], [[-20, -5, -14 - f - 6, 0], [-20, 5, -14, 4], [-12, 0, -14, -4]], 0xffd45e, 1.5, 0.8);
                leaf(P, -5, -5, -18, -13, 4, 0xff9d5c);
                leaf(P, -5, 5, -18, 13, 4, 0xff9d5c);
                shape(P, [-14, -6], [[-2, -7, 9, -6], [9, 0, 9, 6], [-2, 7, -14, 6], [-14, 0, -14, -6]], 0xcfd8e0, 2.2, 0.35);
                shape(P, [9, -6], [[19, -5, 23, 0], [19, 5, 9, 6], [9, 0, 9, -6]], 0xff6b35, 2.2, 0.75);
                pen(2, 0xff8fa3);
                g.moveTo(...P(-6, -6));
                g.lineTo(...P(-6, 6));
            }
            for (const b of booms) {
                const k = 1 - b.t / 22, al = 1 - k;
                ring(b.x, b.y, b.r * (0.35 + k * 0.7), 3 * al + 1, 0xcfe8ff, al * 0.8);
                ring(b.x, b.y, b.r * (0.2 + k * 0.6), 1.5, 0x9be8ff, al * 0.6);
                for (let i = 0; i < 9; i++) {
                    const a = i * TAU / 9 + b.r, d = b.r * (0.3 + k * (0.6 + (i % 3) * 0.2));
                    bubble(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d - k * 25, 3 + (i % 3) * 2, al);
                }
            }
            if (sword > 0) {
                // a long sharp fin on a little coral hilt
                const a = rest === null ? ctx.aim(player.displayAngle) - 1.2 : rest;
                const P = place(player.x, player.y, a);
                // the cut itself is instant; only its streak lingers
                if (swing > 0) {
                    const al = swing / SWING, from = swingA - side * 1.7;
                    for (const [r, w, k] of [[118, 6, 0.9], [98, 2, 0.5]]) {
                        pen(w * al, 0xcfe8ff, k * al);
                        g.moveTo(player.x + Math.cos(from) * r, player.y + Math.sin(from) * r);
                        g.arc(player.x, player.y, r, from, a, side < 0);
                    }
                }
                leaf(P, 44, 0, 125, 0, 15, 0xbdfff0);
                pen(3, 0xffd194);
                g.moveTo(...P(26, 0));
                g.lineTo(...P(42, 0));
                shape(P, [38, -13], [[50, 0, 38, 13], [44, 0, 38, -13]], 0xff9d5c, 2.5, 0.55);
                bubble(...P(21, 0), 4.5, 1, 0xffd194);
            }
            if (duck) {
                const sq = duck.squash > 0 ? Math.sin(Math.min(1, (40 - duck.squash) / 10) * Math.PI / 2) * 0.4 * Math.min(1, duck.squash / 10) : 0;
                const al = duck.squash > 0 ? Math.min(1, duck.squash / 10) : 1;
                const P = place(duck.x, duck.y + 90 * sq, 0, 1 + sq, 1 - sq);
                const near = Math.max(0, 1 - (duck.to - duck.y) / 620);
                g.lineStyle(0);
                g.beginFill(0x000000, 0.16 * near * al);
                g.drawEllipse(duck.x, duck.to + 92, 50 + near * 90, 6 + near * 8);
                g.endFill();
                // one outline for the whole bird, like the other creatures
                shape(P, [30, -45], [[0, -75, 15, -110], [40, -160, 95, -135], [118, -122, 118, -95], [118, -65, 95, -45],
                    [150, -15, 120, 45], [90, 100, -20, 92], [-130, 90, -135, 20], [-175, -20, -180, -60], [-130, -35, -90, -30], [-30, -15, 30, -45]], 0xffd45e, 8, 0.22, al);
                shape(P, [116, -108], [[165, -105, 178, -88], [150, -74, 114, -76], [126, -92, 116, -108]], 0xff9d5c, 6, 0.6, al);
                leaf(P, 45, 15, -90, 5, 42, 0xfff0bd, al);
                bubble(...P(82, -108), 10, al, 0xffffff);
                g.lineStyle(0);
                g.beginFill(0xffffff, al);
                g.drawCircle(...P(85, -108), 5);
                g.endFill();
            }
            if (hammer > 0) {
                // a driftwood mallet with a shell for a head
                const t = Math.min(1, (BONK - hammer) / RAISE), a = -Math.PI * 0.75 + t * t * Math.PI * 0.95;
                // mirrored when swinging to the left
                const Q = (u, v) => { const [x, y] = place(0, 0, a)(u, v); return [player.x + face * x, player.y + y]; };
                pen(5, 0xc79a6b);
                g.moveTo(...Q(14, 0));
                g.quadraticCurveTo(...Q(70, 6), ...Q(132, 0));
                shape(Q, [130, -55], [[162, -76, 192, -55], [204, 0, 192, 55], [162, 76, 130, 55], [118, 0, 130, -55]], 0xff8fa3, 4, 0.25);
                pen(1.5, 0xffd6df, 0.7);
                for (const v of [-42, -14, 14, 42]) {
                    g.moveTo(...Q(126, v * 0.6));
                    g.quadraticCurveTo(...Q(162, v * 1.25), ...Q(194, v));
                }
            }
            if (daze > 0) {
                for (const s of (ctx.inCave() ? cave : ctx.boss).dizzy()) {
                    for (let i = 0; i < 3; i++) {
                        const a = now * 0.006 + i * TAU / 3, P = place(s.x + Math.cos(a) * 26, s.y + Math.sin(a) * 8, a);
                        pen(2, 0xffd45e);
                        for (let k = 0; k < 5; k++) {
                            g.moveTo(...P(0, 0));
                            g.lineTo(...P(Math.cos(k * TAU / 5) * 8, Math.sin(k * TAU / 5) * 8));
                        }
                    }
                }
            }
            g.lineStyle(0);
        }
        return { use, update, slash, armed: () => sword > 0 };
    };
})(window);
