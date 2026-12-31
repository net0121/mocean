"use strict";
/* the Ultima sidequest: Ultima, then Ultira, then Ultiga */
(function (global) {
    "use strict";
    const KEY = 'mocean.ultima.v2';
    const NAMES = ['Ultima', 'Ultima', 'Ultira', 'Ultiga'];
    // each step opens only after a cave, then wants seven shards flung across the whole ocean
    const NEEDS = [18, 30, 35];
    // the third step also takes beating Nessie
    const SHARDS = [
        [[-7000, 7400], [9500, 700], [21000, 7600], [34000, 300], [47000, 7300], [58000, 1100], [80000, 7700]],
        [[-12000, 500], [15500, 7750], [40500, 7600], [52000, 250], [76000, 400], [95000, 7700], [116000, 5200]]
    ];
    const NESSIE = [69300, 3600];
    global.MoceanQuest = function (ctx) {
        const { player, world, app } = ctx;
        let save = { tier: 0, got: [], nessie: false, met: false };
        try {
            const s = JSON.parse(localStorage.getItem(KEY) || 'null');
            if (s && s.tier >= 0 && s.tier <= 3 && Array.isArray(s.got))
                save = { tier: s.tier | 0, got: s.got, nessie: !!s.nessie, met: !!s.met || s.tier > 0 || s.got.length > 0 };
        }
        catch (err) { }
        const persist = () => { try {
            localStorage.setItem(KEY, JSON.stringify(save));
        }
        catch (err) { } };
        const g = new PIXI.Graphics();
        world.addChild(g);
        const line = document.createElement('div');
        line.id = 'quest-line';
        document.getElementById('hud').appendChild(line);
        const arrow = document.createElement('div');
        arrow.id = 'quest-compass';
        arrow.innerHTML = '<div>\u25B2</div><span></span>';
        document.body.appendChild(arrow);
        const tip = arrow.children[0], dist = arrow.children[1];
        const open = () => ctx.cleared(NEEDS[save.tier]);
        const spots = () => save.met && save.tier < 2 && open()
            ? SHARDS[save.tier].map(([x, y], i) => ({ x, y: Math.min(y, ctx.floorY(x) - 150), i })).filter(s => !save.got.includes(s.i))
            : [];
        function text() {
            if (!save.met || save.tier >= 3)
                return '';
            const goal = !open() ? `clear cave ${NEEDS[save.tier]}${save.tier === 2 && !save.nessie ? ' and defeat Nessie' : ''}`
                : save.tier === 2 ? 'defeat Nessie' : `star shards ${save.got.length}/${SHARDS[save.tier].length}`;
            return `\u2726 ${NAMES[save.tier + 1]}: ${goal}`;
        }
        function learn() {
            save.tier++;
            save.got = [];
            persist();
            ctx.popText(NAMES[save.tier].toUpperCase() + ' LEARNED \u00B7 press \'', 'good');
            ctx.playBlip();
            ctx.burstBubbles(player.x, player.y, 40);
        }
        function nessieDown() {
            save.nessie = true;
            persist();
        }
        /* the Tide Sage: turns up somewhere close, and you have to find it yourself */
        let sage = null, nextRoll = 0;
        const box = document.createElement('div');
        box.id = 'sage-box';
        box.hidden = true;
        box.innerHTML = '<b>Tide Sage</b><p></p>';
        document.body.appendChild(box);
        let spokeAt = 0;
        function tideSage(playing, now) {
            box.hidden = !playing || !sage || !spokeAt;
            if (!playing || (save.met && !sage))
                return;
            if (sage && Math.hypot(sage.x - player.x, sage.y - player.y) > 2500) {
                sage = null;
                spokeAt = 0;
                box.hidden = true;
            }
            if (!sage) {
                if (!nextRoll)
                    nextRoll = now + 8000;
                if (now < nextRoll || player.y < 150)
                    return;
                nextRoll = now + 1000;
                if (Math.random() > 0.06)
                    return; // a small chance every second
                const x = player.x + (Math.random() < 0.5 ? -1 : 1) * (550 + Math.random() * 450);
                const y = Math.max(200, Math.min(ctx.floorY(x) - 140, player.y + (Math.random() - 0.5) * 500));
                sage = { x, y };
                ctx.popText('Something wise stirs nearby\u2026', 'flip');
                return;
            }
            const x = sage.x, y = sage.y + Math.sin(now * 0.0017) * 10;
            // an old jellyfish with a long beard and a star on its brow
            g.lineStyle({ width: 3, color: 0xc7a4ff, cap: 'round', join: 'round' });
            g.beginFill(0xc7a4ff, 0.2);
            g.moveTo(x - 36, y);
            g.quadraticCurveTo(x - 34, y - 48, x, y - 50);
            g.quadraticCurveTo(x + 34, y - 48, x + 36, y);
            g.quadraticCurveTo(x, y - 10, x - 36, y);
            g.endFill();
            for (let i = -3; i <= 3; i++) {
                const w = Math.sin(now * 0.003 + i) * 7, len = 62 - Math.abs(i) * 9;
                g.lineStyle({ width: 2, color: Math.abs(i) < 2 ? 0xf0e2ff : 0xc7a4ff, alpha: 0.85, cap: 'round' });
                g.moveTo(x + i * 9, y - 5);
                g.quadraticCurveTo(x + i * 9 + w, y + len * 0.5, x + i * 6 - w, y + len);
            }
            g.lineStyle(2, 0xf0e2ff);
            for (const s of [-1, 1]) {
                g.moveTo(x + s * 6, y - 22);
                g.quadraticCurveTo(x + s * 13, y - 17, x + s * 20, y - 22);
                g.moveTo(x + s * 5, y - 31);
                g.lineTo(x + s * 22, y - 29);
            }
            const r = 7 + Math.sin(now * 0.005) * 2;
            g.moveTo(x, y - 40 - r);
            g.lineTo(x, y - 40 + r);
            g.moveTo(x - r, y - 40);
            g.lineTo(x + r, y - 40);
            for (let i = 0; i < 4; i++) {
                const k = (now * 0.00025 + i / 4) % 1;
                g.lineStyle(1.5, 0xe4d4ff, 1 - k);
                g.drawCircle(x + Math.sin(k * 9 + i) * 16, y - 55 - k * 150, 3 + k * 4);
            }
            if (!spokeAt && Math.hypot(x - player.x, y - player.y) < 90) {
                save.met = true;
                persist();
                spokeAt = now;
                ctx.playBlip();
                ctx.burstBubbles(x, y, 30);
            }
            if (!spokeAt)
                return;
            const lines = save.tier > 0 ? ['Ah, you already carry Ultima.', 'There is little more I can teach you.']
                : ['Seek Ultima, little one.', 'First, clear the eighteenth cave.', 'Then gather seven star shards from across the ocean.'];
            const n = Math.floor((now - spokeAt) / 3500);
            if (n >= lines.length) {
                ctx.burstBubbles(x, y, 30);
                sage = null;
                spokeAt = 0;
                box.hidden = true;
                return;
            }
            const p = box.lastChild;
            if (p.textContent !== lines[n])
                p.textContent = lines[n];
            box.hidden = false;
            // above her head, but never off the screen
            const half = box.offsetWidth / 2 + 8;
            box.style.left = Math.max(half, Math.min(app.screen.width - half, world.x + x)) + 'px';
            box.style.top = Math.max(box.offsetHeight + 8, world.y + y - 80) + 'px';
        }
        // the dev command: put her right beside the player, met before or not
        function summonSage() {
            spokeAt = 0;
            sage = { x: player.x + 240, y: Math.max(200, Math.min(ctx.floorY(player.x + 240) - 140, player.y)) };
        }
        function update(playing) {
            if (playing && save.tier === 2 && save.nessie && open())
                learn();
            const t = playing ? text() : '';
            if (line.textContent !== t)
                line.textContent = t;
            g.clear();
            let near = null, best = Infinity;
            const now = performance.now();
            tideSage(playing, now);
            if (playing) {
                for (const s of spots()) {
                    const d = Math.hypot(s.x - player.x, s.y - player.y);
                    if (d < 70) {
                        save.got.push(s.i);
                        persist();
                        ctx.popText(`Star shard ${save.got.length}/7`, 'good');
                        ctx.playBlip();
                        ctx.burstBubbles(s.x, s.y, 20);
                        if (save.got.length >= SHARDS[save.tier].length) {
                            learn();
                            break;
                        }
                        continue;
                    }
                    if (d < best) {
                        best = d;
                        near = s;
                    }
                    const pts = [], r = 26 + Math.sin(now * 0.005 + s.i) * 4;
                    for (let i = 0; i < 8; i++) {
                        const a = i * Math.PI / 4 + now * 0.001, k = i % 2 ? r * 0.35 : r;
                        pts.push(s.x + Math.cos(a) * k, s.y + Math.sin(a) * k);
                    }
                    g.beginFill(0xc7a4ff, 0.2);
                    g.drawCircle(s.x, s.y, r + 16);
                    g.endFill();
                    g.beginFill(0xf0e2ff);
                    g.drawPolygon(pts);
                    g.endFill();
                }
                if (save.tier === 2 && !save.nessie)
                    near = { x: NESSIE[0], y: NESSIE[1] };
            }
            // an arrow at the edge of the screen while the next goal is out of view
            const W = app.screen.width, H = app.screen.height;
            const dx = near ? near.x - player.x : 0, dy = near ? near.y - player.y : 0;
            if (!near || (Math.abs(dx) < W / 2 - 60 && Math.abs(dy) < H / 2 - 60)) {
                arrow.style.display = 'none';
                return;
            }
            const k = Math.min((W / 2 - 46) / Math.max(Math.abs(dx), 1), (H / 2 - 120) / Math.max(Math.abs(dy), 1));
            arrow.style.display = 'block';
            arrow.style.left = (W / 2 + dx * k) + 'px';
            arrow.style.top = (H / 2 + dy * k) + 'px';
            tip.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)`;
            dist.textContent = Math.round(Math.hypot(dx, dy) / 8) + ' m';
        }
        function reset() { save = { tier: 0, got: [], nessie: false, met: false }; sage = null; spokeAt = 0; box.hidden = true; persist(); }
        function max() { save = { tier: 3, got: [], nessie: true, met: true }; persist(); }
        return { summonSage, update, nessieDown, reset, max, status: () => !save.met ? 'Nothing yet. Someone nearby might know something.' : text() || 'Ultiga learned.', get tier() { return save.tier; } };
    };
})(window);
