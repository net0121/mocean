"use strict";
/* the Endless Sky: a second ocean made of air, reached through the Sky Gate once every cave is beaten */
(function (global) {
    "use strict";
    // your own picture goes here. leave it empty and a painted sky stands in
    const SKY_BG_URL = '';
    const HOME = { x: 0, y: -200000 };
    const EDGE = -100000; // anything above this line is the Endless Sky
    const GATE = { x: -650, y: 1000 }; // where the gate waits, down in the sea by the start
    const TOTAL = 35;
    function paintSky() {
        const S = 1024, c = document.createElement('canvas');
        c.width = c.height = S;
        const g = c.getContext('2d');
        g.fillStyle = '#5aa9e6';
        g.fillRect(0, 0, S, S);
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        // soft clouds, drawn nine times over so the tile has no seams
        const puff = (x, y, r, a) => {
            for (const ox of [-S, 0, S])
                for (const oy of [-S, 0, S]) {
                    const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
                    grad.addColorStop(0, `rgba(255,255,255,${a})`);
                    grad.addColorStop(1, 'rgba(255,255,255,0)');
                    g.fillStyle = grad;
                    g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
                }
        };
        for (let i = 0; i < 14; i++) {
            const x = rnd() * S, y = rnd() * S;
            for (let k = 0; k < 9; k++)
                puff(x + (rnd() - 0.5) * 220, y + (rnd() - 0.5) * 60, 34 + rnd() * 62, 0.3 + rnd() * 0.25);
        }
        return c;
    }
    const FISH = [
        { body: 0xffd36a, fin: 0xfff0c0 }, { body: 0xff8fb0, fin: 0xffd7e4 }, { body: 0xffffff, fin: 0xc7e8ff }, { body: 0xb89bff, fin: 0xe8dcff }
    ];
    global.MoceanRealm = function (ctx) {
        const { app, world, player } = ctx;
        const inRealm = (y) => y < EDGE;
        const bg = new PIXI.TilingSprite(SKY_BG_URL ? PIXI.Texture.from(SKY_BG_URL) : PIXI.Texture.from(paintSky()), app.screen.width, app.screen.height);
        bg.visible = false;
        app.stage.addChildAt(bg, app.stage.getChildIndex(world));
        const g = new PIXI.Graphics();
        world.addChild(g);
        const style = { fontFamily: 'Roboto Mono, monospace', fontSize: 15, fontWeight: '600', fill: 0xffffff, stroke: 0x07151e, strokeThickness: 4, align: 'center' };
        const label = new PIXI.Text('', style);
        label.anchor.set(0.5);
        world.addChild(label);
        let wait = 90;
        let fish = [];
        function addFish(near) {
            const a = Math.random() * Math.PI * 2, d = near ? 260 + Math.random() * 700 : 800 + Math.random() * 500;
            const f = { x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5),
                size: 8 + Math.random() * 9, pal: Math.floor(Math.random() * FISH.length), phase: Math.random() * 6, g: new PIXI.Graphics() };
            world.addChild(f.g);
            fish.push(f);
        }
        function clearFish() { for (const f of fish) {
            world.removeChild(f.g);
            f.g.destroy();
        } fish = []; }
        function travel(x, y, text) {
            ctx.burstBubbles(player.x, player.y, 30);
            player.x = x;
            player.y = y;
            player.vx = player.vy = 0;
            wait = 150;
            ctx.popText(text, 'good');
            ctx.playBlip();
            ctx.burstBubbles(x, y, 30);
        }
        function ring(x, y, open) {
            const t = performance.now() * 0.002;
            g.lineStyle(0);
            g.beginFill(open ? 0xffffff : 0x26384a, open ? 0.35 : 0.5);
            g.drawCircle(x, y, 62 + Math.sin(t * 2) * 3);
            g.endFill();
            for (let i = 0; i < 3; i++) {
                g.lineStyle(6 - i, open ? [0xffd36a, 0x9be8ff, 0xffffff][i] : 0x6a7f92, open ? 0.95 : 0.6);
                const r = 74 - i * 16, a = t * (i % 2 ? -1 : 1) * (open ? 1.4 : 0.2);
                for (let k = 0; k < 3; k++) {
                    g.moveTo(x + Math.cos(a + k * 2.1) * r, y + Math.sin(a + k * 2.1) * r);
                    g.arc(x, y, r, a + k * 2.1, a + k * 2.1 + 1.5);
                }
            }
            g.lineStyle(0);
        }
        function update(dt) {
            const caves = ctx.inCave(), here = inRealm(player.y) && !caves, playing = ctx.isStarted() && !caves;
            if (wait > 0)
                wait -= dt;
            g.clear();
            label.visible = false;
            bg.visible = here;
            if (here) {
                bg.width = app.screen.width;
                bg.height = app.screen.height;
                bg.tilePosition.set(world.x * 0.35, (world.y + HOME.y) * 0.35);
            }
            if (!playing) {
                clearFish();
                return;
            }
            const spot = here ? HOME : GATE, done = ctx.opened(), open = here || done >= TOTAL;
            if (Math.hypot(player.x - spot.x, player.y - spot.y) < 1400) {
                ring(spot.x, spot.y, open);
                label.visible = true;
                label.x = spot.x;
                label.y = spot.y - 112;
                const text = here ? 'Gate to the sea' : open ? 'Sky Gate\nthe Endless Sky' : `Sky Gate (locked)\nbeat every cave: ${done}/${TOTAL}`;
                if (label.text !== text)
                    label.text = text;
                if (open && wait <= 0 && Math.hypot(player.x - spot.x, player.y - spot.y) < 55) {
                    if (here)
                        travel(GATE.x + 220, GATE.y, 'Back to the sea');
                    else
                        travel(HOME.x + 260, HOME.y, 'The Endless Sky');
                }
            }
            if (!here) {
                clearFish();
                return;
            }
            while (fish.length < 34)
                addFish(fish.length < 17);
            const mouth = ctx.mouth();
            for (let i = fish.length - 1; i >= 0; i--) {
                const f = fish[i];
                f.x += f.vx * dt;
                f.y += (f.vy + Math.sin(f.phase * 0.3) * 0.4) * dt;
                f.phase += 0.16 * dt;
                const d = Math.hypot(f.x - player.x, f.y - player.y);
                const bite = Math.hypot(f.x - mouth.x, f.y - mouth.y) < mouth.reach + f.size;
                if (bite)
                    ctx.eaten(f.x, f.y, Math.round(f.size));
                if (bite || d > 1600) {
                    world.removeChild(f.g);
                    f.g.destroy();
                    fish.splice(i, 1);
                    continue;
                }
                f.g.x = f.x;
                f.g.y = f.y;
                f.g.rotation = Math.atan2(f.vy, f.vx);
                ctx.drawFishShape(f.g, f.size, FISH[f.pal], f.phase, 0.6, 0);
            }
        }
        // the sky goes on forever, so there is no falling out of it by accident
        const hold = (before) => { if (inRealm(before) && player.y > EDGE - 1)
            player.y = EDGE - 1; };
        return { update, hold, inRealm, get active() { return inRealm(player.y) && !ctx.inCave(); }, HOME, GATE };
    };
})(window);
