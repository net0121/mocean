"use strict";
/* one cast animation for every power. drawn around the player, over the sea or the cave */
(function (global) {
    "use strict";
    const TAU = Math.PI * 2;
    const at = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
    const line = (g, w, col, al, x0, y0, x1, y1) => { g.lineStyle(w, col, al); g.moveTo(x0, y0); g.lineTo(x1, y1); };
    const ring = (g, x, y, r, w, col, al) => { g.lineStyle(w, col, al); g.drawCircle(x, y, Math.max(1, r)); };
    const dot = (g, x, y, r, col, al) => { g.lineStyle(0); g.beginFill(col, al); g.drawCircle(x, y, Math.max(0.5, r)); g.endFill(); };
    function poly(g, x, y, r, sides, turn, inner = 1) {
        const pts = [], n = inner === 1 ? sides : sides * 2;
        for (let i = 0; i < n; i++)
            pts.push(...at(x, y, turn + i * TAU / n, i % 2 && inner !== 1 ? r * inner : r));
        g.drawPolygon(pts);
    }
    function arc(g, x, y, r, from, to, w, col, al) {
        g.lineStyle(w, col, al);
        const p = at(x, y, from, r);
        g.moveTo(p[0], p[1]);
        for (let i = 1; i <= 16; i++) {
            const q = at(x, y, from + (to - from) * i / 16, r);
            g.lineTo(q[0], q[1]);
        }
    }
    const each = (n, fn) => { for (let i = 0; i < n; i++)
        fn(i, i / n); };
    // bubbles fanning out in n directions, for the shooting upgrades
    const volley = (ways, col) => (g, x, y, a, k) => {
        for (const w of ways)
            each(4, i => { const t = k * 1.4 - i * 0.13; if (t > 0 && t < 1)
                dot(g, ...at(x, y, a + w, 25 + t * 150), 9 - i * 1.5, col, 1 - t); });
    };
    // name: how many frames it lasts, and how to draw it
    const ANIMS = {
        shapeshift: [36, (g, x, y, _a, k) => { each(14, (i, f) => dot(g, ...at(x, y, f * TAU + k * 5, 70 * (1 - k) + 12), 7 * (1 - k) + 2, i % 2 ? 0xffd194 : 0x9be8ff, 1 - k)); ring(g, x, y, k * 80, 6 * (1 - k), 0xffffff, 1 - k); }],
        dash: [20, (g, x, y, a, k) => { each(9, i => { const s = (i - 4) * 9, [bx, by] = at(x, y, a + Math.PI / 2, s), [hx, hy] = at(bx, by, a + Math.PI, 30 + k * 60); line(g, 3, 0xffffff, 1 - k, hx, hy, ...at(hx, hy, a + Math.PI, 70 * (1 - k))); }); }],
        glow: [40, (g, x, y, _a, k) => { each(12, (_i, f) => line(g, 3, 0xbff4ff, 1 - k, ...at(x, y, f * TAU, 30 + k * 40), ...at(x, y, f * TAU, 50 + k * 120))); dot(g, x, y, 60 * k + 20, 0x9be8ff, 0.3 * (1 - k)); }],
        shield: [34, (g, x, y, _a, k) => { each(8, (_i, f) => { const [px, py] = at(x, y, f * TAU + k, 46 + 90 * (1 - k) * (1 - k)); g.lineStyle(3, 0xcff6ff, k < 0.8 ? 1 : (1 - k) * 5); g.beginFill(0x9be8ff, 0.2 * (1 - k)); poly(g, px, py, 17, 6, f * TAU); g.endFill(); }); }],
        wings: [40, (g, x, y, _a, k) => { for (const s of [-1, 1])
                each(5, i => { const lift = Math.sin(k * Math.PI * 3) * 22; line(g, 5 - i * 0.6, 0xffffff, 1 - k, x + s * 14, y, x + s * (40 + i * 17), y - 34 - lift + i * 13); }); }],
        rapid: [30, (g, x, y, a, k) => { each(12, (i, f) => { const t = (k * 3 + f) % 1; dot(g, ...at(x, y, a + Math.sin(i * 7) * 0.2, 20 + t * 170), 5, 0xcff6ff, (1 - t) * (1 - k * 0.5)); }); arc(g, x, y, 40, a + k * 14, a + k * 14 + 4, 4, 0x9be8ff, 1 - k); }],
        triple: [32, volley([-0.45, 0, 0.45], 0x9be8ff)],
        quad: [32, volley([-0.6, -0.2, 0.2, 0.6], 0xb6ff9b)],
        octa: [36, volley([0, 1, 2, 3, 4, 5, 6, 7].map(i => i * TAU / 8), 0xffc9f0)],
        heal: [55, (g, x, y, _a, k) => { each(10, (i, f) => { const t = (k * 1.5 + f) % 1, px = x + Math.sin(i * 12.9) * 60, py = y + 50 - t * 130, s = 8 * (1 - t) + 3, al = (1 - t) * (1 - k * k); g.lineStyle(0); g.beginFill(0x7dff9e, al); g.drawRect(px - s, py - s / 3, s * 2, s / 1.5); g.drawRect(px - s / 3, py - s, s / 1.5, s * 2); g.endFill(); }); ring(g, x, y, 90 * (1 - k), 4, 0x7dff9e, k); }],
        magnet: [45, (g, x, y, _a, k) => { each(4, (_i, f) => { const t = (k * 2 + f) % 1; for (const s of [0, Math.PI])
                arc(g, x, y, 170 * (1 - t) + 20, s - 0.8, s + 0.8, 4, s ? 0xff6b7a : 0x6ab8ff, t * (1 - k)); }); }],
        camo: [45, (g, x, y, _a, k) => { each(26, (i, f) => { const r = 10 + 80 * k * (0.5 + Math.abs(Math.sin(i * 5)) * 0.5), [px, py] = at(x, y, f * TAU * 3, r), s = 8 * (1 - k); g.lineStyle(0); g.beginFill(i % 2 ? 0x3f7a52 : 0x8a7a4a, 1 - k); g.drawRect(px - s / 2, py - s / 2, s, s); g.endFill(); }); }],
        ink: [45, (g, x, y, _a, k) => { each(11, (i, f) => dot(g, ...at(x, y, f * TAU + Math.sin(i * 3), k * 190), 40 * (1 - k) + 6, 0x140a24, 0.85 * (1 - k))); each(20, (i, f) => dot(g, ...at(x, y, f * TAU * 1.6, k * 250 * (0.6 + Math.abs(Math.sin(i)))), 4 * (1 - k), 0x8a6aff, 1 - k)); }],
        whirl: [40, (g, x, y, a, k) => { const [cx, cy] = at(x, y, a, 240); each(5, (_i, f) => arc(g, cx, cy, 170 * (1 - k) + 14 + f * 40, f * TAU + k * 12, f * TAU + k * 12 + 2.4, 5, 0xcff6ff, 1 - k * 0.5)); }],
        chain: [24, (g, x, y, _a, k) => { each(9, (i, f) => { let [px, py] = at(x, y, f * TAU + k, 18); g.lineStyle(3, 0xfff36a, 1 - k); g.moveTo(px, py); for (let j = 1; j <= 3; j++) {
                [px, py] = at(x, y, f * TAU + k + Math.sin(i * 9 + j * 4 + k * 30) * 0.3, 18 + j * (16 + 20 * k));
                g.lineTo(px, py);
            } }); }],
        pierce: [32, (g, x, y, a, k) => { each(3, i => { const d = 30 + k * 190 - i * 30; if (d < 20)
                return; const tip = at(x, y, a, d + 34); g.lineStyle(0); g.beginFill(0xffd36a, (1 - k) * (1 - i * 0.25)); g.drawPolygon([...tip, ...at(x, y, a + 0.28, d - 12), ...at(x, y, a, d + 4), ...at(x, y, a - 0.28, d - 12)]); g.endFill(); }); }],
        sonar: [70, (g, x, y, _a, k) => { const sweep = k * TAU * 2; each(14, (_i, f) => line(g, 3, 0x7dffb0, (1 - f) * (1 - k), x, y, ...at(x, y, sweep - f * 1.2, 320))); each(3, (_i, f) => ring(g, x, y, ((k * 1.6 + f) % 1) * 520, 2, 0x7dffb0, (1 - k) * 0.8)); }],
        ripple: [60, (g, x, y, _a, k) => { const r = 70 + 40 * k; g.lineStyle(3, 0xdff6ff, 1 - k); g.drawCircle(x, y, r); each(12, (_i, f) => line(g, 3, 0xdff6ff, 1 - k, ...at(x, y, f * TAU, r - 10), ...at(x, y, f * TAU, r))); line(g, 5, 0x9be8ff, 1 - k, x, y, ...at(x, y, -k * TAU * 3, r * 0.75)); line(g, 3, 0x9be8ff, 1 - k, x, y, ...at(x, y, -k * TAU, r * 0.5)); }],
        riptide: [30, (g, x, y, _a, k) => { each(10, (_i, f) => { const from = f * TAU + k * 3; arc(g, x, y, 30 + k * 340, from, from + 0.45, 12 * (1 - k) + 2, 0x55cbff, 1 - k); arc(g, x, y, 20 + k * 280, from + 0.3, from + 0.6, 4, 0xffffff, 1 - k); }); }],
        ghost: [45, (g, x, y, _a, k) => { each(4, (i, f) => { const t = (k + f) % 1, px = x + Math.sin(t * 9 + i * 2) * 34, py = y - t * 90; dot(g, px, py, 16 * (1 - t), 0xd9e8ff, 0.5 * (1 - k)); dot(g, px - 5, py - 3, 2.5 * (1 - t), 0x14213a, 1 - k); dot(g, px + 5, py - 3, 2.5 * (1 - t), 0x14213a, 1 - k); }); }],
        cannon: [30, (g, x, y, a, k) => { const [mx, my] = at(x, y, a, 34); dot(g, mx, my, 46 * (1 - k), 0xffffff, 0.9 * (1 - k)); ring(g, mx, my, 20 + k * 90, 9 * (1 - k), 0xcff6ff, 1 - k); each(10, (i, f) => dot(g, ...at(mx, my, a + (f - 0.5) * 2.2, k * 130 * (0.6 + Math.abs(Math.sin(i * 4)))), 6 * (1 - k), 0x9be8ff, 1 - k)); }],
        tsunami: [70, (g, x, y, _a, k) => { for (const s of [-1, 1]) {
                const front = x + s * k * 900;
                for (let j = 0; j < 3; j++) {
                    g.lineStyle(14 - j * 4, [0x2a7fd0, 0x55cbff, 0xffffff][j], (1 - k) * 0.9);
                    g.moveTo(front - s * j * 26, y - 330);
                    for (let d = -300; d <= 300; d += 30)
                        g.lineTo(front - s * j * 26 + s * Math.sin(d * 0.03 + k * 20) * 24 - s * d * d * 0.0006, y + d);
                }
            } }],
        surge: [36, (g, x, y, a, k) => { each(16, (i, f) => { const t = (k * 2 + f) % 1, [px, py] = at(x, y, a + Math.PI + Math.sin(i * 7) * 0.5, 20 + t * 120); dot(g, px, py, 9 * (1 - t), i % 3 ? 0xffb03a : 0xfff06a, (1 - t) * (1 - k * 0.6)); }); arc(g, x, y, 46, a - 1.1, a + 1.1, 6, 0xffd36a, 1 - k); }],
        nova: [36, (g, x, y, _a, k) => { dot(g, x, y, 90 * (1 - k), 0xffffff, 1 - k); g.lineStyle(0); g.beginFill(0xfff2b0, 0.55 * (1 - k)); poly(g, x, y, 60 + k * 500, 14, k * 1.2, 0.45); g.endFill(); ring(g, x, y, k * 520, 8 * (1 - k), 0xffffff, 1 - k); }],
        flame: [22, (g, x, y, a, k) => { const [mx, my] = at(x, y, a, 30); each(7, (i, f) => line(g, 3, i % 2 ? 0xfff06a : 0xff8a2a, 1 - k, mx, my, ...at(mx, my, f * TAU + Math.sin(i + k * 20), 16 + 40 * k))); }],
        decoy: [34, (g, x, y, a, k) => { const [tx, ty] = at(x, y, a, 220 * k); dot(g, tx, ty - Math.sin(k * Math.PI) * 70, 9, 0xff8a6a, 1); each(8, (_i, f) => dot(g, ...at(tx, ty, f * TAU, 46 * k), 4 * k * (1 - k) * 3, 0xff9bd2, 1 - k)); }],
        freeze: [50, (g, x, y, _a, k) => { const r = Math.min(1, k * 2.2) * 360, al = k < 0.6 ? 1 : (1 - k) * 2.5; each(12, (_i, f) => { const t = f * TAU, [ex, ey] = at(x, y, t, r); line(g, 4, 0xdff6ff, al, x, y, ex, ey); for (const b of [0.45, 0.7]) {
                const [bx, by] = at(x, y, t, r * b);
                for (const s of [-0.7, 0.7])
                    line(g, 2.5, 0x9be8ff, al, bx, by, ...at(bx, by, t + s, 34));
            } }); }],
        boomerang: [24, (g, x, y, a, k) => { each(3, i => { const from = a - 1.6 + k * 3.2 - i * 0.35; arc(g, x, y, 38 + i * 6, from, from + 1.2, 7 - i * 2, 0xffe2c2, (1 - k) * (1 - i * 0.25)); }); }],
        leech: [28, (g, x, y, _a, k) => { each(2, (_i, f) => { const r = 60 * (1 - k) + 8; for (const s of [-1, 1])
                arc(g, x, y, r + f * 14, s * Math.PI / 2 - 0.9, s * Math.PI / 2 + 0.9, 4, 0xff5a7a, 1 - k * 0.5); }); each(6, (_i, f) => { const [px, py] = at(x, y, f * TAU, 60 * (1 - k) + 8); g.lineStyle(0); g.beginFill(0xffffff, 1 - k * 0.5); g.drawPolygon([...at(px, py, f * TAU + 1.6, 5), ...at(px, py, f * TAU - 1.6, 5), ...at(px, py, f * TAU + Math.PI, 14)]); g.endFill(); }); }],
        mine: [30, (g, x, y, _a, k) => { ring(g, x, y, 80 * (1 - k) + 12, 3, 0xff4a4a, k); each(4, (_i, f) => line(g, 4, 0xff4a4a, 1 - k * 0.5, ...at(x, y, f * TAU, 90 * (1 - k) + 22), ...at(x, y, f * TAU, 90 * (1 - k) + 44))); }],
        stars: [40, (g, x, y, _a, k) => { each(12, (i, f) => { g.lineStyle(0); g.beginFill(i % 2 ? 0xffa04d : 0xffe28a, 1 - k); poly(g, ...at(x, y, f * TAU + k * 3, 20 + k * 120), 11 * (1 - k) + 3, 5, k * 9 + i, 0.45); g.endFill(); }); }],
        seekers: [34, (g, x, y, a, k) => { each(9, (i, f) => { const [px, py] = at(x, y, a + (f - 0.45) * 2.6, 20 + k * 150 + Math.sin(k * 18 + i) * 10); line(g, 3, 0x7fe8d4, 1 - k, px, py, ...at(px, py, a + Math.PI, 22)); dot(g, px, py, 5 * (1 - k) + 1, 0xdff6ff, 1 - k); }); }],
        shrink: [45, (g, x, y, _a, k) => { each(3, (_i, f) => { const t = (k * 1.4 + f) % 1, r = 420 * (1 - t) + 20; g.lineStyle(3, 0xd59bff, t * (1 - k * 0.6)); poly(g, x, y, r, 4, t * 4); }); each(8, (_i, f) => line(g, 4, 0xffffff, 1 - k, ...at(x, y, f * TAU, 200 * (1 - k) + 40), ...at(x, y, f * TAU, 170 * (1 - k) + 20))); }],
        anchor: [30, (g, x, y, a, k) => { const [tx, ty] = at(x, y, a, 60); each(7, (i, f) => ring(g, tx + Math.sin(i + k * 10) * 4, ty - 130 * (1 - f) + k * 40, 7, 3, 0x9aa8b8, (1 - k) * f + 0.2 * (1 - k))); }],
        beam: [30, (g, x, y, _a, k) => { g.lineStyle(4, 0xffe9a8, 1 - k); g.drawRoundedRect(x - 18, y - 74, 36, 42, 8); arc(g, x, y - 74, 12, Math.PI, TAU, 3, 0xffe9a8, 1 - k); dot(g, x, y - 53, 9 + k * 46, 0xffd36a, 0.8 * (1 - k)); }],
        shoot: [10, (g, x, y, a, k) => { const [mx, my] = at(x, y, a, 28); ring(g, mx, my, 6 + k * 20, 3 * (1 - k), 0xcff6ff, 1 - k); }],
        warp: [30, (g, x, y, a, k) => { const from = at(x, y, a + Math.PI, 260); for (const [px, py, r] of [[...from, 60 * (1 - k)], [x, y, 70 * k]]) {
                each(3, (_i, f) => arc(g, px, py, r * (0.4 + f * 0.8) + 4, f * TAU + k * 11, f * TAU + k * 11 + 2.6, 5 * (1 - k) + 1, 0xc7a4ff, 1 - k));
            } line(g, 10 * (1 - k), 0xe2c7ff, 0.6 * (1 - k), from[0], from[1], x, y); }],
        grapple: [24, (g, x, y, a, k) => { each(7, (i, f) => { const [px, py] = at(x, y, a + Math.PI + (f - 0.45) * 2.4, 24 + k * 80); g.lineStyle(0); g.beginFill(i % 2 ? 0x5fd17a : 0x9bffb0, 1 - k); g.drawEllipse(px, py, 9, 4); g.endFill(); }); }],
        starfall: [45, (g, x, y, _a, k) => { each(14, (i, f) => { const t = (k * 1.8 + f) % 1, px = x + Math.sin(i * 11) * 220 + t * 50, py = y - 340 + t * 240; line(g, 2.5, 0xffe28a, (1 - t) * (1 - k), px, py, px - 14, py - 56); }); }],
        orb: [32, (g, x, y, _a, k) => { each(4, (i, f) => ring(g, x, y, k * 110 + i * 11, 4 * (1 - k) + 1, [0xff7ad9, 0xffd36a, 0x7dff9e, 0x7ac8ff][i], 1 - k)); each(8, (_i, f) => dot(g, ...at(x, y, f * TAU - k * 6, 130 * (1 - k)), 6 * k * (1 - k) * 3, 0xffffff, 1)); }],
        laser: [34, (g, x, y, a, k) => { const [mx, my] = at(x, y, a, 26); each(16, (i, f) => { const r = 150 * (1 - (k * 1.5 + Math.abs(Math.sin(i * 3))) % 1); line(g, 3, i % 2 ? 0xff7a9a : 0xffffff, 1 - k, ...at(mx, my, f * TAU, r + 6), ...at(mx, my, f * TAU, r + 30)); }); ring(g, mx, my, 70 * (1 - k), 6, 0xff3b9b, 1 - k); }]
    };
    global.MoceanAnim = function (ctx) {
        const g = new PIXI.Graphics();
        ctx.world.addChild(g);
        let live = [];
        function play(id) {
            if (!ANIMS[id])
                return;
            live = live.filter(e => e.id !== id);
            live.push({ id, t: 0, a: ctx.player.displayAngle });
        }
        function update(dt) {
            g.clear();
            for (const e of live) {
                const [life, draw] = ANIMS[e.id];
                e.t += dt;
                if (e.t < life)
                    draw(g, ctx.player.x, ctx.player.y, e.a, e.t / life);
            }
            g.lineStyle(0);
            live = live.filter(e => e.t < ANIMS[e.id][0]);
        }
        return { play, update, clear: () => { live = []; g.clear(); }, names: Object.keys(ANIMS) };
    };
})(window);
