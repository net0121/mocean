"use strict";
/* level-up powers, and the optional PvP that uses them */
(function (global) {
    "use strict";
    const MAX_HP = 10;
    const LOOKS = {
        bubble: { color: 0xcff6ff, r: 9, dmg: 1, life: 55 },
        star: { color: 0xffe28a, r: 14, dmg: 2, life: 80 },
        orb: { color: 0xff7ad9, r: 13, dmg: 2, life: 420 }
    };
    global.MoceanPowers = function (ctx) {
        const { player, world, app, net, cave } = ctx;
        let shots = [];
        let hook = null;
        let hp = MAX_HP, calm = 0, grace = 0, wasCave = false;
        let laser = null;
        const LASER_LEN = 2600;
        let ultima = null; // counts down the charge, then the flash
        const CHARGE = 70, FLASH = 50;
        // part: how much of a boss's health it takes
        const ULTIMA = [
            { range: 1600, part: 0.6, pvp: 600, dmg: 4, color: 0x65e6ff, heal: false },
            { range: 2600, part: 0.85, pvp: 900, dmg: 6, color: 0xc77dff, heal: true },
            { range: 4200, part: 1, pvp: 1300, dmg: 9, color: 0xffd36a, heal: true }
        ];
        const flashEl = document.createElement('div');
        flashEl.id = 'ultima-flash';
        document.body.appendChild(flashEl);
        // where the mouse is, or the fingers on the water. the latest finger does the aiming
        let mouse = null;
        const fingers = new Map();
        const onWater = (e) => e.target === app.view || e.target.id === 'touch-area';
        const track = (e) => {
            const at = { x: e.clientX, y: e.clientY };
            if (e.pointerType !== 'touch')
                mouse = at;
            else if (fingers.has(e.pointerId) || (e.type === 'pointerdown' && onWater(e))) {
                fingers.set(e.pointerId, at);
                mouse = null;
            }
        };
        const lift = (e) => { fingers.delete(e.pointerId); };
        window.addEventListener('pointerdown', track, true);
        window.addEventListener('pointermove', track, true);
        window.addEventListener('pointerup', lift, true);
        window.addEventListener('pointercancel', lift, true);
        function aimAt(fallback) {
            const p = Array.from(fingers.values()).pop() || mouse;
            if (!p)
                return fallback;
            const r = app.view.getBoundingClientRect();
            const x = (p.x - r.left) * app.screen.width / r.width - world.x, y = (p.y - r.top) * app.screen.height / r.height - world.y;
            return Math.atan2(y - player.y, x - player.x);
        }
        const g = new PIXI.Graphics();
        world.addChild(g);
        const panel = document.createElement('div');
        panel.id = 'pvp-panel';
        panel.innerHTML = '<button type="button" id="pvp-button"></button><span id="pvp-hearts"></span>';
        document.body.appendChild(panel);
        const button = panel.querySelector('#pvp-button');
        const hearts = panel.querySelector('#pvp-hearts');
        // no switching off in the middle of getting beaten up
        function toggle(on) {
            if (!on && net.pvp() && calm > 0) {
                ctx.print('You can leave PvP a few seconds after the last hit.', 'err');
                return;
            }
            if (!net.setPvp(on)) {
                ctx.print('PvP needs a multiplayer connection.', 'err');
                return;
            }
            hp = MAX_HP;
            grace = on ? 180 : 0;
            ctx.print(on ? 'PvP on.' : 'PvP off.', 'ok');
        }
        button.addEventListener('click', () => { button.blur(); toggle(!net.pvp()); });
        const open = (x, y) => ctx.inCave() ? !cave.wall(x, y) : y < ctx.floorY(x) - 24;
        const gap = (a, x, y) => Math.hypot(a.x - x, a.y - y);
        function nearest(x, y, range) {
            if (ctx.inCave())
                return cave.nearest(x, y, range);
            let best = ctx.boss.target(x, y, range), bd = best ? gap(best, x, y) : range;
            for (const f of net.foes()) {
                const d = gap(f, x, y);
                if (d < bd) {
                    bd = d;
                    best = f;
                }
            }
            return best;
        }
        function launch(kind, x, y, vx, vy) {
            shots.push({ x, y, vx, vy, life: LOOKS[kind].life, kind, mine: true, already: new Set() });
            if (net.pvp() && !ctx.inCave())
                net.shot(x, y, vx, vy, kind);
        }
        // farthest open spot (or first target) along the way you are facing
        function reach(range, a = player.displayAngle) {
            let x = player.x, y = player.y;
            for (let d = 20; d <= range; d += 20) {
                const nx = player.x + Math.cos(a) * d, ny = player.y + Math.sin(a) * d;
                if (!open(nx, ny))
                    break;
                x = nx;
                y = ny;
                if (nearest(x, y, 40))
                    break;
            }
            return { x, y };
        }
        function use(id) {
            const a = player.displayAngle;
            if (id === 'shoot') {
                // nudge the aim onto someone already close to where you are facing
                let aim = a;
                // bubbles always find the Loch Ness Monster when she is in reach
                const beast = ctx.inCave() ? null : ctx.boss.target(player.x, player.y, 700);
                if (beast)
                    aim = Math.atan2(beast.y - player.y, beast.x - player.x);
                const f = beast ? null : nearest(player.x, player.y, 520);
                if (f) {
                    const to = Math.atan2(f.y - player.y, f.x - player.x);
                    if (Math.abs(Math.atan2(Math.sin(to - a), Math.cos(to - a))) < 0.6)
                        aim = to;
                }
                launch('bubble', player.x + Math.cos(aim) * 24, player.y + Math.sin(aim) * 24, Math.cos(aim) * 13, Math.sin(aim) * 13);
            }
            else if (id === 'warp') {
                const to = reach(280);
                ctx.burstBubbles(player.x, player.y, 14);
                player.x = to.x;
                player.y = to.y;
                ctx.burstBubbles(to.x, to.y, 14);
            }
            else if (id === 'grapple') {
                const aim = aimAt(a), to = reach(900, aim);
                hook = { x: to.x, y: to.y, t: 50, age: 0, grabs: !!nearest(to.x, to.y, 70) };
                player.angle = player.displayAngle = aim;
                cave.protect(40);
            }
            else if (id === 'starfall') {
                const mark = nearest(player.x, player.y, 520) || reach(300);
                for (let i = 0; i < 7; i++) {
                    const off = (i - 3) * 34;
                    launch('star', mark.x + off - 90 - i * 8, mark.y - 380 - (i % 3) * 60, 3.2, 12);
                }
            }
            else if (id === 'laser') {
                laser = { t: 360, tick: 0, pvpTick: 0, ghost: 0, a: aimAt(a) };
            }
            else if (id === 'ultima') {
                ultima = { t: CHARGE + FLASH, tier: Math.max(1, ctx.ultimaTier()) };
                cave.protect(CHARGE + FLASH);
            }
            else if (id === 'orb') {
                launch('orb', player.x, player.y, Math.cos(a) * 9, Math.sin(a) * 9);
            }
            else
                return false;
            return true;
        }
        // someone else's shot: draw it, their game decides whether it hit
        function ghostShot(x, y, vx, vy, kind) {
            if (!LOOKS[kind] || shots.length > 120)
                return;
            shots.push({ x, y, vx, vy, life: LOOKS[kind].life, kind, mine: false, already: new Set() });
        }
        function hurt(by, dmg, fromX, fromY) {
            if (!net.pvp() || grace > 0 || ultima || ctx.inCave() || !ctx.isStarted())
                return;
            calm = 300;
            if (cave.shielded()) {
                ctx.popText('Blocked!', 'flip');
                return;
            }
            hp -= dmg;
            const a = Math.atan2(player.y - fromY, player.x - fromX);
            player.vx += Math.cos(a) * 6;
            player.vy += Math.sin(a) * 6;
            ctx.burstBubbles(player.x, player.y, 8);
            if (hp > 0) {
                ctx.popText('-' + dmg + ' \u2665', 'warn');
                return;
            }
            net.down(by);
            player.x = 300;
            player.y = 900;
            player.vx = player.vy = 0;
            hp = MAX_HP;
            grace = 240;
            calm = 0;
            hook = null;
            ctx.popText('Knocked out!', 'warn');
        }
        function update(dt) {
            const inCave = ctx.inCave();
            if (inCave !== wasCave) {
                wasCave = inCave;
                shots = [];
                hook = null;
                laser = null;
                ultima = null;
            }
            if (grace > 0)
                grace -= dt;
            if (calm > 0)
                calm -= dt;
            else if (hp < MAX_HP)
                hp = Math.min(MAX_HP, hp + dt / 60);
            if (hook) {
                hook.t -= dt;
                hook.age += dt;
                const d = gap(hook, player.x, player.y), step = hook.age < 6 ? 0 : Math.min(d, 30 * dt); // the vine flies out first
                const nx = player.x + (hook.x - player.x) / (d || 1) * step, ny = player.y + (hook.y - player.y) / (d || 1) * step;
                if (hook.t <= 0 || d < (hook.grabs ? 50 : 24) || !open(nx, ny)) {
                    const to = Math.atan2(hook.y - player.y, hook.x - player.x);
                    if (hook.grabs) {
                        // slam into whatever the vine caught, and bounce off
                        const hit = new Set();
                        if (inCave) {
                            cave.stun(hook.x, hook.y, 90, 90);
                            cave.hit(hook.x, hook.y, 90, 8, hit);
                        }
                        else {
                            ctx.boss.hit(hook.x, hook.y, 90, 20, hit);
                            if (net.pvp())
                                for (const f of net.foes())
                                    if (gap(f, hook.x, hook.y) < 90)
                                        net.hit(f.id, 2);
                        }
                        ctx.burstBubbles(hook.x, hook.y, 24);
                        ctx.popText('SLAM!', 'good');
                        player.vx = -Math.cos(to) * 9;
                        player.vy = -Math.sin(to) * 9;
                        cave.protect(30);
                    }
                    else {
                        player.vx = Math.cos(to) * 13;
                        player.vy = Math.sin(to) * 13;
                    } // keep the momentum
                    hook = null;
                }
                else {
                    player.x = nx;
                    player.y = ny;
                    player.vx = player.vy = 0;
                }
            }
            if (laser) {
                laser.t -= dt;
                laser.tick -= dt;
                laser.pvpTick -= dt;
                laser.ghost -= dt;
                laser.a = aimAt(laser.a);
                const ux = Math.cos(laser.a), uy = Math.sin(laser.a);
                if (inCave) {
                    if (laser.tick <= 0) {
                        laser.tick = 5;
                        cave.laser(player.x, player.y, laser.a, LASER_LEN, 34);
                    }
                }
                else if (laser.tick <= 0) {
                    laser.tick = 6;
                    ctx.boss.beam(player.x, player.y, laser.a, LASER_LEN, 16, true);
                }
                if (!inCave && net.pvp()) {
                    // gentler on people than on monsters
                    if (laser.pvpTick <= 0) {
                        laser.pvpTick = 30;
                        for (const f of net.foes()) {
                            const dx = f.x - player.x, dy = f.y - player.y, along = dx * ux + dy * uy;
                            if (along > 0 && along < LASER_LEN && Math.abs(dx * uy - dy * ux) < f.r + 65)
                                net.hit(f.id, 3);
                        }
                    }
                    // other players see it as a stream of fast bubbles
                    if (laser.ghost <= 0) {
                        laser.ghost = 8;
                        net.shot(player.x, player.y, ux * 40, uy * 40, 'bubble');
                    }
                }
                if (laser.t <= 0)
                    laser = null;
            }
            if (ultima) {
                const before = ultima.t;
                ultima.t -= dt;
                if (before > FLASH && ultima.t <= FLASH) {
                    ctx.burstBubbles(player.x, player.y, 50);
                    const u = ULTIMA[ultima.tier - 1];
                    if (inCave)
                        cave.ultima(player.x, player.y, u.range, u.part, u.heal);
                    else {
                        ctx.boss.blast(player.x, player.y, u.range, u.part);
                        if (net.pvp())
                            for (const f of net.foes())
                                if (gap(f, player.x, player.y) < u.pvp)
                                    net.hit(f.id, u.dmg);
                    }
                }
                if (ultima.t <= 0)
                    ultima = null;
            }
            for (const s of shots) {
                const look = LOOKS[s.kind];
                s.life -= dt;
                const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
                if (s.kind === 'orb') {
                    if (!open(nx, s.y))
                        s.vx = -s.vx;
                    else
                        s.x = nx;
                    if (!open(s.x, ny))
                        s.vy = -s.vy;
                    else
                        s.y = ny;
                    if (Math.floor(s.life / 30) !== Math.floor((s.life + dt) / 30))
                        s.already.clear();
                }
                else {
                    s.x = nx;
                    s.y = ny;
                    if (s.kind !== 'star' && !open(s.x, s.y))
                        s.life = 0;
                }
                if (!s.mine)
                    continue;
                let struck = false;
                if (inCave)
                    struck = cave.hit(s.x, s.y, look.r, look.dmg, s.already);
                else if (ctx.boss.hit(s.x, s.y, look.r, look.dmg, s.already))
                    struck = true;
                else if (net.pvp()) {
                    for (const f of net.foes()) {
                        if (s.already.has(f) || gap(f, s.x, s.y) > f.r + look.r)
                            continue;
                        s.already.add(f);
                        net.hit(f.id, look.dmg);
                        struck = true;
                        ctx.burstBubbles(s.x, s.y, 5);
                    }
                }
                if (struck && s.kind !== 'orb')
                    s.life = 0;
            }
            shots = shots.filter(s => s.life > 0);
            draw();
            panel.style.display = ctx.isStarted() && net.connected() ? 'flex' : 'none';
            const on = net.pvp();
            const label = on ? 'PvP: on' : 'PvP: off';
            if (button.textContent !== label) {
                button.textContent = label;
                button.classList.toggle('on', on);
            }
            const bar = on ? '\u2665'.repeat(Math.max(0, Math.ceil(hp))) : '';
            if (hearts.textContent !== bar)
                hearts.textContent = bar;
        }
        function draw() {
            g.clear();
            if (hook) {
                // a twisting kelp vine with leaves, and a curled hook at the end
                const out = Math.min(1, hook.age / 6), dx = (hook.x - player.x) * out, dy = (hook.y - player.y) * out;
                const len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, t = performance.now() * 0.012;
                const along = (f) => { const w = Math.sin(f * len * 0.045 - t) * 11 * (1 - f * 0.5); return [player.x + dx * f + nx * w, player.y + dy * f + ny * w]; };
                for (const [width, color] of [[9, 0x1f6b3a], [4, 0x7dffa0]]) {
                    g.lineStyle(width, color, 0.95);
                    g.moveTo(player.x, player.y);
                    for (let i = 1; i <= 24; i++)
                        g.lineTo(...along(i / 24));
                }
                g.lineStyle(0);
                for (let i = 1; i < len / 55; i++) {
                    const [lx, ly] = along(i * 55 / len), side = i % 2 ? 1 : -1;
                    g.beginFill(0x5fd17a);
                    g.drawPolygon([lx, ly, lx + nx * side * 18 - dx / len * 6, ly + ny * side * 18 - dy / len * 6, lx + nx * side * 6 + dx / len * 16, ly + ny * side * 6 + dy / len * 16]);
                    g.endFill();
                }
                const [ex, ey] = along(1), a = Math.atan2(dy, dx);
                g.lineStyle(5, 0x9bffb0, 1);
                for (const side of [-1, 1]) {
                    g.moveTo(ex, ey);
                    g.quadraticCurveTo(ex + Math.cos(a + side * 0.9) * 22, ey + Math.sin(a + side * 0.9) * 22, ex + Math.cos(a + side * 2) * 18, ey + Math.sin(a + side * 2) * 18);
                }
                g.lineStyle(0);
            }
            const now = performance.now();
            if (laser) {
                const x = player.x + Math.cos(laser.a) * LASER_LEN, y = player.y + Math.sin(laser.a) * LASER_LEN, wob = Math.sin(now * 0.05) * 4;
                for (const [w, color, alpha] of [[180 + wob * 4, 0xff3b6b, 0.18], [120 + wob * 3, 0xff3b9b, 0.4], [70 + wob * 2, 0xff9ac0, 0.85], [32, 0xffffff, 1]]) {
                    g.lineStyle(w, color, alpha);
                    g.moveTo(player.x, player.y);
                    g.lineTo(x, y);
                }
                // two strands of light winding round the beam
                const ux = Math.cos(laser.a), uy = Math.sin(laser.a);
                for (const [side, color] of [[1, 0x7ae8ff], [-1, 0xffe28a]]) {
                    g.lineStyle(5, color, 0.9);
                    for (let d = 0; d <= LASER_LEN; d += 30) {
                        const off = Math.sin(d * 0.025 - now * 0.02) * 52 * side;
                        const px = player.x + ux * d - uy * off, py = player.y + uy * d + ux * off;
                        if (d === 0)
                            g.moveTo(px, py);
                        else
                            g.lineTo(px, py);
                    }
                }
                g.lineStyle(0);
                g.beginFill(0xff9ac0, 0.6);
                g.drawCircle(player.x, player.y, 52 + wob * 2);
                g.endFill();
                g.beginFill(0xffffff);
                g.drawCircle(player.x, player.y, 28 + wob);
                g.endFill();
            }
            let glare = 0;
            if (ultima) {
                const u = ULTIMA[ultima.tier - 1], rings = 2 + ultima.tier * 2;
                if (ultima.t > FLASH) {
                    const k = (ultima.t - FLASH) / CHARGE;
                    for (let i = 0; i < rings; i++) {
                        g.lineStyle(5, i % 2 ? 0xffffff : u.color, 1 - k * 0.6);
                        g.drawCircle(player.x, player.y, 20 + ((k * 3 + i / rings) % 1) * (130 + 60 * ultima.tier));
                    }
                    for (let i = 0; i < rings * 2; i++) {
                        const a = i * Math.PI / rings + now * 0.004;
                        g.lineStyle(3, u.color, 1 - k);
                        g.moveTo(player.x + Math.cos(a) * (60 + 260 * k), player.y + Math.sin(a) * (60 + 260 * k));
                        g.lineTo(player.x + Math.cos(a) * 30, player.y + Math.sin(a) * 30);
                    }
                    g.lineStyle(0);
                    g.beginFill(0xffffff, 0.9);
                    g.drawCircle(player.x, player.y, (1 - k) * (20 + 14 * ultima.tier));
                    g.endFill();
                }
                else {
                    const k = 1 - ultima.t / FLASH;
                    glare = 0.75 * (1 - k) * (1 - k);
                    g.lineStyle(0);
                    g.beginFill(u.color, 0.55 * (1 - k));
                    g.drawCircle(player.x, player.y, 100 + k * u.range);
                    g.endFill();
                    for (let i = 0; i < ultima.tier + 1; i++) {
                        g.lineStyle(18 * (1 - k) + 2, i % 2 ? u.color : 0xffffff, 1 - k);
                        g.drawCircle(player.x, player.y, 60 + Math.max(0, k - i * 0.1) * u.range);
                    }
                    for (let i = 0; i < ultima.tier * 6; i++) {
                        const a = i * Math.PI / (ultima.tier * 3);
                        g.lineStyle(10 * (1 - k) + 1, 0xffffff, 1 - k);
                        g.moveTo(player.x + Math.cos(a) * 80, player.y + Math.sin(a) * 80);
                        g.lineTo(player.x + Math.cos(a) * (120 + k * u.range), player.y + Math.sin(a) * (120 + k * u.range));
                    }
                    flashEl.style.background = '#' + u.color.toString(16).padStart(6, '0');
                }
            }
            flashEl.style.opacity = String(glare);
            for (const s of shots) {
                const look = LOOKS[s.kind];
                const color = s.kind === 'orb' ? [0xff7ad9, 0xffd36a, 0x7dff9e, 0x7ac8ff][Math.floor(now / 90) % 4] : look.color;
                if (s.kind === 'star') {
                    g.lineStyle(3, color, 0.35);
                    g.moveTo(s.x, s.y);
                    g.lineTo(s.x - s.vx * 5, s.y - s.vy * 5);
                    const pts = [];
                    for (let i = 0; i < 10; i++) {
                        const a = i * Math.PI / 5 + now * 0.01, r = i % 2 ? 5 : 13;
                        pts.push(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
                    }
                    g.lineStyle(0);
                    g.beginFill(color);
                    g.drawPolygon(pts);
                    g.endFill();
                }
                else {
                    g.lineStyle(2.5, color, 0.95);
                    g.beginFill(color, 0.25);
                    g.drawCircle(s.x, s.y, look.r);
                    g.endFill();
                }
            }
        }
        return { use, update, toggle, ghostShot, hurt, charging: () => !!ultima, aim: aimAt };
    };
})(window);
