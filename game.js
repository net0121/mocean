"use strict";
(function () {
    "use strict";
    const app = new PIXI.Application({
        resizeTo: window,
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2)
    });
    document.getElementById('pixi-root').appendChild(app.view);
    const skyG = new PIXI.Graphics();
    const world = new PIXI.Container();
    const terrainG = new PIXI.Graphics();
    const surfaceG = new PIXI.Graphics();
    const bubblesG = new PIXI.Graphics();
    const splashG = new PIXI.Graphics();
    const creaturesLayer = new PIXI.Container();
    const waterOverlayG = new PIXI.Graphics();
    app.stage.addChild(skyG);
    app.stage.addChild(world);
    world.addChild(terrainG);
    // plants go on their own layer, with sand heaped over their feet
    const decorG = new PIXI.Graphics(), driftG = new PIXI.Graphics();
    world.addChild(decorG, driftG);
    const decorMask = new PIXI.Graphics();
    world.addChild(decorMask);
    decorG.mask = decorMask;
    decorG.alpha = 0.78;
    const lipG = new PIXI.Graphics();
    world.addChild(lipG);
    world.addChild(bubblesG);
    world.addChild(creaturesLayer);
    const lochNessG = new PIXI.Graphics();
    world.addChild(lochNessG);
    const lochNessLabel = new PIXI.Text('LOCH NESS MONSTER', { fontFamily: 'Roboto Mono, monospace', fontSize: 18, fill: 0x9be8ff, stroke: 0x07151e, strokeThickness: 4, fontWeight: 'bold', letterSpacing: 2 });
    lochNessLabel.anchor.set(0.5, 1);
    world.addChild(lochNessLabel);
    world.addChild(surfaceG);
    world.addChild(splashG);
    app.stage.addChild(waterOverlayG);
    const playerG = new PIXI.Graphics();
    app.stage.addChild(playerG);
    app.stage.eventMode = 'static';
    function rand(a, b) { return a + Math.random() * (b - a); }
    function randi(a, b) { return Math.floor(rand(a, b + 1)); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function lerpAngle(a, b, t) {
        let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI)
            diff += Math.PI * 2;
        return a + diff * t;
    }
    function hash(n) {
        const x = Math.sin(n * 127.1) * 43758.5453123;
        return x - Math.floor(x);
    }
    function lerpColor(c1, c2, t) {
        return [
            Math.round(lerp(c1[0], c2[0], t)),
            Math.round(lerp(c1[1], c2[1], t)),
            Math.round(lerp(c1[2], c2[2], t))
        ];
    }
    function rgbToHex(c) { return (c[0] << 16) + (c[1] << 8) + c[2]; }
    function rgbToCss(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
    const ROUND = { cap: PIXI.LINE_CAP.ROUND, join: PIXI.LINE_JOIN.ROUND };
    const Bio = MoceanBiomes;
    const SURFACE_Y = 0;
    const WORLD_TOP_MARGIN = 40;
    const AIR_HEIGHT = 600;
    const SkyC = MoceanSky.C;
    const INV_SURFACE_Y = SkyC.INV_SURFACE_Y;
    const SPACE_Y = SkyC.SPACE_Y;
    // the upturned sea's ceiling mirrors the seafloor
    const invFloorY = (x) => SkyC.INV_FLOOR_Y - (floorY(x) - 8000);
    // far above everything else is the Endless Sky, which you swim in like the sea
    const inSkyRealm = (y) => y < -100000;
    function isWet(y) { return y >= SURFACE_Y || inSkyRealm(y) || (y <= INV_SURFACE_Y && y > SPACE_Y); }
    function waterDepthPx() { return !isWet(player.y) || inSkyRealm(player.y) ? 0 : (player.y >= SURFACE_Y ? player.y : INV_SURFACE_Y - player.y); }
    const GRAVITY = 0.15;
    const FLIP_SPEED_THRESHOLD = 0.8;
    const CYCLE_DURATION = 120000;
    const CLOCK_START = 9 / 24;
    function getCycleTime(now) {
        return ((now + CYCLE_DURATION * CLOCK_START) % CYCLE_DURATION) / CYCLE_DURATION;
    }
    function getDaylight(now) {
        return 0.5 - 0.5 * Math.cos(getCycleTime(now) * Math.PI * 2);
    }
    function floorY(x) {
        return 8000
            + Math.sin(x * 0.008) * 40
            + Math.sin(x * 0.021 + 3) * 22
            + Math.sin(x * 0.05 + 7) * 9;
    }
    const DEPTH_STOPS = [
        { stop: 0.00, color: [30, 120, 168] },
        { stop: 0.06, color: [22, 98, 146] },
        { stop: 0.15, color: [14, 70, 116] },
        { stop: 0.32, color: [9, 46, 84] },
        { stop: 0.55, color: [5, 28, 56] },
        { stop: 0.80, color: [3, 14, 32] },
        { stop: 1.00, color: [1, 6, 14] }
    ];
    const SKY_DAY_TOP = [82, 168, 232];
    const SKY_DAY_HOR = [176, 226, 247];
    const SKY_DUSK_TOP = [62, 70, 140];
    const SKY_DUSK_HOR = [250, 160, 120];
    const SKY_NIGHT_TOP = [4, 8, 24];
    const SKY_NIGHT_HOR = [30, 42, 82];
    const SKY_HEIGHT = 1400;
    function colorAtDepthFraction(f) {
        f = clamp(f, 0, 1);
        for (let i = 0; i < DEPTH_STOPS.length - 1; i++) {
            const a = DEPTH_STOPS[i], b = DEPTH_STOPS[i + 1];
            if (f >= a.stop && f <= b.stop) {
                const t = (f - a.stop) / (b.stop - a.stop || 1);
                return lerpColor(a.color, b.color, t);
            }
        }
        return DEPTH_STOPS[DEPTH_STOPS.length - 1].color;
    }
    /* DEV MENU (Tab or /debug) */
    const devMenuEl = document.createElement('div');
    devMenuEl.id = 'dev-menu';
    devMenuEl.hidden = true;
    devMenuEl.innerHTML = '<header><span>Dev menu</span><button type="button" data-close>Close</button></header>' +
        '<h3>Position</h3><dl data-stats="pos"></dl>' +
        '<h3>World</h3><dl data-stats="world"></dl>' +
        '<h3>Game</h3><dl data-stats="game"></dl>' +
        '<div data-actions><h3>Cheats</h3><div class="grid"></div></div>' +
        '<div data-players><h3>Permissions</h3><div></div></div>';
    document.body.appendChild(devMenuEl);
    function devButton(label, onClick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', () => { onClick(); b.blur(); });
        return b;
    }
    for (const [label, cmd] of [['+100 XP', '/xp 100'], ['Start point', '/tp 300 900'], ['Surface', '/tp surface'],
        ['Seafloor', '/tp seafloor'], ['All abilities', '/unlockall'], ['Walk through walls', '/noclip'], ['Summon Nessie', '/nessie'], ['Summon Tide Sage', '/sage'], ['Boss testing room', '/bossroom'], ['Reset cooldowns', '/dungeon ready'], ['Developer room', '/devroom']]) {
        devMenuEl.querySelector('.grid').appendChild(devButton(label, () => runCommand(cmd)));
    }
    function toggleDevMenu() {
        devMenuEl.hidden = !devMenuEl.hidden;
        updateDebugDisplay();
    }
    devMenuEl.querySelector('[data-close]').addEventListener('click', toggleDevMenu);
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' && gameStarted && !commandOpen) {
            e.preventDefault();
            toggleDevMenu();
        }
    });
    function setStats(group, rows) {
        const dl = devMenuEl.querySelector('[data-stats="' + group + '"]');
        if (dl.children.length !== rows.length * 2)
            dl.innerHTML = '<dt></dt><dd></dd>'.repeat(rows.length);
        rows.forEach(([k, v], i) => {
            dl.children[i * 2].textContent = k;
            dl.children[i * 2 + 1].textContent = v;
        });
    }
    let devRoster = '';
    function updateDebugDisplay() {
        if (devMenuEl.hidden)
            return;
        const now = performance.now();
        setStats('pos', [['X, Y', Math.round(player.x) + ', ' + Math.round(player.y)],
            ['Speed', Math.hypot(player.vx, player.vy).toFixed(1)],
            ['Depth', Math.max(0, Math.round((player.y - SURFACE_Y) / 8)) + ' m']]);
        setStats('world', [['Biome', Bio.at(player.x).name],
            ['Daylight', Math.round(getDaylight(now) * 100) + '%']]);
        setStats('game', [['FPS', Math.round(app.ticker.FPS)],
            ['Ping', mp.ping === null ? '--' : mp.ping + ' ms'],
            ['Level', progress.level + ' (' + progress.xp + '/' + xpNeeded(progress.level) + ')']]);
        devMenuEl.querySelector('[data-actions]').hidden = !mp.isDev();
        const owner = mp.isOwner();
        devMenuEl.querySelector('[data-players]').hidden = !owner;
        if (!owner) {
            devRoster = '';
            return;
        }
        const names = mp.roster();
        const key = JSON.stringify(names);
        if (key === devRoster)
            return;
        devRoster = key;
        const list = devMenuEl.querySelector('[data-players] > div');
        list.textContent = names.length ? '' : 'No other players online.';
        for (const name of names) {
            const row = document.createElement('div');
            row.className = 'player';
            const label = document.createElement('span');
            label.textContent = name;
            row.append(label, devButton('Grant', () => runCommand('/grant ' + name)), devButton('Revoke', () => runCommand('/revoke ' + name)));
            list.appendChild(row);
        }
    }
    let gameStarted = false;
    let commandOpen = false;
    const keys = { up: false, down: false, left: false, right: false, space: false };
    window.addEventListener('keydown', (e) => {
        if (commandOpen)
            return;
        if (gameStarted && (e.key === '/' || e.key === 'Enter')) {
            e.preventDefault();
            if (!e.repeat)
                openCommandPrompt(e.key === '/' ? '/' : '');
            return;
        }
        if (!gameStarted)
            return;
        if (dungeons.handleKey(e)) {
            e.preventDefault();
            return;
        }
        switch (e.key) {
            case 'ArrowUp':
                keys.up = true;
                e.preventDefault();
                break;
            case 'ArrowDown':
                keys.down = true;
                e.preventDefault();
                break;
            case 'ArrowLeft':
                keys.left = true;
                e.preventDefault();
                break;
            case 'ArrowRight':
                keys.right = true;
                e.preventDefault();
                break;
            case ' ':
                keys.space = true;
                if (!e.repeat)
                    tryJump();
                e.preventDefault();
                break;
        }
    }, { passive: false });
    window.addEventListener('keyup', (e) => {
        if (commandOpen || !gameStarted)
            return;
        switch (e.key) {
            case 'ArrowUp':
                keys.up = false;
                break;
            case 'ArrowDown':
                keys.down = false;
                break;
            case 'ArrowLeft':
                keys.left = false;
                break;
            case 'ArrowRight':
                keys.right = false;
                break;
            case ' ':
                keys.space = false;
                break;
        }
    });
    const touchArea = document.getElementById('touch-area');
    let touchActive = false;
    let touchId = null;
    let touchCurrentX = 0, touchCurrentY = 0;
    let touchKnob = null;
    function createTouchKnob() {
        const knob = document.createElement('div');
        knob.className = 'touch-knob';
        document.body.appendChild(knob);
        return knob;
    }
    function updateTouchKnob() {
        if (!touchKnob)
            touchKnob = createTouchKnob();
        if (touchActive) {
            touchKnob.style.left = touchCurrentX + 'px';
            touchKnob.style.top = touchCurrentY + 'px';
            touchKnob.style.opacity = '1';
        }
        else {
            touchKnob.style.opacity = '0';
        }
    }
    function findTouch(list) {
        for (let i = 0; i < list.length; i++)
            if (list[i].identifier === touchId)
                return list[i];
        return null;
    }
    function handleTouchStart(e) {
        if (!gameStarted)
            return;
        e.preventDefault();
        if (touchActive)
            return;
        const touch = e.changedTouches[0];
        touchActive = true;
        touchId = touch.identifier;
        touchCurrentX = touch.clientX;
        touchCurrentY = touch.clientY;
        updateTouchKnob();
    }
    function handleTouchMove(e) {
        if (!touchActive)
            return;
        e.preventDefault();
        const touch = findTouch(e.changedTouches);
        if (!touch)
            return;
        touchCurrentX = touch.clientX;
        touchCurrentY = touch.clientY;
        updateTouchKnob();
    }
    function handleTouchEnd(e) {
        if (!touchActive)
            return;
        if (!findTouch(e.changedTouches))
            return;
        touchActive = false;
        touchId = null;
        keys.left = keys.right = keys.up = keys.down = false;
        updateTouchKnob();
    }
    const jumpButtonEl = document.getElementById('jump-button');
    if (jumpButtonEl) {
        const releaseJump = () => { keys.space = false; };
        jumpButtonEl.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            navigator.vibrate?.(12);
            if (!dungeons.active && nessie.near()) {
                stopShooting();
                dungeons.activate('shoot');
                shootHeld = setInterval(() => dungeons.activate('shoot'), 320);
                return;
            }
            keys.space = true;
            tryJump();
        });
        for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
            jumpButtonEl.addEventListener(type, () => stopShooting());
        jumpButtonEl.addEventListener('pointerup', releaseJump);
        jumpButtonEl.addEventListener('pointercancel', releaseJump);
        jumpButtonEl.addEventListener('pointerleave', releaseJump);
    }
    touchArea.addEventListener('touchstart', handleTouchStart, { passive: false });
    touchArea.addEventListener('touchmove', handleTouchMove, { passive: false });
    touchArea.addEventListener('touchend', handleTouchEnd, { passive: false });
    touchArea.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    function updateTouchInput() {
        if (!touchActive)
            return;
        const fx = app.screen.width / 2 + view.ox, fy = app.screen.height / 2 + player.bob + view.oy;
        const dx = touchCurrentX - fx, dy = touchCurrentY - fy;
        const len = Math.hypot(dx, dy);
        if (len < 18) {
            keys.left = keys.right = keys.up = keys.down = false;
            return;
        }
        const nx = dx / len, ny = dy / len, t = 0.38;
        keys.right = nx > t;
        keys.left = nx < -t;
        keys.down = ny > t;
        keys.up = ny < -t;
    }
    const fsBtn = document.getElementById('fullscreen-button');
    const fsRoot = document.documentElement;
    const fsRequest = fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen;
    const fsExit = document.exitFullscreen || document.webkitExitFullscreen;
    const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    function updateFullscreenButton() {
        fsBtn.textContent = isFullscreen() ? '✕' : '⛶';
        fsBtn.title = isFullscreen() ? 'Exit fullscreen' : 'Fullscreen';
    }
    if (fsBtn) {
        if (!fsRequest) {
            fsBtn.style.display = 'none';
        }
        else {
            fsBtn.addEventListener('click', () => {
                try {
                    const p = isFullscreen() ? fsExit.call(document) : fsRequest.call(fsRoot);
                    if (p && p.catch)
                        p.catch(() => { });
                }
                catch (err) { }
                fsBtn.blur();
            });
            document.addEventListener('fullscreenchange', updateFullscreenButton);
            document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
            updateFullscreenButton();
        }
    }
    const tooltipEl = document.getElementById('creature-tooltip');
    const mouseScreen = { x: 0, y: 0 };
    let hoverLabel = null;
    window.addEventListener('pointermove', (e) => {
        mouseScreen.x = e.clientX;
        mouseScreen.y = e.clientY;
        if (hoverLabel)
            positionTooltip();
    });
    function positionTooltip() {
        tooltipEl.style.left = mouseScreen.x + 'px';
        tooltipEl.style.top = (mouseScreen.y + 20) + 'px';
    }
    function showHoverLabel(label) {
        hoverLabel = label;
        tooltipEl.textContent = label;
        tooltipEl.style.display = 'block';
        positionTooltip();
    }
    function hideHoverLabel(label) {
        if (hoverLabel === label || label === undefined)
            hoverLabel = null;
        if (!hoverLabel)
            tooltipEl.style.display = 'none';
    }
    function attachHoverLabel(g, label, hitRadius) {
        g._hoverLabel = label;
        g._hoverR = hitRadius;
    }
    let mouseSeen = false, touchHideTimer = null;
    window.addEventListener('pointermove', () => { mouseSeen = true; });
    window.addEventListener('pointerdown', (e) => {
        mouseScreen.x = e.clientX;
        mouseScreen.y = e.clientY;
        mouseSeen = true;
        if (e.pointerType === 'touch') {
            clearTimeout(touchHideTimer);
            touchHideTimer = setTimeout(() => { mouseSeen = false; hideHoverLabel(); }, 1800);
        }
    });
    function refreshOceanHover() {
        if (!gameStarted || dungeons.active) {
            return;
        }
        if (!mouseSeen) {
            if (hoverLabel)
                hideHoverLabel();
            return;
        }
        const r = app.view.getBoundingClientRect();
        if (mouseScreen.x < r.left || mouseScreen.x > r.right || mouseScreen.y < r.top || mouseScreen.y > r.bottom) {
            hideHoverLabel();
            return;
        }
        const wx = (mouseScreen.x - r.left) * app.screen.width / r.width - world.x;
        const wy = (mouseScreen.y - r.top) * app.screen.height / r.height - world.y;
        let best = null, bestD = Infinity;
        for (const c of creaturesLayer.children) {
            if (!c._hoverLabel || !c.visible || c.destroyed)
                continue;
            const rad = c._hoverR * Math.max(Math.abs(c.scale.x), Math.abs(c.scale.y), 0.5) + 8;
            const d = Math.hypot(wx - c.x, wy - c.y) - rad;
            if (d < 0 && d < bestD) {
                bestD = d;
                best = c._hoverLabel;
            }
        }
        if (best) {
            if (best !== hoverLabel)
                showHoverLabel(best);
        }
        else if (hoverLabel)
            hideHoverLabel();
    }
    const JUMP_POWER = 13;
    const JUMP_COOLDOWN = 55;
    const JUMP_BOOST_FRAMES = 22;
    const player = {
        noclip: false,
        x: 300, y: 900,
        vx: 0, vy: 0,
        angle: 0, displayAngle: 0,
        tailPhase: 0,
        size: 20,
        maxSpeed: 9.0,
        accel: 0.55,
        drag: 0.94,
        bob: 0,
        bank: 0,
        inAir: false,
        flipping: false,
        flipProgress: 0,
        flipDir: 1,
        flipXP: 0,
        flipCounts: true,
        jumpCd: 0,
        boost: 0,
        chomp: 0,
        inX: 0, inY: 0
    };
    const view = { ox: 0, oy: 0 };
    const PLAYER_COLORS = { body: 0xff9d5c, fin: 0xffd194 };
    function tryJump() {
        if (dungeons.active) {
            dungeons.fire();
            return;
        }
        if (!gameStarted || commandOpen)
            return;
        const upturned = player.y <= INV_SURFACE_Y; // in the upturned sea, "out of the water" is down
        if (!isWet(player.y))
            return;
        if (player.jumpCd > 0)
            return;
        player.vy = upturned ? JUMP_POWER : -JUMP_POWER;
        player.boost = JUMP_BOOST_FRAMES;
        player.jumpCd = JUMP_COOLDOWN;
        burstBubbles(player.x, player.y + (upturned ? -1 : 1) * player.size * 0.5, 10);
        playBlip();
    }
    function updatePlayer(dt) {
        if (dungeons.active)
            return dungeons.updatePlayer(dt);
        const wasUnderwater = isWet(player.y);
        if (player.jumpCd > 0)
            player.jumpCd -= dt;
        if (player.boost > 0)
            player.boost -= dt;
        player.chomp *= Math.pow(0.85, dt);
        let ax = 0, ay = 0;
        if (gameStarted) {
            const rx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ry = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
            const ease = Math.min(1, (rx || ry ? 0.2 : 0.12) * dt);
            player.inX += (rx - player.inX) * ease;
            player.inY += (ry - player.inY) * ease;
            const mag = Math.hypot(player.inX, player.inY);
            const nrm = mag > 1 ? 1 / mag : 1;
            ax = player.inX * nrm * player.accel;
            ay = player.inY * nrm * player.accel;
        }
        else {
            const t = performance.now() * 0.00006;
            const idleAccel = 0.34;
            ax = Math.sin(t) * idleAccel * 0.35;
            ay = Math.cos(t * 0.7) * idleAccel * 0.22;
        }
        const abilitySpeed = dungeons.speedMul();
        ax *= abilitySpeed;
        ay *= abilitySpeed;
        const inAir = !isWet(player.y);
        const inSpace = inAir && player.y <= SPACE_Y;
        const prevX = player.x, prevY = player.y;
        if (inSpace) {
            ax *= 0.9;
            ay *= 0.9;
        }
        else if (inAir) {
            ax *= 0.45;
            ay = ay * 0.25 + GRAVITY * dungeons.gravityMul();
            if (gameStarted && keys.up && player.y < SURFACE_Y - 60)
                ay -= 0.32 * (1 - 0.5 * clamp((-5600 - player.y) / 900, 0, 1));
            ax += MoceanSky.windX(player.y, performance.now()) * 0.02;
        }
        player.vx += ax * dt;
        player.vy += ay * dt;
        if (!inAir) {
            const cur = water.current(player.x, inSkyRealm(player.y) ? 1200 : player.y <= INV_SURFACE_Y ? INV_SURFACE_Y - player.y : player.y, performance.now());
            player.vx += cur.x * 0.03 * dt;
            player.vy += (cur.y * 0.03 + Math.sin(performance.now() * 0.0013) * 0.004) * dt;
        }
        if (inSpace) {
            const sd = Math.pow(0.987, dt);
            player.vx *= sd;
            player.vy *= sd;
        }
        else if (inAir) {
            const airSp = Math.hypot(player.vx, player.vy);
            const airDrag = Math.pow(1 - 0.0012 - airSp * 0.0002, dt);
            player.vx *= airDrag;
            player.vy *= Math.pow(1 - airSp * 0.00012, dt);
        }
        else {
            const vDrag = player.boost > 0 ? 0.985 : player.drag;
            player.vx *= Math.pow(player.drag, dt);
            player.vy *= Math.pow(vDrag, dt);
        }
        const rawSpeed = Math.hypot(player.vx, player.vy);
        let maxS = player.maxSpeed * abilitySpeed;
        if (inSpace)
            maxS = player.maxSpeed * 1.4 * abilitySpeed;
        else if (inAir)
            maxS = player.maxSpeed * 1.8;
        else if (player.boost > 0)
            maxS = Math.max(maxS, JUMP_POWER * 1.05);
        if (rawSpeed > maxS) {
            const k = maxS / rawSpeed;
            player.vx *= k;
            player.vy *= k;
        }
        player.x += player.vx * dt;
        player.y += player.vy * dt;
        if (!dungeons.active)
            realm.hold(prevY);
        // slide along the seafloor instead of sinking into it
        const floorLimit = floorY(player.x) - player.size * dungeons.look().size * (0.65 + 0.45 * Math.abs(Math.sin(player.displayAngle)));
        if (player.y > floorLimit && !player.noclip) {
            const slope = (floorY(player.x + 4) - floorY(player.x - 4)) / 8;
            player.y = floorLimit;
            if (player.vy > 1.5) {
                water.kick(player.x, floorLimit + 8, player.vy * 0.5);
                player.vy *= -0.25;
            }
            else if (player.vy > 0)
                player.vy = 0;
            if (Math.abs(player.vx) > 2.5 && Math.random() < 0.3)
                water.kick(player.x, floorLimit + 8, 1);
            if (slope * player.vx > 0)
                player.vx *= Math.pow(0.9, dt);
        }
        {
            const rr = player.size * dungeons.look().size * 0.6;
            const ceilBase = invFloorY(player.x);
            const crustTop = SPACE_Y;
            const inCrust = player.y < ceilBase + rr && player.y > crustTop - rr;
            if (inCrust && !player.noclip && !MoceanSky.inRift(player.x, rr)) {
                if (prevY >= ceilBase) {
                    player.y = ceilBase + rr;
                    if (player.vy < -1.5)
                        player.vy *= -0.25;
                    else if (player.vy < 0)
                        player.vy = 0;
                }
                else if (prevY <= crustTop) {
                    player.y = crustTop - rr;
                    if (player.vy > 1.5)
                        player.vy *= -0.25;
                    else if (player.vy > 0)
                        player.vy = 0;
                }
                else {
                    const rb = MoceanSky.riftBounds(prevX);
                    player.x = clamp(player.x, rb.l + rr, rb.r - rr);
                    player.vx *= -0.2;
                }
            }
        }
        const nowUnderwater = isWet(player.y);
        if (wasUnderwater !== nowUnderwater) {
            // which surface did we cross?
            let surfY = SURFACE_Y, outDir = -1;
            if (player.y < INV_SURFACE_Y / 2) {
                const rift = Math.abs(player.y - SPACE_Y) < Math.abs(player.y - INV_SURFACE_Y);
                surfY = rift ? SPACE_Y : INV_SURFACE_Y;
                outDir = rift ? -1 : 1;
            }
            spawnSplash(player.x, surfY);
            if (!wasUnderwater) {
                const impact = Math.abs(player.vy);
                burstBubbles(player.x, surfY - outDir * 10, Math.round(clamp(impact * 1.4, 4, 20)));
                player.vy *= 0.6;
                player.vx *= 0.88;
            }
            const outSpeed = outDir * player.vy;
            if (wasUnderwater && !nowUnderwater && outSpeed > FLIP_SPEED_THRESHOLD && !player.flipping) {
                player.flipping = true;
                player.flipProgress = 0;
                player.flipDir = player.vx >= 0 ? 1 : -1;
                player.flipCounts = true;
                player.flipXP = 10 + Math.round(clamp(outSpeed, 0, 16));
            }
        }
        const speed = Math.hypot(player.vx, player.vy);
        if (speed > 0.08 && !player.flipping) {
            player.angle = Math.atan2(player.vy, player.vx);
        }
        player.displayAngle = lerpAngle(player.displayAngle, player.angle, 0.12 * dt);
        if (player.flipping) {
            const flipRate = 0.07 * (1 + Math.min(speed / player.maxSpeed, 1.4));
            player.flipProgress += dt * flipRate;
            if (player.flipProgress >= 1) {
                player.flipping = false;
                player.flipProgress = 0;
                player.angle = Math.atan2(player.vy, player.vx);
                player.displayAngle = player.angle;
                if (player.flipCounts)
                    awardFlip(player.flipXP);
                player.flipCounts = true;
            }
        }
        const angleDiff = lerpAngle(0, player.angle - player.displayAngle, 1);
        player.bank = clamp(angleDiff * 1.8, -1, 1);
        const moveFactor = 0.5 + Math.min(speed / player.maxSpeed, 1) * 1.85;
        player.tailPhase += 0.155 * dt * moveFactor * 2.2;
        player.bob = inAir ? 0 : Math.sin(performance.now() * 0.0025) * 1.6;
        player.inAir = inAir;
        return speed;
    }
    const SAVE_KEY = 'mocean.progress.v1';
    const progress = { level: 1, xp: 0 };
    function xpNeeded(level) { return Math.floor(30 * Math.pow(level, 1.35)); }
    function applyLevelStats() {
        player.size = 20 + Math.min(progress.level - 1, 15) * 0.8;
    }
    function saveProgress() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
        }
        catch (err) { }
    }
    function loadProgress() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw)
                return;
            const d = JSON.parse(raw);
            if (Number.isFinite(d.level) && d.level >= 1) {
                progress.level = Math.min(99, Math.floor(d.level));
                progress.xp = clamp(Math.floor(d.xp || 0), 0, xpNeeded(progress.level) - 1);
            }
        }
        catch (err) { }
    }
    const levelValEl = document.getElementById('levelVal');
    const xpTextEl = document.getElementById('xpText');
    const xpFillEl = document.getElementById('xpFill');
    const levelBannerEl = document.getElementById('levelup-banner');
    const levelBannerNumEl = document.getElementById('luLevel');
    function updateXPUI() {
        const need = xpNeeded(progress.level);
        levelValEl.textContent = progress.level;
        xpTextEl.textContent = `${progress.xp} / ${need} XP`;
        xpFillEl.style.width = (progress.xp / need * 100).toFixed(1) + '%';
    }
    function popText(text, cls) {
        const el = document.createElement('div');
        el.className = 'xp-pop' + (cls ? ' ' + cls : '');
        el.textContent = text;
        el.style.left = (app.screen.width / 2 + rand(-26, 26)) + 'px';
        el.style.top = (app.screen.height / 2 - 46 - player.size) + 'px';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1200);
    }
    let popAcc = 0, popLabel = '', popTimer = null;
    function queueXPPop(amount, label) {
        popAcc += amount;
        if (label)
            popLabel = label;
        if (popTimer)
            return;
        popTimer = setTimeout(() => {
            popText(`+${popAcc} XP` + (popLabel ? `  ${popLabel}` : ''), popLabel ? 'flip' : '');
            popAcc = 0;
            popLabel = '';
            popTimer = null;
        }, 200);
    }
    function showLevelUp() {
        levelBannerNumEl.textContent = progress.level;
        levelBannerEl.classList.remove('show');
        void levelBannerEl.offsetWidth;
        levelBannerEl.classList.add('show');
        burstBubbles(player.x, player.y, 22);
        playLevelUp();
    }
    function addXP(amount, label) {
        if (!(amount > 0))
            return;
        progress.xp += amount;
        let leveled = false;
        while (progress.xp >= xpNeeded(progress.level)) {
            progress.xp -= xpNeeded(progress.level);
            progress.level++;
            leveled = true;
        }
        if (leveled) {
            applyLevelStats();
            showLevelUp();
        }
        queueXPPop(amount, label);
        updateXPUI();
        saveProgress();
    }
    function awardFlip(xp) { addXP(xp, 'Flip!'); }
    function resetProgress() {
        progress.level = 1;
        progress.xp = 0;
        if (typeof dungeons !== 'undefined')
            dungeons.resetUpgrades();
        applyLevelStats();
        updateXPUI();
        saveProgress();
    }
    // xp and minimum level for each edible fish
    const EDIBLE = {
        school: { xp: 6, minLevel: 1 },
        parrotfish: { xp: 14, minLevel: 2 },
        seahorse: { xp: 12, minLevel: 2 },
        lionfish: { xp: 18, minLevel: 3 },
        pufferfish: { xp: 22, minLevel: 3 },
        blobfish: { xp: 32, minLevel: 5 },
        oarfish: { xp: 45, minLevel: 7 },
        swordfish: { xp: 70, minLevel: 9 }
    };
    let lastTooBigMsg = 0;
    function tooBigMessage(minLevel) {
        const now = performance.now();
        if (now - lastTooBigMsg < 1400)
            return;
        lastTooBigMsg = now;
        popText(`Need level ${minLevel}`, 'warn');
    }
    function eatenEffect(x, y, xp) {
        burstBubbles(x, y, 6);
        player.chomp = 1;
        hideHoverLabel();
        playBlip();
        addXP(xp);
    }
    function checkEating() {
        if (!gameStarted || arrival || player.y < SURFACE_Y + 6)
            return;
        const formSize = player.size * dungeons.look().size;
        const effLevel = progress.level + dungeons.levelBonus();
        const mouthX = player.x + Math.cos(player.displayAngle) * formSize * 0.55;
        const mouthY = player.y + Math.sin(player.displayAngle) * formSize * 0.55;
        const reach = formSize * 0.85 * dungeons.eatMul();
        const school = EDIBLE.school;
        for (let si = schools.length - 1; si >= 0; si--) {
            const sc = schools[si];
            const roughR = reach + 70;
            if (dist2(sc.x, sc.y, mouthX, mouthY) > roughR * roughR)
                continue;
            for (let mi = sc.members.length - 1; mi >= 0; mi--) {
                const m = sc.members[mi];
                const rr = reach + m.size * 0.8;
                if (dist2(m.g.x, m.g.y, mouthX, mouthY) < rr * rr) {
                    if (effLevel < school.minLevel) {
                        tooBigMessage(school.minLevel);
                        continue;
                    }
                    eatenEffect(m.g.x, m.g.y, school.xp);
                    creaturesLayer.removeChild(m.g);
                    m.g.destroy();
                    sc.members.splice(mi, 1);
                }
            }
            if (sc.members.length === 0)
                schools.splice(si, 1);
        }
        for (let i = npcs.length - 1; i >= 0; i--) {
            const n = npcs[i];
            const def = EDIBLE[n.type];
            if (!def)
                continue;
            const rr = reach + n.size * 0.7;
            if (dist2(n.x, n.y, mouthX, mouthY) < rr * rr) {
                if (effLevel < def.minLevel) {
                    tooBigMessage(def.minLevel);
                    continue;
                }
                eatenEffect(n.x, n.y, def.xp);
                destroyNpc(n);
                npcs.splice(i, 1);
            }
        }
    }
    loadProgress();
    applyLevelStats();
    updateXPUI();
    let bubbles = [];
    const BUBBLE_POP_FRAMES = 9;
    function inBubbleWater(x, y) {
        if (inSkyRealm(y))
            return true;
        return (y >= SURFACE_Y + 20 && y <= floorY(x) - 4) || (y <= INV_SURFACE_Y - 20 && y >= invFloorY(x) + 4);
    }
    function makeBubble(x, y, r, speed, bright) {
        const inv = y < INV_SURFACE_Y / 2 && !inSkyRealm(y);
        return { x, y, r, r0: r, speed, wobble: rand(0, Math.PI * 2), wobSpeed: rand(0.8, 1.5), bright, age: 0, pop: 0,
            dir: inv ? -1 : 1, surf: inv ? INV_SURFACE_Y : inSkyRealm(y) ? -1e9 : SURFACE_Y };
    }
    function spawnBubble(nearPlayer) {
        if (dungeons.active)
            return;
        const W = app.screen.width, H = app.screen.height;
        let x, y;
        if (nearPlayer) {
            const back = player.size * 1.6;
            x = player.x - Math.cos(player.displayAngle) * back + rand(-5, 5);
            y = player.y - Math.sin(player.displayAngle) * back + rand(-5, 5);
        }
        else {
            x = player.x + rand(-W * 0.75, W * 0.75);
            y = player.y < INV_SURFACE_Y / 2 && !inSkyRealm(player.y) ? player.y - H * 0.55 - rand(0, 80)
                : player.y + H * 0.55 + rand(0, 80);
        }
        if (!inBubbleWater(x, y))
            return;
        const r = nearPlayer ? rand(1.2, 3.2) : (Math.random() < 0.15 ? rand(4, 6.5) : rand(1.5, 3.8));
        bubbles.push(makeBubble(x, y, r, rand(0.4, 1.3), nearPlayer));
        if (bubbles.length > 260)
            bubbles.shift();
    }
    function spawnVentBubbles(dt) {
        if (dungeons.active)
            return;
        const W = app.screen.width, H = app.screen.height;
        if (player.y + H * 0.5 + 160 < floorY(player.x))
            return;
        const spacing = 540;
        const first = Math.floor((player.x - W * 0.7) / spacing), last = Math.floor((player.x + W * 0.7) / spacing);
        for (let i = first; i <= last; i++) {
            if (hash(i * 7.31 + 2.2) > Bio.ventRate(i * spacing))
                continue;
            const vx = i * spacing + hash(i * 3.7) * 200;
            if (Math.random() < 0.09 * dt) {
                const bx = vx + rand(-5, 5);
                bubbles.push(makeBubble(bx, floorY(bx) - 4, rand(1.2, 3.4), rand(0.5, 1.1), false));
            }
        }
    }
    function updateBubbles(dt) {
        const bn = performance.now();
        const W = app.screen.width, H = app.screen.height;
        for (const b of bubbles) {
            b.age += dt;
            if (b.pop > 0) {
                b.pop += dt;
                continue;
            }
            b.y -= b.dir * (b.speed * 0.7 + b.r0 * 0.12) * dt;
            b.r = Math.min(b.r0 * 1.45, b.r + b.r0 * 0.0007 * dt);
            const c = water.current(b.x, b.y, bn);
            const wig = Math.sin(bn * 0.0045 * b.wobSpeed + b.wobble) * 0.3 * (0.45 + b.r0 * 0.12);
            b.x += (wig + c.x * 0.4) * dt;
            if (b.dir > 0 ? b.y <= b.surf : b.y >= b.surf)
                b.pop = 0.01;
        }
        bubbles = bubbles.filter(b => b.pop < BUBBLE_POP_FRAMES
            && Math.abs(b.x - player.x) < W * 1.5 && Math.abs(b.y - player.y) < H * 1.5);
    }
    function redrawBubbles() {
        bubblesG.clear();
        const bn = performance.now();
        for (const b of bubbles) {
            if (b.pop > 0) {
                const f = b.pop / BUBBLE_POP_FRAMES;
                bubblesG.lineStyle(1.2, 0xffffff, (1 - f) * 0.55);
                bubblesG.moveTo(b.x + b.r * (1 + f * 1.1), b.surf);
                bubblesG.drawCircle(b.x, b.surf, b.r * (1 + f * 1.1));
                for (let k = 0; k < 4; k++) {
                    const a = -Math.PI * (0.15 + k * 0.23);
                    bubblesG.moveTo(b.x + Math.cos(a) * b.r * (1 + f), b.surf + Math.sin(a) * b.r * (1 + f) * b.dir);
                    bubblesG.lineTo(b.x + Math.cos(a) * b.r * (1.6 + f * 2), b.surf + Math.sin(a) * b.r * (1.6 + f * 2) * b.dir);
                }
                continue;
            }
            const fade = Math.min(1, b.age / 18);
            const a = (b.bright ? 0.6 : 0.34) * fade;
            const sq = Math.sin(bn * 0.009 * b.wobSpeed + b.wobble) * 0.11;
            bubblesG.lineStyle(1.2, 0xdff6ff, a);
            bubblesG.drawEllipse(b.x, b.y, b.r * (1 + sq), b.r * (1 - sq));
            if (b.r > 2.2) {
                bubblesG.lineStyle(1, 0xffffff, Math.min(1, a * 1.3));
                bubblesG.moveTo(b.x + Math.cos(Math.PI * 1.1) * b.r * 0.66, b.y + Math.sin(Math.PI * 1.1) * b.r * 0.66);
                bubblesG.arc(b.x, b.y, b.r * 0.66, Math.PI * 1.1, Math.PI * 1.55);
                bubblesG.lineStyle(0);
                bubblesG.beginFill(0xffffff, a * 0.7);
                bubblesG.drawCircle(b.x + b.r * 0.38, b.y + b.r * 0.36, Math.max(0.6, b.r * 0.1));
                bubblesG.endFill();
            }
        }
    }
    let splashes = [];
    function spawnSplash(x, y) {
        splashes.push({ x, y, t: 0, life: 30 });
        for (let i = 0; i < 9; i++) {
            bubbles.push(makeBubble(x + rand(-12, 12), y + (y < INV_SURFACE_Y / 2 ? -1 : 1) * rand(3, 12), rand(1, 3.2), rand(0.7, 2.0), true));
        }
    }
    function burstBubbles(x, y, count) {
        for (let i = 0; i < count; i++) {
            bubbles.push(makeBubble(x + rand(-14, 14), y + rand(-10, 10), rand(1.2, 3.6), rand(0.8, 2.2), true));
        }
        if (bubbles.length > 260)
            bubbles.splice(0, bubbles.length - 260);
    }
    function updateSplashes(dt) {
        for (const sp of splashes)
            sp.t += dt;
        splashes = splashes.filter(sp => sp.t < sp.life);
    }
    function redrawSplashes() {
        splashG.clear();
        for (const sp of splashes) {
            const f = sp.t / sp.life;
            const r = 6 + f * 36;
            splashG.lineStyle(2, 0xffffff, (1 - f) * 0.55);
            splashG.drawEllipse(sp.x, sp.y, r, r * 0.32);
        }
    }
    const Fish = MoceanFish({
        creaturesLayer, rand, randi, clamp, lerp, lerpAngle, ROUND,
        WORLD_TOP_MARGIN, floorY, attachHoverLabel,
        get options() { return options; }
    });
    const { drawFishShape, SHARK_COLORS, schools, spawnSchool, updateSchool, destroySchool, spawnJellyfish, updateJelly, spawnCrab, updateCrab, spawnTurtle, updateTurtle, spawnShark, updateShark, spawnOctopus, updateOctopus, spawnSeahorse, updateSeahorse, spawnStingray, updateStingray, spawnEel, updateEel, spawnStarfish, updateStarfish, spawnSeaUrchin, updateSeaUrchin, spawnPufferfish, updatePufferfish, spawnMantaRay, updateMantaRay, spawnSquid, updateSquid, spawnAnglerfish, updateAnglerfish, spawnNarwhal, updateNarwhal, spawnHammerhead, updateHammerhead, spawnIsopod, updateIsopod, spawnLionfish, updateLionfish, spawnCuttlefish, updateCuttlefish, spawnParrotfish, updateParrotfish, spawnBlobfish, updateBlobfish, spawnSeaDragon, updateSeaDragon, spawnWhale, updateWhale, spawnDolphin, updateDolphin, spawnSwordfish, updateSwordfish, spawnNautilus, updateNautilus, spawnSeaSnake, updateSeaSnake, spawnSunfish, updateSunfish, spawnDumboOctopus, updateDumboOctopus, spawnGoblinShark, updateGoblinShark, spawnOarfish, updateOarfish, spawnManatee, updateManatee, spawnPrismKoi, updatePrismKoi, spawnCloudray, updateCloudray, spawnStarwhale, updateStarwhale } = Fish;
    let npcs = [];
    const SPAWN_RADIUS_MIN = 700;
    const SPAWN_RADIUS_MAX = 1300;
    const DESPAWN_RADIUS = 2100;
    const MAX_NPCS = 120;
    const MAX_SCHOOLS = 12;
    let spawnTimer = 0;
    function totalCreatureCount() {
        let n = npcs.length;
        for (const s of schools)
            n += s.members.length;
        return n;
    }
    function trySpawn(dt) {
        spawnTimer -= dt;
        if (spawnTimer > 0)
            return;
        const spawnRateMult = options.difficulty === 'hard' ? 1.4 : (options.difficulty === 'peaceful' ? 0.75 : 1);
        spawnTimer = rand(30, 90) / spawnRateMult;
        if (totalCreatureCount() >= MAX_NPCS)
            return;
        const angle = rand(0, Math.PI * 2);
        const d = rand(SPAWN_RADIUS_MIN, SPAWN_RADIUS_MAX);
        let x = player.x + Math.cos(angle) * d;
        let y = clamp(player.y + Math.sin(angle) * d, WORLD_TOP_MARGIN + 40, 7500);
        const r = Math.random();
        if (player.y <= INV_SURFACE_Y && r < 0.045) {
            npcs.push(spawnPrismKoi(x, clamp(y, INV_SURFACE_Y - 1400, INV_SURFACE_Y - 80)));
        }
        else if (player.y <= INV_SURFACE_Y && r < 0.075) {
            npcs.push(spawnCloudray(x, clamp(y, INV_SURFACE_Y - 1400, INV_SURFACE_Y - 80)));
        }
        else if (player.y <= INV_SURFACE_Y && r < 0.09) {
            npcs.push(spawnStarwhale(x, clamp(y, INV_SURFACE_Y - 1400, INV_SURFACE_Y - 80)));
        }
        else if (r < 0.18 && schools.length < MAX_SCHOOLS) {
            spawnSchool(x, y);
        }
        else if (r < 0.24) {
            npcs.push(spawnJellyfish(x, clamp(y, WORLD_TOP_MARGIN + 60, 7000)));
        }
        else if (r < 0.29) {
            npcs.push(spawnCrab(x));
        }
        else if (r < 0.34) {
            npcs.push(spawnTurtle(x, y));
        }
        else if (r < 0.39) {
            npcs.push(spawnOctopus(x, y));
        }
        else if (r < 0.43) {
            npcs.push(spawnSeahorse(x, y));
        }
        else if (r < 0.47) {
            npcs.push(spawnStingray(x, y));
        }
        else if (r < 0.51) {
            npcs.push(spawnEel(x, clamp(y, WORLD_TOP_MARGIN + 40, 7500)));
        }
        else if (r < 0.55) {
            npcs.push(spawnStarfish(x));
        }
        else if (r < 0.59) {
            npcs.push(spawnSeaUrchin(x, y));
        }
        else if (r < 0.63) {
            npcs.push(spawnPufferfish(x, y));
        }
        else if (r < 0.66) {
            npcs.push(spawnMantaRay(x, y));
        }
        else if (r < 0.69) {
            npcs.push(spawnSquid(x, y));
        }
        else if (r < 0.72) {
            npcs.push(spawnAnglerfish(x, y));
        }
        else if (r < 0.75) {
            npcs.push(spawnNarwhal(x, y));
        }
        else if (r < 0.78) {
            npcs.push(spawnHammerhead(x, y));
        }
        else if (r < 0.81) {
            npcs.push(spawnIsopod(x, y));
        }
        else if (r < 0.84) {
            npcs.push(spawnLionfish(x, y));
        }
        else if (r < 0.87) {
            npcs.push(spawnCuttlefish(x, y));
        }
        else if (r < 0.90) {
            npcs.push(spawnParrotfish(x, y));
        }
        else if (r < 0.93) {
            npcs.push(spawnBlobfish(x, y));
        }
        else if (r < 0.96) {
            npcs.push(spawnSeaDragon(x, y));
        }
        else if (r < 0.97) {
            npcs.push(spawnOarfish(x, y));
        }
        else if (r < 0.975) {
            npcs.push(spawnManatee(x, y));
        }
        else if (r < 0.98) {
            npcs.push(spawnWhale(x, clamp(y, WORLD_TOP_MARGIN + 80, 3000)));
        }
        else if (r < 0.985) {
            npcs.push(spawnDolphin(x, clamp(y, WORLD_TOP_MARGIN + 60, 2500)));
        }
        else if (r < 0.989) {
            npcs.push(spawnSwordfish(x, clamp(y, WORLD_TOP_MARGIN + 80, 3500)));
        }
        else if (r < 0.992) {
            npcs.push(spawnNautilus(x, clamp(y, 2000, 7500)));
        }
        else if (r < 0.994) {
            npcs.push(spawnSeaSnake(x, clamp(y, 1500, 7500)));
        }
        else if (r < 0.9955) {
            npcs.push(spawnSunfish(x, clamp(y, WORLD_TOP_MARGIN + 80, 3000)));
        }
        else if (r < 0.9965) {
            npcs.push(spawnDumboOctopus(x, clamp(y, 5000, 7500)));
        }
        else if (r < 0.9975) {
            npcs.push(spawnGoblinShark(x, clamp(y, 4000, 7500)));
        }
        else if (options.difficulty !== 'peaceful') {
            npcs.push(spawnShark(x, y));
        }
        if (options.difficulty === 'hard' && Math.random() < 0.12 && totalCreatureCount() < MAX_NPCS) {
            npcs.push(spawnShark(player.x + Math.cos(angle + 1) * d, y));
        }
    }
    function destroyNpc(n) { creaturesLayer.removeChild(n.g); n.g.destroy(); }
    const BOTTOM_DWELLERS = { crab: 1, starfish: 1, seahub: 1, isopod: 1 };
    // nothing gets drawn sunk into the seabed: crawlers stand on it, swimmers are held just above
    function restOnSeabed() {
        for (const n of npcs) {
            const crawls = BOTTOM_DWELLERS[n.type], floor = floorY(n.x);
            if (!crawls && n.y < floor - 300)
                continue;
            const b = n.g.getLocalBounds(), sin = Math.sin(n.g.rotation) * n.g.scale.x, cos = Math.cos(n.g.rotation) * n.g.scale.y;
            let low = 0;
            for (const x of [b.x, b.x + b.width])
                for (const y of [b.y, b.y + b.height])
                    low = Math.max(low, x * sin + y * cos);
            // a box around a tilted or spiky body reaches a bit past what you see
            low *= crawls ? 0.82 : 1;
            if (crawls)
                n.g.y = floor - low + 2;
            else if (n.g.y + low > floor)
                n.y = n.g.y = floor - low;
        }
    }
    function updateNPCs(dt) {
        const cnow = performance.now();
        for (const n of npcs) {
            if (BOTTOM_DWELLERS[n.type])
                continue;
            const c = water.current(n.x, n.y, cnow);
            n.x += c.x * 0.5 * dt;
            if (n.targetX !== undefined)
                n.targetX += c.x * 0.5 * dt;
        }
        for (const n of npcs) {
            if (n.type === 'jelly')
                updateJelly(n, dt);
            else if (n.type === 'crab')
                updateCrab(n, dt);
            else if (n.type === 'turtle')
                updateTurtle(n, dt);
            else if (n.type === 'shark')
                updateShark(n, dt);
            else if (n.type === 'octopus')
                updateOctopus(n, dt);
            else if (n.type === 'seahorse')
                updateSeahorse(n, dt);
            else if (n.type === 'stingray')
                updateStingray(n, dt);
            else if (n.type === 'eel')
                updateEel(n, dt);
            else if (n.type === 'starfish')
                updateStarfish(n, dt);
            else if (n.type === 'seahub')
                updateSeaUrchin(n, dt);
            else if (n.type === 'pufferfish')
                updatePufferfish(n, dt);
            else if (n.type === 'mantaray')
                updateMantaRay(n, dt);
            else if (n.type === 'squid')
                updateSquid(n, dt);
            else if (n.type === 'anglerfish')
                updateAnglerfish(n, dt);
            else if (n.type === 'narwhal')
                updateNarwhal(n, dt);
            else if (n.type === 'hammerhead')
                updateHammerhead(n, dt);
            else if (n.type === 'isopod')
                updateIsopod(n, dt);
            else if (n.type === 'lionfish')
                updateLionfish(n, dt);
            else if (n.type === 'cuttlefish')
                updateCuttlefish(n, dt);
            else if (n.type === 'parrotfish')
                updateParrotfish(n, dt);
            else if (n.type === 'blobfish')
                updateBlobfish(n, dt);
            else if (n.type === 'seadragon')
                updateSeaDragon(n, dt);
            else if (n.type === 'oarfish')
                updateOarfish(n, dt);
            else if (n.type === 'manatee')
                updateManatee(n, dt);
            else if (n.type === 'prismkoi')
                updatePrismKoi(n, dt);
            else if (n.type === 'cloudray')
                updateCloudray(n, dt);
            else if (n.type === 'starwhale')
                updateStarwhale(n, dt);
            else if (n.type === 'whale')
                updateWhale(n, dt);
            else if (n.type === 'dolphin')
                updateDolphin(n, dt);
            else if (n.type === 'swordfish')
                updateSwordfish(n, dt);
            else if (n.type === 'nautilus')
                updateNautilus(n, dt);
            else if (n.type === 'seasnake')
                updateSeaSnake(n, dt);
            else if (n.type === 'sunfish')
                updateSunfish(n, dt);
            else if (n.type === 'dumbooctopus')
                updateDumboOctopus(n, dt);
            else if (n.type === 'goblinshark')
                updateGoblinShark(n, dt);
        }
        npcs = npcs.filter(n => {
            const tooFar = dist2(n.x, n.y, player.x, player.y) > DESPAWN_RADIUS * DESPAWN_RADIUS;
            const expired = n.type === 'shark' && n.life <= 0;
            if (tooFar || expired) {
                destroyNpc(n);
                return false;
            }
            return true;
        });
        for (const s of schools)
            updateSchool(s, dt);
        for (let i = schools.length - 1; i >= 0; i--) {
            if (dist2(schools[i].x, schools[i].y, player.x, player.y) > DESPAWN_RADIUS * DESPAWN_RADIUS) {
                destroySchool(schools[i]);
                schools.splice(i, 1);
            }
        }
    }
    // things on the bottom borrow the colour of the sand they stand in, and sink into it a little
    let sandTint = 0;
    const toSand = (c) => Bio.mixHex(c, sandTint, 0.42);
    const sandy = new Proxy(decorG, {
        get(target, key) {
            if (key === 'beginFill')
                return (c, a) => target.beginFill(toSand(c), a);
            if (key === 'lineStyle')
                return (w, c, a) => typeof w === 'object' ? target.lineStyle({ ...w, color: toSand(w.color) }) : c === undefined ? target.lineStyle(w) : target.lineStyle(w, toSand(c), a);
            const v = target[key];
            return typeof v === 'function' ? v.bind(target) : v;
        }
    });
    function sandDrift(x, half, high) {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
            const px = x - half + half * i / 4;
            pts.push(px, floorY(px) - Math.sin(i / 8 * Math.PI) * high);
        }
        for (let i = 8; i >= 0; i--) {
            const px = x - half + half * i / 4;
            pts.push(px, floorY(px) + 8);
        }
        driftG.lineStyle(0);
        driftG.beginFill(Bio.bandColor(x, 0));
        driftG.drawPolygon(pts);
        driftG.endFill();
        driftG.lineStyle(1.2, Bio.sparkleAt(x), 0.3);
        driftG.moveTo(pts[0], pts[1]);
        for (let i = 2; i <= 16; i += 2)
            driftG.lineTo(pts[i], pts[i + 1]);
        driftG.lineStyle(0);
    }
    function drawSeafloorAndDecor(time) {
        terrainG.clear();
        decorG.clear();
        driftG.clear();
        const left = Math.floor((-world.x - 100) / 24) * 24;
        const right = Math.ceil((-world.x + app.screen.width + 100) / 24) * 24;
        const bottom = -world.y + app.screen.height + 200;
        const cellSize = 70;
        const firstCell = Math.floor(left / cellSize) - 1;
        const lastCell = Math.floor(right / cellSize) + 1;
        const BAND_OFFS = [0, 34, 96, 210, 420], STRIP = 24;
        const bandEdge = (wx, off) => floorY(wx) + off + Math.sin(wx * 0.013 + off) * off * 0.06;
        BAND_OFFS.forEach((off, bi) => {
            for (let wx = left; wx < right; wx += STRIP) {
                const x2 = wx + STRIP;
                terrainG.beginFill(Bio.bandColor(wx + STRIP / 2, bi));
                terrainG.drawPolygon([wx - 1, bandEdge(wx - 1, off), x2 + 1.5, bandEdge(x2 + 1.5, off), x2 + 1.5, bottom, wx - 1, bottom]);
                terrainG.endFill();
            }
        });
        const spark = Bio.sparkleAt(player.x);
        lipG.clear();
        for (let wx = left; wx < right; wx += STRIP) {
            for (const [w, al, down] of [[18, 0.3, 2], [10, 0.6, 4]]) {
                lipG.lineStyle(w, Bio.bandColor(wx + STRIP / 2, 0), al);
                lipG.moveTo(wx, floorY(wx) + down);
                lipG.lineTo(wx + STRIP, floorY(wx + STRIP) + down);
            }
        }
        // everything above the seabed: plants are clipped to this
        const above = [left - 300, -20000, right + 300, -20000];
        for (let wx = right + 300; wx >= left - 300; wx -= 6)
            above.push(wx, floorY(wx) + 1);
        decorMask.clear();
        decorMask.beginFill(0xffffff);
        decorMask.drawPolygon(above);
        decorMask.endFill();
        terrainG.lineStyle(1, spark, 0.12);
        for (let r = 1; r <= 3; r++) {
            terrainG.moveTo(left, floorY(left) + r * 14);
            for (let wx = left; wx <= right; wx += 24) {
                terrainG.lineTo(wx, floorY(wx) + r * 14 + Math.sin(wx * 0.045 + r * 2.1) * 2.5);
            }
        }
        terrainG.lineStyle(0);
        for (let i = firstCell; i <= lastCell; i++) {
            for (let k = 0; k < 3; k++) {
                const px = i * cellSize + hash(i * 5.17 + k * 1.9) * cellSize;
                const py = floorY(px) + 8 + hash(i * 2.3 + k * 7.1) * 70;
                terrainG.beginFill(spark, 0.14);
                terrainG.drawCircle(px, py, 1 + hash(i + k * 3.3) * 1.6);
                terrainG.endFill();
            }
        }
        terrainG.lineStyle(1.5, spark, 0.4);
        terrainG.moveTo(left, floorY(left));
        for (let wx = left; wx <= right; wx += 24) {
            terrainG.lineTo(wx, floorY(wx));
        }
        for (let i = firstCell; i <= lastCell; i++) {
            const h = hash(i * 1.7 + 0.3);
            const wx = i * cellSize + hash(i * 2.91) * 30;
            const fy = floorY(wx);
            const kind = Bio.decorFor(Bio.at(wx), h);
            // nothing grows where a cave mound stands
            if (kind === 'crack' && !dungeons.DUNGEONS.some((d) => !d.floatY && Math.abs(wx - d.x) < 330)) {
                // a crack is part of the ground itself, so it goes over the sand
                Bio.drawDecor(driftG, kind, wx, fy, hash(i * 3.3 + 0.7), time);
            }
            else if (kind && !dungeons.DUNGEONS.some((d) => !d.floatY && Math.abs(wx - d.x) < 330)) {
                sandTint = Bio.bandColor(wx, 0);
                Bio.drawDecor(sandy, kind, wx, fy, hash(i * 3.3 + 0.7), time);
                sandDrift(wx, 26 + hash(i * 4.1) * 18, 7 + hash(i * 6.3) * 5);
            }
        }
        // and whatever crawls down there is dusted with the same sand
        for (const n of npcs) {
            if (!BOTTOM_DWELLERS[n.type])
                continue;
            const sand = Bio.bandColor(n.x, 0);
            n.g.tint = Bio.mixHex(0xffffff, sand, 0.5);
            driftG.lineStyle(0);
            driftG.beginFill(0x000000, 0.16);
            driftG.drawEllipse(n.x, floorY(n.x) + 2, 22, 5);
            driftG.endFill();
            sandDrift(n.x, 24, 6);
        }
    }
    function hslToHex(h, s, l) {
        h = (h % 360) / 360;
        let r, g, b;
        if (s === 0) {
            r = g = b = l;
        }
        else {
            const hue2rgb = (p, q, t) => {
                if (t < 0)
                    t += 1;
                if (t > 1)
                    t -= 1;
                if (t < 1 / 6)
                    return p + (q - p) * 6 * t;
                if (t < 1 / 2)
                    return q;
                if (t < 2 / 3)
                    return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1 / 3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1 / 3);
        }
        return rgbToHex([Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]);
    }
    function drawSurfaceLine(time) {
        surfaceG.clear();
        const left = player.x - app.screen.width / 2 - 50;
        const right = player.x + app.screen.width / 2 + 50;
        if (SURFACE_Y < player.y - app.screen.height / 2 - 50 || SURFACE_Y > player.y + app.screen.height / 2 + 50)
            return;
        surfaceG.lineStyle(2, 0xffffff, 0.35);
        surfaceG.moveTo(left, SURFACE_Y + Math.sin(left * 0.02 + time * 0.002) * 4);
        for (let wx = left; wx <= right; wx += 16) {
            surfaceG.lineTo(wx, SURFACE_Y + Math.sin(wx * 0.02 + time * 0.002) * 4);
        }
    }
    function drawWaterOverlay(time) {
        waterOverlayG.clear();
        const W = app.screen.width;
        const H = app.screen.height;
        const surfY = world.y;
        if (surfY > H)
            return;
        const top = Math.max(0, surfY);
        if (player.y < 800) {
            const causticAlpha = Math.max(0, 0.08 - Math.max(player.y, 0) / 10000);
            waterOverlayG.lineStyle(1, 0xffffff, causticAlpha);
            for (let i = 0; i < 12; i++) {
                const cx = ((i * 120 + time * 0.02 + player.x * 0.1) % (W + 200)) - 100;
                const cy = top + 20 + Math.sin(time * 0.001 + i) * 30;
                waterOverlayG.moveTo(cx, cy);
                waterOverlayG.quadraticCurveTo(cx + 40, cy + 20, cx + 80, cy - 10);
                waterOverlayG.quadraticCurveTo(cx + 120, cy - 30, cx + 160, cy + 10);
            }
        }
        if (player.y < 400) {
            const rayAlpha = Math.max(0, 0.035 - Math.max(player.y, 0) / 8000) * (0.4 + 0.6 * getDaylight(time));
            waterOverlayG.beginFill(0xffffff, rayAlpha);
            for (let i = 0; i < 5; i++) {
                const rx = ((i * 200 + time * 0.008) % (W + 300)) - 150;
                waterOverlayG.moveTo(rx, top);
                waterOverlayG.lineTo(rx + 30, top);
                waterOverlayG.lineTo(rx + 80, H);
                waterOverlayG.lineTo(rx + 20, H);
                waterOverlayG.closePath();
            }
            waterOverlayG.endFill();
        }
    }
    const waterBg = document.getElementById('water-bg');
    function drawSky(now) {
        skyG.clear();
        const W = app.screen.width, H = app.screen.height;
        const surfY = world.y;
        if (surfY <= 0)
            return;
        const day = getDaylight(now);
        const br = options.brightness;
        let zenith, horizon;
        if (day < 0.5) {
            const t = day / 0.5;
            zenith = lerpColor(SKY_NIGHT_TOP, SKY_DUSK_TOP, t);
            horizon = lerpColor(SKY_NIGHT_HOR, SKY_DUSK_HOR, t);
        }
        else {
            const t = (day - 0.5) / 0.5;
            zenith = lerpColor(SKY_DUSK_TOP, SKY_DAY_TOP, t);
            horizon = lerpColor(SKY_DUSK_HOR, SKY_DAY_HOR, t);
        }
        const scale = (c) => rgbToHex([clamp(Math.round(c[0] * br), 0, 255), clamp(Math.round(c[1] * br), 0, 255), clamp(Math.round(c[2] * br), 0, 255)]);
        const cut = clamp(surfY - 8, 0, H);
        const BAND = 16;
        for (let y = 0; y < cut; y += BAND) {
            const alt = clamp((surfY - (y + BAND / 2)) / SKY_HEIGHT, 0, 1);
            skyG.beginFill(scale(lerpColor(horizon, zenith, Math.pow(alt, 0.75))));
            skyG.drawRect(0, y, W, Math.min(BAND, cut - y) + 1);
            skyG.endFill();
        }
        if (day < 0.4 && cut > 0) {
            const a = (0.4 - day) / 0.4;
            for (let i = 0; i < 44; i++) {
                const tw = 0.55 + 0.45 * Math.sin(now * 0.002 + i * 1.7);
                skyG.beginFill(0xffffff, a * tw * 0.85);
                skyG.drawCircle(hash(i * 1.3) * W, hash(i * 2.7 + 5) * cut, 0.6 + hash(i * 4.1) * 1.1);
                skyG.endFill();
            }
        }
        if (cut < H) {
            const left = player.x - W / 2;
            const pts = [0, cut, W, cut];
            const steps = Math.ceil(W / 16);
            for (let i = 0; i <= steps; i++) {
                const sx = W - W * (i / steps);
                const wy = surfY + Math.sin((left + sx) * 0.02 + now * 0.002) * 4;
                pts.push(sx, Math.min(H + 2, Math.max(cut, wy)));
            }
            skyG.beginFill(scale(horizon));
            skyG.drawPolygon(pts);
            skyG.endFill();
        }
    }
    function updateWaterBackground(now) {
        const H = app.screen.height;
        const surfY = world.y;
        const startY = Math.max(0, surfY);
        const day = getDaylight(now);
        const br = (0.42 + 0.58 * day) * options.brightness * Bio.lightAt(player.x);
        const tint = Bio.tintAt(player.x);
        const stops = [];
        let firstColor = null;
        const N = 4;
        for (let i = 0; i <= N; i++) {
            const sy = startY + (H - startY) * (i / N);
            const depthFrac = clamp((player.y + (sy - H / 2)) / 8000, 0, 1);
            const c = colorAtDepthFraction(depthFrac);
            const adj = [clamp(Math.round(c[0] * br * tint[0]), 0, 255), clamp(Math.round(c[1] * br * tint[1]), 0, 255), clamp(Math.round(c[2] * br * tint[2]), 0, 255)];
            if (i === 0)
                firstColor = rgbToCss(adj);
            stops.push(`${rgbToCss(adj)} ${sy.toFixed(1)}px`);
        }
        if (startY > 0)
            stops.unshift(`${firstColor} 0px`);
        waterBg.style.background = `linear-gradient(to bottom, ${stops.join(', ')})`;
    }
    const clockEl = document.getElementById('daynight-clock');
    function updateClock() {
        const cycleTime = getCycleTime(performance.now());
        const totalHours = cycleTime * 24;
        const hours = Math.floor(totalHours);
        const minutes = Math.floor((totalHours - hours) * 60);
        const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        clockEl.textContent = timeStr;
    }
    const options = {
        volume: 1.0,
        brightness: 1.0,
        difficulty: 'normal'
    };
    let audioCtx = null;
    let masterGain = null;
    let droneNodes = null;
    /* your own sound files, from the sounds folder. if one is missing, the built-in sound plays */
    const soundFiles = {};
    for (const name of ['blip', 'levelup', 'drone', 'boss']) {
        const attempt = (ext) => {
            const a = new Audio('sounds/' + name + '.' + ext);
            a.preload = 'auto';
            a.addEventListener('canplaythrough', () => {
                soundFiles[name] = a;
                // the hum may already be running on the built-in tone: swap to the file
                if (name === 'drone' && droneNodes) {
                    droneNodes.osc1.stop();
                    droneNodes.osc2.stop();
                    droneNodes = null;
                    startDrone();
                }
            }, { once: true });
            if (ext === 'mp3')
                a.addEventListener('error', () => attempt('wav'), { once: true });
        };
        attempt('mp3');
    }
    function playFile(name) {
        const a = soundFiles[name];
        if (!a)
            return false;
        const copy = a.cloneNode(); // lets the same sound overlap itself
        copy.volume = options.volume * 0.5;
        copy.play().catch(() => { });
        return true;
    }
    function ensureAudio() {
        if (audioCtx)
            return;
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = options.volume * 0.5;
            masterGain.connect(audioCtx.destination);
            startDrone();
        }
        catch (err) {
            audioCtx = null;
        }
    }
    function startDrone() {
        if (!audioCtx || droneNodes)
            return;
        const own = soundFiles.drone;
        if (own) {
            own.loop = true;
            own.volume = options.volume * 0.5;
            own.play().catch(() => { });
            return;
        }
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const droneGain = audioCtx.createGain();
        osc1.type = 'sine';
        osc1.frequency.value = 55;
        osc2.type = 'sine';
        osc2.frequency.value = 82.5;
        droneGain.gain.value = 0.18;
        osc1.connect(droneGain);
        osc2.connect(droneGain);
        droneGain.connect(masterGain);
        osc1.start();
        osc2.start();
        droneNodes = { osc1, osc2, droneGain };
    }
    function playBlip() {
        if (!audioCtx || playFile('blip'))
            return;
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(rand(500, 900), t);
        osc.frequency.exponentialRampToValueAtTime(rand(900, 1400), t + 0.12);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.2);
    }
    function playLevelUp() {
        if (!audioCtx || playFile('levelup'))
            return;
        const t0 = audioCtx.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            const t = t0 + i * 0.09;
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(t);
            osc.stop(t + 0.3);
        });
    }
    function setVolume(v) {
        options.volume = clamp(v, 0, 1);
        if (masterGain)
            masterGain.gain.value = options.volume * 0.5;
        if (soundFiles.drone)
            soundFiles.drone.volume = options.volume * 0.5;
        if (lotanMusicAudio)
            lotanMusicAudio.volume = options.volume;
    }
    const LOTAN_BOSS_MUSIC_URL = '';
    let lotanMusicAudio = null;
    function stopLotanMusic() {
        if (lotanMusicAudio) {
            lotanMusicAudio.pause();
            lotanMusicAudio.currentTime = 0;
            lotanMusicAudio = null;
        }
    }
    function startLotanMusic() {
        stopLotanMusic();
        const url = LOTAN_BOSS_MUSIC_URL || soundFiles.boss?.src;
        if (!url)
            return;
        try {
            lotanMusicAudio = new Audio(url);
            lotanMusicAudio.loop = true;
            lotanMusicAudio.volume = options.volume;
            const playPromise = lotanMusicAudio.play();
            if (playPromise && playPromise.catch)
                playPromise.catch(() => { });
        }
        catch (err) {
            lotanMusicAudio = null;
        }
    }
    window.MoceanFinalMusicStart = startLotanMusic;
    window.MoceanFinalMusicStop = stopLotanMusic;
    const titleScreenEl = document.getElementById('title-screen');
    const optionsScreenEl = document.getElementById('options-screen');
    const playButtonEl = document.getElementById('play-button');
    const optionsButtonEl = document.getElementById('options-button');
    const backButtonEl = document.getElementById('back-button');
    const volumeSliderEl = document.getElementById('volume-slider');
    const brightnessSliderEl = document.getElementById('brightness-slider');
    const difficultySelectEl = document.getElementById('difficulty-select');
    const DIFF_KEY = 'mocean.difficulty.v1';
    try {
        const saved = localStorage.getItem(DIFF_KEY);
        if (saved === 'peaceful' || saved === 'normal' || saved === 'hard') {
            options.difficulty = saved;
            difficultySelectEl.value = saved;
        }
    }
    catch (err) { }
    const pregameHideTargets = ['hud', 'touch-controls', 'chat-button'];
    function setPregameVisible(visible) {
        for (const id of pregameHideTargets) {
            const el = document.getElementById(id);
            if (!el)
                continue;
            el.classList.toggle('pregame-hidden', !visible);
        }
    }
    setPregameVisible(false);
    let optionsOpenedFromTitle = true;
    function openOptions(fromTitle) {
        optionsOpenedFromTitle = fromTitle;
        optionsScreenEl.classList.remove('screen-hidden');
        optionsScreenEl.classList.add('screen-active');
        if (fromTitle) {
            titleScreenEl.classList.add('screen-hidden');
            titleScreenEl.classList.remove('screen-active');
        }
    }
    function closeOptions() {
        optionsScreenEl.classList.add('screen-hidden');
        optionsScreenEl.classList.remove('screen-active');
        if (optionsOpenedFromTitle) {
            titleScreenEl.classList.remove('screen-hidden');
            titleScreenEl.classList.add('screen-active');
        }
    }
    function startGame() {
        if (gameStarted)
            return;
        gameStarted = true;
        ingameOptionsEl.hidden = false;
        spectateEl.hidden = true;
        startArrival();
        ensureAudio();
        titleScreenEl.classList.add('screen-hidden');
        titleScreenEl.classList.remove('screen-active');
        setPregameVisible(true);
    }
    playButtonEl.addEventListener('click', startGame);
    const ingameOptionsEl = document.getElementById('ingame-options');
    ingameOptionsEl.addEventListener('click', () => { ingameOptionsEl.blur(); openOptions(false); });
    optionsButtonEl.addEventListener('click', () => openOptions(true));
    backButtonEl.addEventListener('click', closeOptions);
    volumeSliderEl.addEventListener('input', (e) => {
        setVolume(e.target.value / 100);
    });
    brightnessSliderEl.addEventListener('input', (e) => {
        options.brightness = clamp(e.target.value / 100, 0.5, 1.5);
    });
    difficultySelectEl.addEventListener('change', (e) => {
        options.difficulty = e.target.value;
        try {
            localStorage.setItem(DIFF_KEY, options.difficulty);
        }
        catch (err) { }
        if (options.difficulty === 'peaceful') {
            for (let i = npcs.length - 1; i >= 0; i--) {
                if (npcs[i].type === 'shark') {
                    destroyNpc(npcs[i]);
                    npcs.splice(i, 1);
                }
            }
        }
    });
    playerG.visible = false;
    const commandPromptEl = document.getElementById('command-prompt');
    const commandOutputEl = document.getElementById('command-output');
    const commandInputEl = document.getElementById('command-input');
    function printLine(text, cls) {
        const line = document.createElement('div');
        line.className = 'line' + (cls ? ' ' + cls : '');
        line.textContent = text;
        commandOutputEl.appendChild(line);
        commandOutputEl.scrollTop = commandOutputEl.scrollHeight;
    }
    function openCommandPrompt(prefill) {
        commandOpen = true;
        commandPromptEl.classList.remove('command-hidden');
        commandInputEl.value = prefill || '';
        commandInputEl.focus();
        keys.up = keys.down = keys.left = keys.right = keys.space = false;
    }
    // others see dots over your head while you write. commands don't count
    let typingTimer;
    function setTyping(on) {
        clearTimeout(typingTimer);
        mp.setTyping(on);
        if (on)
            typingTimer = setTimeout(() => mp.setTyping(false), 5000);
    }
    commandInputEl.addEventListener('input', () => {
        const v = commandInputEl.value;
        setTyping(!!v.trim() && v.charAt(0) !== '/');
    });
    function closeCommandPrompt() {
        setTyping(false);
        commandOpen = false;
        commandPromptEl.classList.add('command-hidden');
        commandInputEl.blur();
    }
    commandInputEl.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
            const raw = commandInputEl.value.trim();
            commandInputEl.value = '';
            setTyping(false);
            if (raw.length === 0 || raw === '/') {
                closeCommandPrompt();
                return;
            }
            if (raw.charAt(0) === '/') {
                printLine('> ' + (/^\/devkey\s/i.test(raw) ? '/devkey ****' : raw), 'echo');
                runCommand(raw);
            }
            else {
                const errs = mp.chat(raw);
                for (const [text, cls] of errs)
                    printLine(text, cls);
                if (!errs.length)
                    closeCommandPrompt();
            }
        }
        else if (e.key === 'Escape') {
            closeCommandPrompt();
        }
    });
    const chatButtonEl = document.getElementById('chat-button');
    chatButtonEl.addEventListener('click', () => {
        chatButtonEl.blur();
        if (commandOpen)
            closeCommandPrompt();
        else if (gameStarted)
            openCommandPrompt('');
    });
    // keep the text box above the on-screen keyboard
    if (window.visualViewport) {
        const lift = () => {
            const hidden = window.innerHeight - visualViewport.height - visualViewport.offsetTop;
            commandPromptEl.style.bottom = Math.max(0, hidden) + 'px';
        };
        visualViewport.addEventListener('resize', lift);
        visualViewport.addEventListener('scroll', lift);
    }
    document.addEventListener('pointerdown', (e) => {
        if (commandOpen && !commandPromptEl.contains(e.target) && e.target !== chatButtonEl)
            closeCommandPrompt();
    }, true);
    const COMMAND_LIST = [
        'help', 'clear', 'depth', 'teleport', 'tp', 'speed', 'spawn', 'clearcreatures',
        'time', 'weather', 'flip', 'coords', 'fact', '8ball', 'roll', 'coinflip', 'rename',
        'level', 'xp', 'resetprogress', 'quest', 'dungeon', 'cave', 'biome', 'sky', 'inverted', 'space', 'sun', 'moon',
        'debug', 'unlockall', 'noclip', 'nessie', 'sage', 'party', 'bossroom', 'unlockfx', 'pvp', 'name', 'nick', 'who', 'tags', 'mp', 'devkey', 'grant', 'revoke', 'devs'
    ];
    const DEV_ONLY = ['xp', 'dungeon', 'cave', 'unlockall', 'noclip', 'nessie', 'sage', 'bossroom'];
    const OWNER_ONLY = ['grant', 'revoke', 'devs'];
    const FUN_FACTS = [
        'The blue whale\'s heart alone can weigh as much as a small car.',
        'Octopuses have three hearts and blue blood.',
        'The deepest part of the ocean is the Mariana Trench, nearly 11,000m down.',
        'A group of jellyfish is called a smack.',
        'Sharks have been around longer than trees.',
        'Some fish can change sex during their lifetime.',
        'The ocean produces over half of the world\'s oxygen.',
        'Seahorses are famously the species where males carry the young.',
        'Pufferfish can inflate to several times their normal size in seconds.',
        'Starfish don\'t have brains or blood.'
    ];
    const MAGIC_8BALL = [
        'It is certain.', 'Without a doubt.', 'Yes, definitely.', 'You may rely on it.',
        'Ask again later.', 'Cannot predict now.', 'Concentrate and ask again.',
        'Don\'t count on it.', 'My reply is no.', 'Outlook not so good.', 'Very doubtful.'
    ];
    const SPAWNABLE = {
        jellyfish: (x, y) => spawnJellyfish(x, y),
        crab: (x) => spawnCrab(x),
        turtle: (x, y) => spawnTurtle(x, y),
        octopus: (x, y) => spawnOctopus(x, y),
        seahorse: (x, y) => spawnSeahorse(x, y),
        stingray: (x, y) => spawnStingray(x, y),
        eel: (x, y) => spawnEel(x, y),
        starfish: (x) => spawnStarfish(x),
        seahub: (x, y) => spawnSeaUrchin(x, y),
        pufferfish: (x, y) => spawnPufferfish(x, y),
        shark: (x, y) => spawnShark(x, y),
        school: (x, y) => { spawnSchool(x, y); return null; },
        mantaray: (x, y) => spawnMantaRay(x, y),
        squid: (x, y) => spawnSquid(x, y),
        anglerfish: (x, y) => spawnAnglerfish(x, y),
        narwhal: (x, y) => spawnNarwhal(x, y),
        hammerhead: (x, y) => spawnHammerhead(x, y),
        isopod: (x, y) => spawnIsopod(x, y),
        lionfish: (x, y) => spawnLionfish(x, y),
        cuttlefish: (x, y) => spawnCuttlefish(x, y),
        parrotfish: (x, y) => spawnParrotfish(x, y),
        blobfish: (x, y) => spawnBlobfish(x, y),
        seadragon: (x, y) => spawnSeaDragon(x, y),
        oarfish: (x, y) => spawnOarfish(x, y),
        manatee: (x, y) => spawnManatee(x, y),
        whale: (x, y) => spawnWhale(x, y),
        dolphin: (x, y) => spawnDolphin(x, y),
        swordfish: (x, y) => spawnSwordfish(x, y),
        nautilus: (x, y) => spawnNautilus(x, y),
        seasnake: (x, y) => spawnSeaSnake(x, y),
        sunfish: (x, y) => spawnSunfish(x, y),
        dumbooctopus: (x, y) => spawnDumboOctopus(x, y),
        goblinshark: (x, y) => spawnGoblinShark(x, y)
    };
    function runCommand(raw) {
        const parts = raw.split(/\s+/);
        const cmd = parts[0].toLowerCase().replace(/^\//, '');
        const args = parts.slice(1);
        playBlip();
        if ((cmd === 'xp' || cmd === 'dungeon' || cmd === 'cave' || cmd === 'devroom' || cmd === 'unlockall' || cmd === 'noclip' || cmd === 'nessie' || cmd === 'sage' || cmd === 'bossroom') && !mp.isDev()) {
            printLine('You need dev permissions to use /' + cmd + '.', 'err');
            return;
        }
        switch (cmd) {
            case 'debug': {
                toggleDevMenu();
                break;
            }
            case 'help': {
                printLine('Available commands:', 'info');
                printLine(COMMAND_LIST.filter(c => (!DEV_ONLY.includes(c) || mp.isDev()) && (!OWNER_ONLY.includes(c) || mp.isOwner())).join(', '), 'info');
                printLine('Type without a leading / to chat online. Press / for commands, Enter to chat.', 'info');
                break;
            }
            case 'quest': {
                if (args[0] === 'reset' && mp.isDev()) {
                    quest.reset();
                    printLine('Sidequest reset.', 'ok');
                }
                else
                    printLine(quest.status(), 'info');
                break;
            }
            case 'pvp': {
                const a = (args[0] || '').toLowerCase();
                powers.toggle(a === 'on' ? true : a === 'off' ? false : !mp.pvp);
                break;
            }
            case 'devroom': { // not listed in /help on purpose
                for (const [text, cls] of dungeons.command(['devroom']))
                    printLine(text, cls);
                if (commandOpen)
                    closeCommandPrompt();
                break;
            }
            case 'dungeon':
            case 'cave': {
                for (const [text, cls] of dungeons.command(args))
                    printLine(text, cls);
                break;
            }
            case 'sky':
            case 'inverted':
            case 'space':
            case 'sun':
            case 'moon': {
                if ((cmd === 'sky' || cmd === 'inverted' || cmd === 'space') && dungeons.active)
                    dungeons.command(['exit']);
                for (const [text, cls] of sky.command(cmd, args))
                    printLine(text, cls);
                break;
            }
            case 'biome':
            case 'biomes': {
                const n = parseInt(args[0], 10);
                if (n >= 1 && n <= Bio.list.length) {
                    if (dungeons.active)
                        dungeons.command(['exit']);
                    const b = Bio.list[n - 1];
                    player.x = b.start === -Infinity ? 0 : b.start + 900;
                    player.y = 700;
                    player.vx = player.vy = 0;
                    printLine(`Teleported to the ${b.name}.`, 'ok');
                }
                else {
                    printLine('Biomes, west to east (/biome <1-' + Bio.list.length + '> teleports):', 'info');
                    Bio.list.forEach((b, i) => printLine(`${i + 1}. ${b.name}: caves ${b.caves[0]}-${b.caves[1]}, ` +
                        (b.start === -Infinity ? 'everything west of the first cave' : `starts ${Math.round(b.start / 8)} m east`), Bio.at(player.x) === b ? 'ok' : 'info'));
                }
                break;
            }
            case 'clear': {
                commandOutputEl.innerHTML = '';
                break;
            }
            case 'depth': {
                if (player.y <= INV_SURFACE_Y)
                    printLine(`Upturned depth: ${Math.round((INV_SURFACE_Y - player.y) / 8)}m (swim up to go deeper)`, 'ok');
                else if (player.y < SURFACE_Y)
                    printLine(`Altitude: ${Math.round((SURFACE_Y - player.y) / 8)}m`, 'ok');
                else
                    printLine(`Current depth: ${Math.max(0, Math.round((player.y - SURFACE_Y) / 8))}m`, 'ok');
                break;
            }
            case 'coords': {
                printLine(`x=${Math.round(player.x)} y=${Math.round(player.y)}`, 'ok');
                break;
            }
            case 'teleport':
            case 'tp': {
                if (args[0] === 'surface') {
                    player.y = SURFACE_Y + 10;
                    player.vy = 0;
                    printLine('Teleported to the surface.', 'ok');
                }
                else if (args[0] === 'seafloor' || args[0] === 'floor') {
                    player.y = floorY(player.x) - 60;
                    player.vy = 0;
                    printLine('Teleported to the seafloor.', 'ok');
                }
                else if (args.length >= 2 && !isNaN(+args[0]) && !isNaN(+args[1])) {
                    player.x = +args[0];
                    player.y = +args[1];
                    player.vx = 0;
                    player.vy = 0;
                    printLine(`Teleported to (${args[0]}, ${args[1]}).`, 'ok');
                }
                else {
                    printLine('Usage: /tp surface | /tp seafloor | /tp <x> <y>', 'err');
                }
                break;
            }
            case 'speed': {
                const v = parseFloat(args[0]);
                if (isNaN(v) || v <= 0) {
                    printLine('Usage: /speed <number, e.g. 9>', 'err');
                    break;
                }
                player.maxSpeed = clamp(v, 1, 40);
                printLine(`Max speed set to ${player.maxSpeed}.`, 'ok');
                break;
            }
            case 'spawn': {
                const what = (args[0] || '').toLowerCase();
                const fn = SPAWNABLE[what];
                if (!fn) {
                    printLine('Spawnable: ' + Object.keys(SPAWNABLE).join(', '), 'err');
                    break;
                }
                const sx = player.x + rand(-160, 160);
                const sy = clamp(player.y + rand(-100, 100), WORLD_TOP_MARGIN + 40, 7500);
                const n = fn(sx, sy);
                if (n)
                    npcs.push(n);
                printLine(`Spawned a ${what} nearby.`, 'fun');
                break;
            }
            case 'clearcreatures': {
                for (const n of npcs)
                    destroyNpc(n);
                npcs = [];
                for (const s of schools)
                    destroySchool(s);
                schools.length = 0;
                printLine('Cleared all creatures.', 'ok');
                break;
            }
            case 'time': {
                printLine(getDaylight(performance.now()) >= 0.5 ? 'It is currently day.' : 'It is currently night.', 'info');
                break;
            }
            case 'weather': {
                const opts = ['Calm currents.', 'A gentle drift today.', 'Sun rays piercing the surface.', 'Murky and still.', 'Bubbles rising steadily.'];
                printLine(opts[randi(0, opts.length - 1)], 'fun');
                break;
            }
            case 'flip': {
                player.flipping = true;
                player.flipProgress = 0;
                player.flipDir = Math.random() < 0.5 ? 1 : -1;
                player.flipCounts = false;
                printLine('Flip!', 'fun');
                break;
            }
            case 'fact': {
                printLine(FUN_FACTS[randi(0, FUN_FACTS.length - 1)], 'fun');
                break;
            }
            case '8ball': {
                if (args.length === 0) {
                    printLine('Ask the 8-ball a question, e.g. /8ball will I find a shark?', 'err');
                    break;
                }
                printLine(MAGIC_8BALL[randi(0, MAGIC_8BALL.length - 1)], 'fun');
                break;
            }
            case 'roll': {
                const sides = parseInt(args[0]) || 6;
                printLine(`You rolled a ${randi(1, Math.max(2, sides))} (d${sides}).`, 'fun');
                break;
            }
            case 'coinflip': {
                printLine(Math.random() < 0.5 ? 'Heads!' : 'Tails!', 'fun');
                break;
            }
            case 'level': {
                printLine(`Level ${progress.level} - ${progress.xp} / ${xpNeeded(progress.level)} XP`, 'ok');
                break;
            }
            case 'xp': {
                const v = parseInt(args[0]);
                if (isNaN(v) || v <= 0) {
                    printLine('Usage: /xp <amount>', 'err');
                    break;
                }
                addXP(v);
                printLine(`Gave ${v} XP.`, 'ok');
                break;
            }
            case 'unlockall': {
                dungeons.command(['unlockall']);
                quest.max();
                if (progress.level < 30) {
                    progress.level = 30;
                    progress.xp = 0;
                    applyLevelStats();
                    updateXPUI();
                    saveProgress();
                }
                printLine('Every ability unlocked.', 'ok');
                break;
            }
            case 'noclip': {
                player.noclip = !player.noclip;
                if (!player.noclip)
                    dungeons.command(['unstick']);
                printLine('Walk through walls ' + (player.noclip ? 'on.' : 'off.'), 'ok');
                break;
            }
            case 'nessie': {
                if (dungeons.active)
                    dungeons.command(['exit']);
                if (realm.active || player.y < SURFACE_Y) {
                    player.y = 900;
                    player.vx = player.vy = 0;
                }
                nessie.summon();
                printLine('The Loch Ness Monster is here.', 'fun');
                break;
            }
            case 'sage': {
                if (dungeons.active)
                    dungeons.command(['exit']);
                if (realm.active || player.y < SURFACE_Y) {
                    player.y = 900;
                    player.vx = player.vy = 0;
                }
                quest.summonSage();
                printLine('The Tide Sage drifts over.', 'fun');
                break;
            }
            case 'unlockfx': {
                setTimeout(() => dungeons.preview(args[0]), 100);
                break;
            }
            case 'bossroom': {
                dungeons.bossRoom(Number(args[0]) || undefined);
                break;
            }
            case 'resetprogress': {
                resetProgress();
                printLine('Level and XP reset.', 'ok');
                break;
            }
            case 'rename': {
                if (args.length === 0) {
                    printLine('Usage: /rename <new name>', 'err');
                    break;
                }
                const name = args.join(' ').slice(0, 24);
                document.getElementById('title-text').textContent = name;
                document.getElementById('title-text').setAttribute('data-text', name);
                printLine(`Renamed the game to "${name}". (cosmetic, title screen only)`, 'fun');
                break;
            }
            case 'name':
            case 'nick':
            case 'who':
            case 'players':
            case 'online':
            case 'tags':
            case 'mp':
            case 'multiplayer':
            case 'devkey':
            case 'grant':
            case 'revoke':
            case 'devs':
            case 'party': {
                for (const [text, cls] of mp.command(cmd, args))
                    printLine(text, cls);
                break;
            }
            default: {
                printLine(`Unknown command: ${cmd}. Type /help for a list.`, 'err');
            }
        }
    }
    window.addEventListener('keydown', (e) => {
        if (commandOpen && e.key === 'Escape') {
            closeCommandPrompt();
        }
    });
    const depthValEl = document.getElementById('depthVal');
    const biomeLabelEl = document.createElement('div');
    biomeLabelEl.id = 'biome-label';
    document.getElementById('hud').insertBefore(biomeLabelEl, document.getElementById('daynight-clock'));
    const biomeBannerEl = document.createElement('div');
    biomeBannerEl.id = 'biome-banner';
    biomeBannerEl.innerHTML = '<div class="bb-small">Entering</div><div class="bb-big"></div>';
    document.body.appendChild(biomeBannerEl);
    let lastPlace = Bio.at(player.x).name;
    const hudLabelEl = document.querySelector('#hud .label');
    function updateHUD() {
        let hudLabel = 'Depth', hudVal;
        if (dungeons.active)
            hudVal = dungeons.depth();
        else if (inSkyRealm(player.y)) {
            hudLabel = 'Height';
            hudVal = Math.round((realm.HOME.y - player.y) / 8);
        }
        else if (player.y <= SPACE_Y) {
            hudLabel = 'Altitude';
            hudVal = Math.round((SURFACE_Y - player.y) / 8);
        }
        else if (player.y <= INV_SURFACE_Y) {
            hudLabel = 'Depth (upturned)';
            hudVal = Math.round((INV_SURFACE_Y - player.y) / 8);
        }
        else if (player.y < SURFACE_Y) {
            hudLabel = 'Altitude';
            hudVal = Math.round((SURFACE_Y - player.y) / 8);
        }
        else
            hudVal = Math.max(0, Math.round((player.y - SURFACE_Y) / 8));
        depthValEl.textContent = hudVal;
        if (hudLabelEl && hudLabelEl.textContent !== hudLabel)
            hudLabelEl.textContent = hudLabel;
        if (dungeons.active) {
            biomeLabelEl.textContent = dungeons._state ? dungeons._state.d.name : '';
            return;
        }
        if (inSkyRealm(player.y)) {
            biomeLabelEl.textContent = 'Endless Sky';
            return;
        }
        const b = Bio.at(player.x);
        const zone = sky.zoneAt(player.y, player.x);
        const place = (zone && zone !== 'Sea Breeze') ? zone : b.name;
        if (biomeLabelEl.textContent !== place)
            biomeLabelEl.textContent = place;
        if (place !== lastPlace) {
            lastPlace = place;
            if (gameStarted) {
                biomeBannerEl.children[1].textContent = place;
                biomeBannerEl.classList.remove('show');
                void biomeBannerEl.offsetWidth;
                biomeBannerEl.classList.add('show');
            }
        }
    }
    const water = MoceanWater({
        app, world, player, view, creaturesLayer, getDaylight, rand, clamp,
        inCave: () => dungeons.active,
        isWet: () => isWet(player.y) && !inSkyRealm(player.y), waterDepth: waterDepthPx,
        isInverted: () => player.y <= INV_SURFACE_Y && !inSkyRealm(player.y), invSurfaceY: INV_SURFACE_Y
    });
    const dungeons = MoceanDungeons({
        realm: () => realm,
        attack: (id) => mp.attack(id, player.displayAngle),
        usePower: (id) => {
            const used = majic.use(id) || powers.use(id);
            if (used)
                mp.attack(id, player.displayAngle);
            return used;
        },
        armed: () => majic.armed(), slash: () => { const cut = majic.slash(); if (cut)
            mp.attack('sword', player.displayAngle); return cut; },
        onClear: () => mp.sendCaves(),
        died: (x, y, r) => mp.died(x, y, r),
        pvpOn: () => mp.pvp, bossNear: () => nessie.near(), ultimaTier: () => quest.tier,
        onCast: (id) => mp.attack(id, player.displayAngle),
        cast: (id) => anim.play(id), aim: (a) => powers.aim(a),
        seaBeam: (a, len, dmg) => nessie.beam(player.x, player.y, a, len, dmg),
        app, world, player, keys, view, rand, randi, clamp, lerpAngle, floorY,
        terrainG, bubblesG, playerG, PLAYER_COLORS, SHARK_COLORS, drawFishShape,
        addXP, popText, burstBubbles, playBlip,
        getLevel: () => progress.level,
        getDifficulty: () => options.difficulty,
        mouseScreen, showHoverLabel, hideHoverLabel,
        isStarted: () => gameStarted && !arrival,
        hideWhenInside(inside) {
            for (const o of [skyG, terrainG, decorG, driftG, creaturesLayer, surfaceG, waterOverlayG])
                o.visible = !inside;
        }
    });
    function getMouth() {
        const formSize = player.size * dungeons.look().size;
        return {
            x: player.x + Math.cos(player.displayAngle) * formSize * 0.55,
            y: player.y + Math.sin(player.displayAngle) * formSize * 0.55,
            reach: formSize * 0.85 * dungeons.eatMul()
        };
    }
    const sky = MoceanSky({
        app, world, player, creaturesLayer, skyG, Bio, getDaylight, getCycleTime, rand, randi, clamp, lerp, lerpAngle,
        floorY, inCave: () => dungeons.active, drawFishShape, attachHoverLabel, burstBubbles,
        eaten: eatenEffect, getMouth, getBrightness: () => options.brightness,
        isStarted: () => gameStarted && !arrival, ROUND
    });
    const mp = MoceanMultiplayer({
        app, world, player, view, creaturesLayer, drawFishShape, lerpAngle, clamp,
        look: () => dungeons.look(),
        inCave: () => dungeons.active,
        onParty: (members, theirs, keep, seed) => dungeons.party(members, theirs, keep, seed),
        caveId: () => dungeons.coId(),
        coState: () => dungeons.coState(),
        coApply: (s) => dungeons.coApply(s),
        myCaves: () => dungeons.ownCaves(),
        myHearts: () => !dungeons.active && nessie.near() ? [nessie.state.hearts, nessie.max] : dungeons.hearts(),
        isStarted: () => gameStarted && !arrival,
        isCommandOpen: () => commandOpen,
        print: (text, cls) => printLine(text, cls),
        onShot: (x, y, vx, vy, kind) => powers.ghostShot(x, y, vx, vy, kind),
        onHurt: (by, dmg, x, y) => powers.hurt(by, dmg, x, y)
    });
    const quest = MoceanQuest({ app, world, player, floorY, burstBubbles, popText, playBlip, cleared: (id) => dungeons.cave.owns(id) });
    const nessie = MoceanNessie({
        died: (x, y, r) => mp.died(x, y, r),
        app, g: lochNessG, label: lochNessLabel, player, floorY, burstBubbles, popText, addXP, playBlip,
        shielded: () => dungeons.cave.shielded() || powers.charging(),
        onDefeat: () => quest.nessieDown(),
        power: () => dungeons.cave.power(),
        peaceful: () => options.difficulty === 'peaceful'
    });
    const anim = MoceanAnim({ world, player });
    const powers = MoceanPowers({
        boss: nessie,
        ultimaTier: () => quest.tier,
        app, world, player, floorY, burstBubbles, popText,
        print: (text, cls) => printLine(text, cls),
        inCave: () => dungeons.active,
        isStarted: () => gameStarted && !arrival,
        cave: dungeons.cave,
        net: {
            pvp: () => mp.pvp, setPvp: (on) => mp.setPvp(on), connected: () => mp.connected,
            foes: () => mp.foes(), shot: mp.shot, hit: mp.hit, down: mp.down
        }
    });
    const majic = MoceanMajic({
        world, player, keys, floorY, burstBubbles, popText, playBlip,
        aim: (a) => powers.aim(a),
        inCave: () => dungeons.active,
        cave: dungeons.cave, boss: nessie
    });
    const realm = MoceanRealm({
        app, world, player, drawFishShape, burstBubbles, popText, playBlip,
        inCave: () => dungeons.active,
        isStarted: () => gameStarted && !arrival,
        opened: () => dungeons.cave.seaCleared(),
        mouth: getMouth, eaten: eatenEffect
    });
    // the phone's fire button, only there while PvP is on
    const shootButtonEl = document.getElementById('shoot-button');
    let shootHeld;
    const stopShooting = () => clearInterval(shootHeld);
    shootButtonEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        stopShooting();
        dungeons.activate('shoot');
        shootHeld = setInterval(() => dungeons.activate('shoot'), 320);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
        shootButtonEl.addEventListener(type, stopShooting);
    // main loop
    let bubbleSpawnTimer = 0;
    /* TITLE VIEW: the real sea, following whoever is online */
    const SPAWN = { x: player.x, y: player.y };
    const spectateEl = document.getElementById('spectate');
    const spectateTextEl = document.getElementById('spectate-text');
    const spectateNextEl = document.getElementById('spectate-next');
    spectateNextEl.addEventListener('click', () => mp.nextTarget(performance.now()));
    /* ARRIVAL: glide from the title view to where you appear */
    const arrivalEl = document.getElementById('arrival');
    let arrival = null, arrivedAt = 0;
    function startArrival() {
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        arrival = { x: player.x, y: player.y, start: performance.now(), ms: still ? 1 : 2200 };
        player.vx = player.vy = 0;
        arrivalEl.textContent = 'Heading to ' + Bio.at(SPAWN.x).name + ' \u00B7 ' + Math.round(SPAWN.y / 8) + ' m';
        arrivalEl.hidden = false;
    }
    /* bubbles spiral in where you're headed, then you burst out of them */
    const spawnG = new PIXI.Graphics();
    world.addChild(spawnG);
    function drawSpawn(now) {
        spawnG.clear();
        playerG.alpha = 1;
        playerG.scale.set(1);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return;
        if (arrival) {
            const t = Math.min(1, (now - arrival.start) / arrival.ms);
            playerG.alpha = 0;
            for (let i = 0; i < 36; i++) {
                const lane = i % 3, a = i * 2.4 + t * t * 9, d = (1 - t) * (170 + lane * 70) + 8;
                spawnG.lineStyle(1.5, lane ? 0xcfe8ff : 0xffd194, 0.25 + t * 0.75);
                spawnG.drawCircle(SPAWN.x + Math.cos(a) * d, SPAWN.y + Math.sin(a) * d * 0.8, 3 + lane * 1.5);
            }
            spawnG.lineStyle(2.5, 0xffd194, t * 0.8);
            spawnG.drawCircle(SPAWN.x, SPAWN.y, 12 + (1 - t) * 90);
            return;
        }
        const k = arrivedAt ? (now - arrivedAt) / 1100 : 1;
        if (k >= 1)
            return;
        // pop in with a little overshoot
        const u = Math.min(1, k * 1.8) - 1;
        playerG.scale.set(Math.max(0.05, 1 + 2.7 * u * u * u + 1.7 * u * u));
        for (let i = 0; i < 3; i++) {
            const q = k * 1.4 - i * 0.2;
            if (q > 0 && q < 1) {
                spawnG.lineStyle(4 * (1 - q) + 1, i === 1 ? 0xffd194 : 0xcfe8ff, 1 - q);
                spawnG.drawCircle(SPAWN.x, SPAWN.y, 15 + q * 180);
            }
        }
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6, d = 30 + Math.sqrt(k) * 130;
            spawnG.lineStyle(3, i % 2 ? 0xff9d5c : 0xffd194, 1 - k);
            spawnG.moveTo(SPAWN.x + Math.cos(a) * d, SPAWN.y + Math.sin(a) * d);
            spawnG.lineTo(SPAWN.x + Math.cos(a) * (d + 24 * (1 - k)), SPAWN.y + Math.sin(a) * (d + 24 * (1 - k)));
        }
    }
    function updateArrival() {
        const t = Math.min(1, (performance.now() - arrival.start) / arrival.ms);
        const k = 1 - Math.pow(1 - t, 3); // ease out
        player.x = lerp(arrival.x, SPAWN.x, k);
        player.y = lerp(arrival.y, SPAWN.y, k);
        player.bob = 0;
        if (t === 1) {
            arrival = null;
            arrivedAt = performance.now();
            playerG.visible = true;
            arrivalEl.textContent = 'You start here \u00B7 ' + Bio.at(SPAWN.x).name;
            burstBubbles(player.x, player.y, 14);
            mp.start();
        }
        return 0;
    }
    function hideArrivalLabel(now) {
        if (arrival || !arrivedAt || now - arrivedAt < 2200)
            return;
        arrivalEl.hidden = true;
        arrivedAt = 0;
    }
    let titleX = SPAWN.x;
    function updateTitleView(dt) {
        const target = mp.spectate(performance.now());
        player.vx = player.vy = player.bob = 0;
        player.inAir = false;
        spectateEl.hidden = !target;
        if (target) {
            player.x = target.x;
            player.y = target.y - app.screen.height * 0.22; // keep them below the buttons
            const label = 'Watching ' + target.name;
            if (spectateTextEl.textContent !== label)
                spectateTextEl.textContent = label;
            spectateNextEl.hidden = target.others < 1;
        }
        else {
            titleX += 1.2 * dt; // nobody to watch: wander through the deeper water
            player.x = titleX;
            player.y = 1200 + Math.sin(performance.now() * 0.00015) * 220; // slow rise and fall
        }
        return 0;
    }
    (function seedWorld() {
        for (let i = 0; i < 7; i++)
            spawnSchool(player.x + rand(-600, 600), rand(900, 1500));
        for (let i = 0; i < 6; i++)
            npcs.push(spawnJellyfish(player.x + rand(-600, 600), rand(900, 1500)));
        for (let i = 0; i < 12; i++) {
            const x = player.x + rand(-900, 900);
            const y = clamp(player.y + rand(-500, 500), 200, 7500);
            const r = Math.random();
            if (r < 0.25)
                spawnSchool(x, y);
            else if (r < 0.38)
                npcs.push(spawnJellyfish(x, y));
            else if (r < 0.48)
                npcs.push(spawnCrab(x));
            else if (r < 0.58)
                npcs.push(spawnOctopus(x, y));
            else if (r < 0.66)
                npcs.push(spawnSeahorse(x, y));
            else if (r < 0.74)
                npcs.push(spawnStingray(x, y));
            else if (r < 0.82)
                npcs.push(spawnStarfish(x));
            else if (r < 0.90)
                npcs.push(spawnSeaUrchin(x, y));
            else
                npcs.push(spawnPufferfish(x, y));
        }
        for (let i = 0; i < 2; i++)
            npcs.push(spawnWhale(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 800, 3000)));
        for (let i = 0; i < 3; i++)
            npcs.push(spawnDolphin(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 400, 2500)));
        for (let i = 0; i < 2; i++)
            npcs.push(spawnSwordfish(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 600, 3500)));
        for (let i = 0; i < 2; i++)
            npcs.push(spawnNautilus(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 2000, 7500)));
        for (let i = 0; i < 2; i++)
            npcs.push(spawnSeaSnake(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 1500, 7500)));
        for (let i = 0; i < 2; i++)
            npcs.push(spawnSunfish(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 600, 3000)));
        for (let i = 0; i < 2; i++)
            npcs.push(spawnDumboOctopus(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 5000, 7500)));
        for (let i = 0; i < 2; i++)
            npcs.push(spawnGoblinShark(player.x + rand(-900, 900), clamp(player.y + rand(-500, 500), 4000, 7500)));
    })();
    function positionPlayerGraphic() {
        playerG.x = app.screen.width / 2;
        playerG.y = app.screen.height / 2;
    }
    window.addEventListener('resize', positionPlayerGraphic);
    positionPlayerGraphic();
    app.ticker.add((rawDt) => {
        if (dungeons.menuOpen)
            return;
        const dt = Math.min(rawDt, 2.5); // cap dt so lag spikes dont tunnel through walls
        updateTouchInput();
        const speed = !gameStarted ? updateTitleView(dt) : arrival ? updateArrival() : updatePlayer(dt);
        if (!dungeons.active) {
            updateNPCs(dt);
            restOnSeabed();
            if (player.y > -1200)
                trySpawn(dt);
            checkEating();
        }
        dungeons.update(dt);
        powers.update(dt);
        majic.update(dt);
        anim.update(dt);
        if (!dungeons.showing)
            nessie.update(dt, gameStarted && !arrival && !dungeons.active && !realm.active);
        quest.update(gameStarted && !arrival && !dungeons.active && !realm.active);
        const battle = dungeons.active || nessie.near();
        const label = battle ? 'Shoot' : 'Jump';
        if (jumpButtonEl.textContent !== label) {
            jumpButtonEl.textContent = label;
            jumpButtonEl.classList.toggle('battle', battle);
            stopShooting();
        }
        shootButtonEl.hidden = battle || !mp.pvp;
        bubbleSpawnTimer -= dt;
        if (bubbleSpawnTimer <= 0) {
            bubbleSpawnTimer = rand(7, 15);
            spawnBubble(false);
        }
        if (!player.inAir && speed > 1.2 && Math.random() < 0.05 * dt * Math.min(speed / 3, 2))
            spawnBubble(true);
        spawnVentBubbles(dt);
        updateBubbles(dt);
        updateSplashes(dt);
        const lookX = clamp(player.vx * 5, -48, 48), lookY = clamp(player.vy * 4, -34, 34);
        const camEase = 1 - Math.pow(0.9, dt);
        view.ox += (-lookX - view.ox) * camEase;
        view.oy += (-lookY - view.oy) * camEase;
        const eye = dungeons.active && dungeons.focus() || player;
        world.x = -(eye.x - app.screen.width / 2) + view.ox;
        world.y = -(eye.y - app.screen.height / 2) - player.bob + view.oy;
        const now = performance.now();
        const skyward = realm.active;
        if (!dungeons.active && !skyward)
            drawSeafloorAndDecor(now);
        redrawBubbles();
        redrawSplashes();
        if (!dungeons.active && !skyward) {
            drawSurfaceLine(now);
        }
        playerG.x = app.screen.width / 2 + view.ox;
        playerG.y = app.screen.height / 2 + player.bob + view.oy;
        playerG.x += player.x - eye.x;
        playerG.y += player.y - eye.y;
        playerG.rotation = player.flipping
            ? player.displayAngle + player.flipProgress * Math.PI * 2 * player.flipDir
            : player.displayAngle;
        const look = dungeons.look();
        drawFishShape(playerG, player.size * look.size * (1 + player.chomp * 0.18), look.colors, player.tailPhase, speed / player.maxSpeed, player.bank, player.displayAngle);
        drawSpawn(now);
        if (!dungeons.active) {
            drawSky(now);
            updateWaterBackground(now);
        }
        water.update(dt, now, speed);
        sky.update(dt, now);
        realm.update(dt);
        // the seabed, the surface and the water tint belong to the sea, not the sky
        const seaShown = !dungeons.active && !realm.active;
        for (const o of [terrainG, decorG, driftG, creaturesLayer, surfaceG, waterOverlayG])
            o.visible = seaShown;
        mp.update(dt, now);
        hideArrivalLabel(now);
        refreshOceanHover();
        updateHUD();
        updateDebugDisplay();
        updateClock();
    });
})();
