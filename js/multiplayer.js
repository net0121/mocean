"use strict";
(function (global) {
    "use strict";
    const KEY = 'mocean.mp.v1';
    const SEND_MS = 90;
    // leave empty if server.js serves the game itself
    const DEFAULT_SERVER = 'wss://mocean-server.onrender.com';
    function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); }
    function cleanText(s) { return String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140); }
    function hueOf(name) { let h = 0; for (let i = 0; i < name.length; i++)
        h = (h * 31 + name.charCodeAt(i)) % 360; return h; }
    global.MoceanMultiplayer = function (ctx) {
        const { app, world, player, view, creaturesLayer, drawFishShape, lerpAngle, clamp, look } = ctx;
        const cfg = { enabled: true, name: '', tags: true, server: '', devKey: '', tokens: {} };
        try {
            Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}'));
        }
        catch (err) { }
        cfg.name = cleanName(cfg.name) || ('Fish' + (1000 + Math.floor(Math.random() * 9000)));
        const saveCfg = () => { try {
            localStorage.setItem(KEY, JSON.stringify(cfg));
        }
        catch (err) { } };
        if (cfg.devKey === '0121')
            cfg.devKey = ''; // old shared default
        saveCfg();
        // one secret per server, so a server you join can't pose as you on another one
        function tokenFor(url) {
            if (!cfg.tokens[url]) {
                cfg.tokens[url] = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
                saveCfg();
            }
            return cfg.tokens[url];
        }
        function bases() {
            const onPages = /\.github\.io$/i.test(location.hostname);
            const atHome = /^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname);
            let s = String(cfg.server || '').trim() || (atHome ? location.origin : '') || DEFAULT_SERVER || global.MOCEAN_SERVER ||
                (/^https?:$/.test(location.protocol) && !onPages ? location.origin : onPages ? '' : 'http://localhost:3000');
            if (!s)
                return null;
            if (!/^[a-z]+:\/\//i.test(s))
                s = (location.protocol === 'https:' ? 'https://' : 'http://') + s;
            s = s.replace(/\/+$/, '');
            const http = s.replace(/^ws/i, 'http');
            const local = /^https?:\/\/(localhost|127\.|10\.|192\.168\.|\[::1\])/i.test(http);
            return { http, local, ws: http.replace(/^http/i, 'ws') };
        }
        const unreachable = (b) => !b || (navigator.onLine === false && !b.local);
        let started = false, ws = null, connected = false, myId = null, online = 0, role = null;
        let pvp = false, watching = false, targetId = null, targetSince = 0;
        let retryTimer, retries = 0, lastSend = 0, lastKey = '', lastPing = 0, ping = null;
        const remotes = new Map();
        const $ = (id) => document.getElementById(id);
        const titleCountEl = $('online-count'), titleTextEl = $('online-text');
        const input = (id) => $(id);
        const enabledEl = input('mp-enabled-checkbox'), nameEl = input('name-input'), tagsEl = input('name-tags-checkbox'), serverEl = input('server-input');
        const hudEl = document.createElement('div');
        hudEl.id = 'mp-status';
        const hud = $('hud');
        if (hud)
            hud.appendChild(hudEl);
        const feedEl = document.createElement('div');
        feedEl.id = 'chat-feed';
        document.body.appendChild(feedEl);
        function setTitleCount(n) {
            if (!titleCountEl)
                return;
            if (n === null) {
                titleCountEl.className = 'online-count off';
                titleTextEl.textContent = navigator.onLine === false ? 'Offline \u2014 playing solo' : 'Server offline \u2014 playing solo';
            }
            else {
                titleCountEl.className = 'online-count on';
                titleTextEl.textContent = n === 0 ? 'No one online yet \u2014 be the first!' : n === 1 ? '1 player online' : n + ' players online';
            }
        }
        let lastHud = '';
        function setHud() {
            let t = '';
            if (cfg.enabled && started && !unreachable(bases()))
                t = connected ? '\u25CF ' + online + ' online' : '\u25CB connecting\u2026';
            if (t !== lastHud) {
                lastHud = t;
                hudEl.textContent = t;
                hudEl.classList.toggle('live', connected);
                hudEl.style.display = t ? 'block' : 'none';
            }
        }
        function feedAdd(name, text, cls) {
            const d = document.createElement('div');
            d.className = 'feed-line' + (cls ? ' ' + cls : '');
            if (name) {
                const n = document.createElement('span');
                n.className = 'feed-name';
                n.textContent = name + ': ';
                n.style.color = cls === 'me' ? '#ffd194' : `hsl(${hueOf(name)},80%,72%)`;
                d.appendChild(n);
            }
            const t = document.createElement('span');
            t.textContent = text;
            d.appendChild(t);
            feedEl.appendChild(d);
            while (feedEl.children.length > 7)
                feedEl.removeChild(feedEl.firstChild);
            setTimeout(() => { if (d.parentNode)
                d.parentNode.removeChild(d); }, 12000);
        }
        function sysLine(text) { if (watching)
            return; ctx.print(text, 'info'); feedAdd('', text, 'sys'); }
        const remoteLayer = new PIXI.Container();
        world.addChildAt(remoteLayer, world.getChildIndex(creaturesLayer) + 1);
        const tagLayer = new PIXI.Container();
        app.stage.addChild(tagLayer);
        const TAG_STYLE = { fontFamily: 'Roboto Mono, monospace', fontSize: 13, fontWeight: '600', fill: 0xdff6ff, stroke: 0x07151e, strokeThickness: 3 };
        const BUBBLE_STYLE = { fontFamily: 'Roboto Mono, monospace', fontSize: 12, fill: 0xffffff, stroke: 0x07151e, strokeThickness: 3,
            wordWrap: true, wordWrapWidth: 190, align: 'center', lineHeight: 14 };
        function makeTag(name, color) {
            const t = new PIXI.Text(name, Object.assign({}, TAG_STYLE, { fill: color }));
            t.anchor.set(0.5, 1);
            return t;
        }
        function makeBubble() {
            const b = new PIXI.Text('', BUBBLE_STYLE);
            b.anchor.set(0.5, 1);
            b.visible = false;
            return b;
        }
        function tagColor(name) {
            const h = hueOf(name) / 360, s = 0.8, l = 0.76, a = s * Math.min(l, 1 - l);
            const f = (n) => { const k = (n + h * 12) % 12; return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255); };
            return (f(0) << 16) | (f(8) << 8) | f(4);
        }
        function makeDots() { const g = new PIXI.Graphics(); g.visible = false; return g; }
        function drawDots(g, now) {
            g.clear();
            g.lineStyle(0);
            g.beginFill(0x07151e, 0.72);
            g.drawRoundedRect(-17, -9, 34, 18, 9);
            g.endFill();
            for (let i = 0; i < 3; i++) {
                const bounce = Math.max(0, Math.sin(now * 0.008 - i * 0.8));
                g.beginFill(0xdff6ff, 0.55 + 0.45 * bounce);
                g.drawCircle(-9 + i * 9, -bounce * 3, 2.6);
                g.endFill();
            }
        }
        const typingEl = document.createElement('div');
        typingEl.id = 'typing-line';
        document.body.appendChild(typingEl);
        let typing = false;
        function setTyping(on) {
            const next = !!on;
            if (next === typing)
                return;
            typing = next;
            if (connected)
                send({ t: 'typing', on: next });
        }
        const me = { tag: makeTag(cfg.name, 0xffd194), bubble: makeBubble(), dots: makeDots(), bubbleUntil: 0, bubbleAt: 0 };
        me.tag.visible = false;
        tagLayer.addChild(me.tag, me.bubble, me.dots);
        function showBubble(o, text, now) {
            o.bubble.text = text;
            o.bubble.alpha = 1;
            o.bubbleAt = now;
            o.bubbleUntil = now + clamp(3200 + text.length * 55, 3200, 8000);
            o.bubble.visible = true;
        }
        function fadeBubble(o, now) {
            if (!o.bubble.visible)
                return;
            const left = o.bubbleUntil - now;
            if (left <= 0) {
                o.bubble.visible = false;
                return;
            }
            o.bubble.alpha = clamp(left / 600, 0, 1);
        }
        function addRemote(p) {
            if (p.id === myId || remotes.has(p.id))
                return;
            const name = cleanName(p.name) || 'Fish';
            const r = {
                id: p.id, name, x: 0, y: 0, tx: 0, ty: 0, tvx: 0, tvy: 0, a: 0, ta: 0, size: 20, c1: 0xff9d5c, c2: 0xffd194,
                cave: 0, ts: 0, tp: Math.random() * 6, init: false,
                g: new PIXI.Graphics(), tag: makeTag(name, tagColor(name)), bubble: makeBubble(), dots: makeDots(), typing: !!p.typing, pvp: !!p.pvp, foe: { id: p.id, x: 0, y: 0, r: 20, name }, bubbleUntil: 0, bubbleAt: 0
            };
            r.g.visible = false;
            r.tag.visible = false;
            remoteLayer.addChild(r.g, r.tag, r.bubble, r.dots);
            remotes.set(r.id, r);
            setRemoteName(r, name);
            if (p.s)
                applyState(r, p.s);
        }
        function removeRemote(id) {
            const r = remotes.get(id);
            if (!r)
                return;
            remoteLayer.removeChild(r.g, r.tag, r.bubble, r.dots);
            r.g.destroy();
            r.tag.destroy();
            r.bubble.destroy();
            r.dots.destroy();
            remotes.delete(id);
        }
        function clearRemotes() { for (const id of Array.from(remotes.keys()))
            removeRemote(id); }
        // s = [x, y, vx, vy, angle, size, bodyColour, finColour, inCave]
        function applyState(r, s) {
            r.tx = s[0];
            r.ty = s[1];
            r.tvx = s[2];
            r.tvy = s[3];
            r.ta = s[4];
            r.size = s[5];
            r.c1 = s[6];
            r.c2 = s[7];
            r.cave = s[8];
            r.ts = performance.now();
            if (!r.init) {
                r.init = true;
                r.x = r.tx;
                r.y = r.ty;
                r.a = r.ta;
            }
        }
        function setRemoteName(r, name) {
            r.name = name;
            r.tag.text = (r.pvp ? '\u2694 ' : '') + name;
            r.tag.style.fill = tagColor(name);
        }
        function send(obj) { if (ws && ws.readyState === 1)
            ws.send(JSON.stringify(obj)); }
        function connect() {
            if (ws || !cfg.enabled || !started)
                return;
            clearTimeout(retryTimer);
            const b = bases();
            if (!b || unreachable(b))
                return;
            try {
                ws = new WebSocket(b.ws);
            }
            catch (err) {
                ws = null;
                scheduleRetry();
                return;
            }
            const sock = ws;
            sock.onopen = () => { retries = 0; send({ t: 'join', name: cfg.name, key: cfg.devKey, token: tokenFor(b.ws) }); };
            sock.onmessage = (ev) => {
                let m;
                try {
                    m = JSON.parse(ev.data);
                }
                catch (err) {
                    return;
                }
                handle(m);
            };
            sock.onclose = () => {
                if (ws !== sock)
                    return;
                const was = connected;
                ws = null;
                connected = false;
                myId = null;
                role = null;
                ping = null;
                pvp = false;
                clearRemotes();
                members = [];
                ctx.onParty([], []);
                if (was)
                    sysLine('Disconnected from the server.');
                scheduleRetry();
            };
            sock.onerror = () => { };
        }
        // title screen: look in on the ocean without joining it
        function watch() {
            const b = bases();
            if (ws || started || !cfg.enabled || !b || unreachable(b))
                return;
            try {
                ws = new WebSocket(b.ws);
            }
            catch (err) {
                ws = null;
                return;
            }
            const sock = ws;
            sock.onopen = () => send({ t: 'watch' });
            sock.onmessage = (ev) => { try {
                handle(JSON.parse(ev.data));
            }
            catch (err) { } };
            sock.onclose = () => {
                if (ws !== sock)
                    return;
                ws = null;
                watching = false;
                clearRemotes();
            };
            sock.onerror = () => { };
        }
        const visibleRemotes = () => Array.from(remotes.values()).filter(r => r.init && !r.cave);
        function nextTarget(now) {
            const list = visibleRemotes();
            const i = list.findIndex(r => r.id === targetId);
            targetId = list.length ? list[(i + 1) % list.length].id : null;
            targetSince = now;
        }
        function spectate(now) {
            if (!watching)
                return null;
            let r = remotes.get(targetId);
            if (!r || !r.init || r.cave || now - targetSince > 12000) {
                nextTarget(now);
                r = remotes.get(targetId);
            }
            return r ? { x: r.x, y: r.y, name: r.name, others: visibleRemotes().length - 1 } : null;
        }
        function scheduleRetry() {
            clearTimeout(retryTimer);
            if (!cfg.enabled || !started)
                return;
            retryTimer = setTimeout(connect, Math.min(15000, 1000 * Math.pow(2, retries++)));
        }
        function disconnect() {
            clearTimeout(retryTimer);
            watching = false;
            const sock = ws;
            ws = null;
            connected = false;
            myId = null;
            role = null;
            ping = null;
            pvp = false;
            if (sock) {
                try {
                    sock.close();
                }
                catch (err) { }
            }
            members = [];
            ctx.onParty([], []);
            clearRemotes();
        }
        function handle(m) {
            const now = performance.now();
            switch (m.t) {
                case 'watching':
                    watching = true;
                    online = m.n | 0;
                    setTitleCount(online);
                    for (const p of (m.players || []))
                        addRemote(p);
                    return;
                case 'welcome':
                    myId = m.id;
                    connected = true;
                    online = m.n | 0;
                    role = m.role || null;
                    if (m.name && m.name !== cfg.name) {
                        cfg.name = m.name;
                        saveCfg();
                        if (nameEl)
                            nameEl.value = m.name;
                        me.tag.text = m.name;
                    }
                    for (const p of (m.players || []))
                        addRemote(p);
                    lastKey = '';
                    if (typing)
                        send({ t: 'typing', on: true });
                    sysLine('Connected \u2014 ' + online + (online === 1 ? ' player' : ' players') + ' online.');
                    break;
                case 'party':
                    members = m.m;
                    keep = m.k;
                    ctx.onParty(m.m, m.c, m.k, m.seed);
                    break;
                case 'co':
                    ctx.coApply(m.s);
                    break;
                case 'invite':
                    invitedBy = m.from;
                    partyBox.hidden = false;
                    break;
                case 'die':
                    if (deaths.length < 60)
                        deaths.push({ x: m.x, y: m.y, r: m.r, at: performance.now() });
                    break;
                case 'atk':
                    if (m.by !== undefined && attacks.length < 40)
                        attacks.push({ by: m.by, k: m.k, a: m.a, at: performance.now() });
                    break;
                case 'hp':
                    mateHearts.set(m.name || '', [m.h, m.m]);
                    break;
                case 'pvp': {
                    const r = remotes.get(m.id);
                    if (r) {
                        r.pvp = !!m.on;
                        setRemoteName(r, r.name);
                        sysLine(r.name + (r.pvp ? ' turned PvP on.' : ' turned PvP off.'));
                    }
                    break;
                }
                case 'shot':
                    if (pvp)
                        ctx.onShot(m.x, m.y, m.vx, m.vy, m.kind);
                    break;
                case 'hurt':
                    if (pvp)
                        ctx.onHurt(m.by, m.dmg, m.x, m.y);
                    break;
                case 'role':
                    role = m.role || null;
                    break;
                case 'join':
                    online = m.n | 0;
                    addRemote(m.p);
                    if (watching)
                        setTitleCount(online);
                    sysLine(cleanName(m.p.name) + ' joined.');
                    break;
                case 'leave': {
                    online = m.n | 0;
                    if (watching)
                        setTitleCount(online);
                    const r = remotes.get(m.id);
                    if (r) {
                        sysLine(r.name + ' left.');
                        removeRemote(m.id);
                    }
                    break;
                }
                case 'name': {
                    const r = remotes.get(m.id), nm = cleanName(m.name);
                    if (m.id === myId && nm) {
                        cfg.name = nm;
                        saveCfg();
                        me.tag.text = nm;
                        if (nameEl)
                            nameEl.value = nm;
                    }
                    else if (r && nm) {
                        sysLine(r.name + ' is now known as ' + nm + '.');
                        setRemoteName(r, nm);
                    }
                    break;
                }
                case 'typing': {
                    const r = remotes.get(m.id);
                    if (r)
                        r.typing = !!m.on;
                    break;
                }
                case 'snap':
                    for (const row of (m.p || [])) {
                        const r = remotes.get(row[0]);
                        if (r)
                            applyState(r, row.slice(1));
                    }
                    break;
                case 'chat': {
                    const text = cleanText(m.text), mine = m.id === myId;
                    const name = mine ? cfg.name : (cleanName(m.name) || 'Fish');
                    ctx.print(name + ': ' + text, mine ? 'chat me' : 'chat');
                    feedAdd(name, text, mine ? 'me' : '');
                    const who = mine ? me : remotes.get(m.id);
                    if (who)
                        showBubble(who, text, now);
                    const sender = remotes.get(m.id);
                    if (sender)
                        sender.typing = false;
                    break;
                }
                case 'pong': {
                    const rtt = performance.now() - m.ts;
                    if (rtt >= 0 && rtt < 60000)
                        ping = ping === null ? Math.round(rtt) : Math.round(ping * 0.6 + rtt * 0.4);
                    break;
                }
                case 'err': // full server, too many connections
                case 'sys':
                    ctx.print(String(m.text || ''), 'info');
                    feedAdd('', String(m.text || ''), 'sys');
                    break;
            }
        }
        async function poll() {
            if (started)
                return;
            let timer;
            try {
                const c = new AbortController();
                timer = setTimeout(() => c.abort(), 4000);
                const b = bases();
                if (!b || unreachable(b)) {
                    setTitleCount(null);
                    return;
                }
                const r = await fetch(b.http + '/online', { cache: 'no-store', signal: c.signal });
                const j = await r.json();
                const n = j && Number.isFinite(j.online) ? j.online : null;
                if (!started)
                    setTitleCount(n);
                if (n > 0)
                    watch();
            }
            catch (err) {
                setTitleCount(null);
            }
            clearTimeout(timer);
        }
        poll();
        setInterval(poll, 8000);
        window.addEventListener('online', () => { retries = 0; if (started)
            connect();
        else
            poll(); });
        window.addEventListener('offline', () => { if (!started)
            poll();
        else if (unreachable(bases()))
            disconnect(); });
        if (enabledEl) {
            enabledEl.checked = cfg.enabled;
            enabledEl.addEventListener('change', () => setEnabled(enabledEl.checked));
        }
        if (tagsEl) {
            tagsEl.checked = cfg.tags;
            tagsEl.addEventListener('change', () => { cfg.tags = tagsEl.checked; saveCfg(); });
        }
        if (nameEl) {
            nameEl.value = cfg.name;
            // send the finished name, not every letter typed
            let typing;
            nameEl.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { const n = cleanName(nameEl.value); if (n)
                setName(n, false); }, 900); });
            nameEl.addEventListener('change', () => { nameEl.value = cfg.name; });
            nameEl.addEventListener('keydown', (e) => e.stopPropagation());
        }
        if (serverEl) {
            serverEl.value = cfg.server;
            serverEl.addEventListener('keydown', (e) => e.stopPropagation());
            serverEl.addEventListener('change', () => setServer(serverEl.value));
        }
        function setEnabled(on) {
            cfg.enabled = !!on;
            saveCfg();
            if (enabledEl)
                enabledEl.checked = cfg.enabled;
            if (cfg.enabled) {
                retries = 0;
                connect();
            }
            else
                disconnect();
        }
        function setName(n, echo) {
            cfg.name = n;
            saveCfg();
            me.tag.text = n;
            if (nameEl && document.activeElement !== nameEl)
                nameEl.value = n;
            if (connected)
                send({ t: 'name', name: n, key: cfg.devKey });
        }
        function setServer(s) {
            cfg.server = String(s || '').trim();
            saveCfg();
            if (serverEl)
                serverEl.value = cfg.server;
            if (started) {
                disconnect();
                retries = 0;
                connect();
            }
            else
                poll();
        }
        let invitedBy = '';
        let members = [], keep = false, lastCo = 0, menuKey = '';
        const partyButton = document.createElement('button'), partyBox = document.createElement('div');
        partyButton.id = 'party-button';
        partyButton.textContent = 'Party';
        partyBox.id = 'party-menu';
        partyBox.hidden = true;
        document.body.append(partyButton, partyBox);
        partyButton.onclick = () => { partyBox.hidden = !partyBox.hidden; partyButton.blur(); };
        // typing a name must not steer the fish
        for (const type of ['keydown', 'keyup'])
            partyBox.addEventListener(type, e => e.stopPropagation());
        const act = (a, name = '') => {
            if (a === 'accept' || a === 'decline')
                invitedBy = '';
            if (a === 'invite' || a === 'accept' || a === 'quick')
                send({ t: 'caves', c: ctx.myCaves() });
            send({ t: 'party', a, name });
        };
        function add(tag, text, click) {
            const el = document.createElement(tag);
            el.textContent = text;
            if (click)
                el.onclick = click;
            partyBox.appendChild(el);
            return el;
        }
        function partyMenu() {
            const map = document.getElementById('dungeon-map');
            if (map && map.offsetHeight)
                document.body.style.setProperty('--under-map', map.offsetTop + map.offsetHeight + 'px');
            partyButton.hidden = !ctx.isStarted();
            if (!ctx.isStarted())
                partyBox.hidden = true;
            const online = Array.from(remotes.values(), r => r.name);
            const key = [connected, keep, cfg.name, invitedBy, ...members, '/', ...online].join('|');
            if (key === menuKey)
                return; // only rebuild on a change, so typing isn't wiped
            menuKey = key;
            partyBox.textContent = '';
            add('b', 'Party');
            if (!connected) {
                add('p', 'Parties need a multiplayer server. Start it, then join it from Options.');
                return;
            }
            const leader = members[0] === cfg.name;
            for (const n of members)
                add('p', n + (n === members[0] ? ' \u2605 leader' : ''));
            if (!members.length)
                add('p', 'Share caves, abilities and dungeons with up to 3 others.');
            if (!members.length) {
                if (invitedBy) {
                    add('p', invitedBy + ' invited you!');
                    add('button', 'Accept', () => act('accept'));
                    add('button', 'Decline', () => act('decline'));
                }
                add('button', 'Find a party', () => act('quick'));
            }
            // tap a name to invite: nothing to type
            const free = online.filter(n => !members.includes(n));
            add('p', free.length ? 'Players online:' : online.length ? 'Everyone online is in your party.' : 'No one else is online yet.');
            for (const n of free)
                add('button', 'Invite ' + n, () => act('invite', n));
            if (!members.length)
                return;
            if (leader)
                add('button', 'Members keep progress: ' + (keep ? 'ON' : 'OFF'), () => act('keep', keep ? 'off' : 'on'));
            else
                add('p', keep ? 'You keep party progress if you leave.' : 'Party progress is lost if you leave.');
            add('button', 'Leave party', () => act('leave'));
        }
        // party mates: a bubble trail behind each, and an arrow to any who are off screen
        const trail = new PIXI.Graphics();
        remoteLayer.addChild(trail);
        const puffs = [], arrows = new Map();
        let lastPuff = 0;
        function partyMates(dt, now) {
            const cave = ctx.caveId(), W = app.screen.width, H = app.screen.height;
            const mates = connected ? Array.from(remotes.entries()).filter(([, r]) => r.init && r.cave === cave && members.includes(r.name)) : [];
            if (now - lastPuff > 140) {
                lastPuff = now;
                for (const [, r] of mates)
                    puffs.push({ x: r.x - Math.cos(r.a) * r.size * 1.3 + (Math.random() - 0.5) * 8, y: r.y - Math.sin(r.a) * r.size * 1.3, r: 2 + Math.random() * 4, t: 60 });
            }
            trail.clear();
            for (let i = puffs.length - 1; i >= 0; i--) {
                const p = puffs[i];
                p.t -= dt;
                p.y -= 0.7 * dt;
                if (p.t <= 0) {
                    puffs.splice(i, 1);
                    continue;
                }
                trail.lineStyle(1.5, 0xcfe8ff, p.t / 60);
                trail.drawCircle(p.x, p.y, p.r);
            }
            const shown = new Set();
            for (const [id, r] of mates) {
                const dx = r.x + world.x - W / 2, dy = r.y + world.y - H / 2;
                if (Math.abs(dx) < W / 2 && Math.abs(dy) < H / 2)
                    continue;
                let el = arrows.get(id);
                if (!el) {
                    el = document.createElement('div');
                    el.className = 'mate-arrow';
                    el.innerHTML = '<i>\u27A4</i><span></span>';
                    document.body.appendChild(el);
                    arrows.set(id, el);
                }
                const k = Math.min((W / 2 - 56) / (Math.abs(dx) || 1), (H / 2 - 90) / (Math.abs(dy) || 1));
                el.style.left = W / 2 + dx * k + 'px';
                el.style.top = H / 2 + dy * k + 'px';
                el.firstChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
                el.lastChild.textContent = r.name + ' \u00B7 ' + Math.round(Math.hypot(r.x - player.x, r.y - player.y) / 8) + ' m';
                shown.add(id);
            }
            for (const [id, el] of arrows)
                if (!shown.has(id)) {
                    el.remove();
                    arrows.delete(id);
                }
        }
        // hover over a party mate (or tap them on a phone) to see their hearts
        const mateHearts = new Map(), tip = document.createElement('div');
        tip.id = 'mate-hearts';
        tip.hidden = true;
        document.body.appendChild(tip);
        let pointer = null, lastHp = 0;
        const point = (e) => { pointer = { x: e.clientX, y: e.clientY, until: e.pointerType === 'mouse' ? Infinity : performance.now() + 2500 }; };
        window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse')
            point(e); }, true);
        window.addEventListener('pointerdown', point, true);
        function hearts(now) {
            if (connected && members.length && now - lastHp > 300) {
                lastHp = now;
                const [h, m] = ctx.myHearts();
                send({ t: 'hp', h, m });
            }
            const p = pointer && now < pointer.until ? pointer : null, cave = ctx.caveId();
            const r = p && Array.from(remotes.values()).find(o => o.init && o.cave === cave && members.includes(o.name)
                && Math.hypot(o.x + world.x - p.x, o.y + world.y - p.y) < Math.max(48, o.size * 2.5));
            const hp = r ? mateHearts.get(r.name) : null;
            tip.hidden = !r || !hp;
            if (!r || !hp)
                return;
            const have = Math.max(0, Math.min(hp[0], hp[1]));
            tip.textContent = '\u2665'.repeat(have) + '\u2661'.repeat(hp[1] - have);
            tip.style.left = r.x + world.x + 'px';
            tip.style.top = r.y + world.y - r.size * 1.05 - 34 + 'px';
        }
        // what other players are doing, drawn over their fish
        const attacks = [], fx = new PIXI.Graphics();
        remoteLayer.addChild(fx);
        let sentKind = '', sentAt = 0;
        function attack(k, a) {
            const now = performance.now();
            if (!connected || (k === sentKind && now - sentAt < 120))
                return;
            sentKind = k;
            sentAt = now;
            send({ t: 'atk', k, a });
        }
        function drawAttacks(now) {
            fx.clear();
            for (let i = attacks.length - 1; i >= 0; i--) {
                const x = attacks[i], r = remotes.get(x.by), t = (now - x.at) / 700;
                if (t >= 1 || !r || !r.init) {
                    attacks.splice(i, 1);
                    continue;
                }
                if (r.cave !== ctx.caveId())
                    continue;
                const al = 1 - t, k = x.k;
                const shot = (a, d, size, color) => { fx.lineStyle(2, color, al); fx.beginFill(color, al * 0.3); fx.drawCircle(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, size); fx.endFill(); };
                const fan = (n, gap, size, color) => { for (let j = 0; j < n; j++)
                    for (let q = 0; q < 3; q++)
                        shot(x.a + (j - (n - 1) / 2) * gap, 30 + t * 420 - q * 26, size - q * 1.5, color); };
                if (k === 'sword') {
                    fx.lineStyle(7 * al, 0xbdfff0, al);
                    fx.moveTo(r.x + Math.cos(x.a - 1.7) * 110, r.y + Math.sin(x.a - 1.7) * 110);
                    fx.arc(r.x, r.y, 110, x.a - 1.7, x.a + 1.7);
                    fx.lineStyle(4, 0xbdfff0, al);
                    fx.moveTo(r.x + Math.cos(x.a + 1.7) * 30, r.y + Math.sin(x.a + 1.7) * 30);
                    fx.lineTo(r.x + Math.cos(x.a + 1.7) * 120, r.y + Math.sin(x.a + 1.7) * 120);
                }
                else if (/laser|ultima|lantern|beam|grapple|chain/.test(k)) {
                    fx.lineStyle(18 * al + 2, 0xc9a6ff, al * 0.6);
                    fx.moveTo(r.x, r.y);
                    fx.lineTo(r.x + Math.cos(x.a) * 650, r.y + Math.sin(x.a) * 650);
                    fx.lineStyle(4 * al, 0xffffff, al);
                    fx.moveTo(r.x, r.y);
                    fx.lineTo(r.x + Math.cos(x.a) * 650, r.y + Math.sin(x.a) * 650);
                }
                else if (/nova|tsunami|sonar|ripple|frost|whirl|disco|stars|ink|heal|shield|glow|shapeshift|wings/.test(k)) {
                    const color = k === 'ink' ? 0x2a1d4a : k === 'heal' ? 0x7dffc8 : k === 'disco' ? 0xff6fd8 : 0x9be8ff;
                    for (let j = 0; j < 3; j++) {
                        fx.lineStyle(5 * al, color, al * (1 - j * 0.25));
                        fx.drawCircle(r.x, r.y, 24 + Math.max(0, t - j * 0.12) * 190);
                    }
                }
                else if (k === 'missiles')
                    fan(5, 0.4, 7, 0xff6b35);
                else if (k === 'breath')
                    fan(7, 0.09, 7, 0x55e0ee);
                else if (k === 'duck') {
                    fx.lineStyle(4, 0xffd45e, al);
                    fx.beginFill(0xffd45e, al * 0.25);
                    const y = r.y - 260 + Math.min(1, t * 2) * 200;
                    fx.drawEllipse(r.x + 130, y, 62, 40);
                    fx.drawCircle(r.x + 165, y - 42, 28);
                    fx.endFill();
                }
                else if (k === 'hammer') {
                    const a = x.a - 2 + Math.min(1, t * 2.5) * 2, hx = r.x + Math.cos(a) * 105, hy = r.y + Math.sin(a) * 105;
                    fx.lineStyle(7, 0xc79a6b, al);
                    fx.moveTo(r.x, r.y);
                    fx.lineTo(hx, hy);
                    fx.lineStyle(4, 0xff8fa3, al);
                    fx.beginFill(0xff8fa3, al * 0.3);
                    fx.drawCircle(hx, hy, 32);
                    fx.endFill();
                }
                else if (k === 'dash')
                    fan(1, 0, 8, 0xcfe8ff);
                else
                    fan(k === 'octa' ? 8 : k === 'quad' ? 4 : k === 'triple' ? 3 : 1, k === 'octa' ? Math.PI / 4 : 0.22, k === 'cannon' ? 16 : 8, 0xcfe8ff);
            }
            fx.lineStyle(0);
        }
        // enemies other players have beaten: a flash, a shrinking husk, pieces flying off
        const deaths = [], husk = new PIXI.Graphics();
        remoteLayer.addChild(husk);
        function drawDeaths(now) {
            husk.clear();
            for (let i = deaths.length - 1; i >= 0; i--) {
                const e = deaths[i], t = (now - e.at) / 800;
                if (t >= 1) {
                    deaths.splice(i, 1);
                    continue;
                }
                const al = 1 - t, R = e.r;
                husk.lineStyle(0);
                husk.beginFill(0xffffff, al * al * 0.8);
                husk.drawCircle(e.x, e.y, R * (1 - t) * 1.2);
                husk.endFill();
                husk.lineStyle(4 * al + 1, 0xff6b7d, al);
                husk.drawCircle(e.x, e.y, R * (1 + t * 2.2));
                for (let k = 0; k < 9; k++) {
                    const a = k * 0.7 + e.x, d = R * (0.6 + t * 3), px = e.x + Math.cos(a) * d, py = e.y + Math.sin(a) * d + t * t * 40;
                    husk.lineStyle(3, 0xffc9a0, al);
                    husk.moveTo(px, py);
                    husk.lineTo(px + Math.cos(a + t * 7) * R * 0.35, py + Math.sin(a + t * 7) * R * 0.35);
                }
            }
            husk.lineStyle(0);
        }
        function died(x, y, r) { if (connected)
            send({ t: 'die', x: Math.round(x), y: Math.round(y), r: Math.round(r) }); }
        function update(dt, now) {
            setHud();
            feedEl.style.display = ctx.isCommandOpen() ? 'none' : 'flex';
            const inCave = ctx.inCave();
            const px = player.x, size = player.size * look().size;
            const showMine = connected && cfg.tags && !inCave && ctx.isStarted();
            me.tag.visible = showMine;
            me.tag.x = app.screen.width / 2 + view.ox;
            me.tag.y = app.screen.height / 2 + player.bob + view.oy - size * 1.05 - 14;
            me.bubble.x = me.tag.x;
            me.bubble.y = me.tag.y - (showMine ? 20 : -2);
            me.bubble.visible = me.bubble.visible && !inCave;
            fadeBubble(me, now);
            const meDots = typing && connected && !inCave && ctx.isStarted();
            me.dots.visible = meDots;
            if (meDots) {
                drawDots(me.dots, now);
                me.dots.x = me.tag.x;
                me.dots.y = me.bubble.visible ? me.bubble.y - me.bubble.height - 12 : me.tag.y - (showMine ? 40 : 14);
            }
            // names of whoever is writing, so you know even when they are off screen
            const writers = connected ? Array.from(remotes.values()).filter(r => r.typing).map(r => r.name) : [];
            const line = !writers.length || !ctx.isStarted() ? ''
                : writers.length > 2 ? 'Several people are typing\u2026'
                    : writers.join(' and ') + (writers.length > 1 ? ' are' : ' is') + ' typing\u2026';
            if (typingEl.textContent !== line)
                typingEl.textContent = line;
            partyMenu();
            partyMates(dt, now);
            hearts(now);
            drawAttacks(now);
            drawDeaths(now);
            if (connected && members.length && now - lastCo > 200) {
                lastCo = now;
                const co = ctx.coState();
                if (co)
                    send({ t: 'co', s: co });
            }
            remoteLayer.visible = connected || watching;
            if (!connected && !watching)
                return;
            if (connected && now - lastPing >= 2000) {
                lastPing = now;
                send({ t: 'ping', ts: now });
            }
            if (connected && ctx.isStarted() && now - lastSend >= SEND_MS) {
                const lk = look();
                const s = [Math.round(px), Math.round(player.y), +player.vx.toFixed(2), +player.vy.toFixed(2),
                    +player.displayAngle.toFixed(2), Math.round(size * 10) / 10, lk.colors.body, lk.colors.fin, ctx.caveId()];
                const key = s.join(',');
                if (key !== lastKey || now - lastSend > 1000) {
                    lastKey = key;
                    lastSend = now;
                    send({ t: 's', s });
                }
                else
                    lastSend = now;
            }
            const cave = ctx.caveId();
            const W = app.screen.width, H = app.screen.height, ease = 1 - Math.pow(0.82, dt);
            for (const r of remotes.values()) {
                if (!r.init)
                    continue;
                const age = Math.min((now - r.ts) / 16.67, 12); // guess where they are between updates
                const gx = r.tx + r.tvx * age, gy = r.ty + r.tvy * age;
                if (Math.abs(gx - r.x) > 1500 || Math.abs(gy - r.y) > 1500) {
                    r.x = gx;
                    r.y = gy;
                }
                else {
                    r.x += (gx - r.x) * ease;
                    r.y += (gy - r.y) * ease;
                }
                r.a = lerpAngle(r.a, r.ta, 1 - Math.pow(0.85, dt));
                const sx = r.x + world.x, sy = r.y + world.y, pad = 260;
                const vis = (cave ? r.cave === cave && members.includes(r.name) : !r.cave) && sx > -pad && sx < W + pad && sy > -pad && sy < H + pad;
                r.g.visible = vis;
                r.tag.visible = vis && cfg.tags;
                if (!vis) {
                    r.bubble.visible = false;
                    r.dots.visible = false;
                    continue;
                }
                const frac = clamp(Math.hypot(r.tvx, r.tvy) / 9, 0, 1);
                r.tp += (0.2 + frac * 0.5) * dt;
                drawFishShape(r.g, r.size, { body: r.c1, fin: r.c2 }, r.tp, frac, 0, r.a);
                r.g.x = r.x;
                r.g.y = r.y;
                r.g.rotation = r.a;
                r.tag.x = r.x;
                r.tag.y = r.y - r.size * 1.05 - 14;
                r.bubble.x = r.x;
                r.bubble.y = r.tag.y - (cfg.tags ? 20 : -2);
                fadeBubble(r, now);
                r.dots.visible = !!r.typing;
                if (r.typing) {
                    drawDots(r.dots, now);
                    r.dots.x = r.x;
                    r.dots.y = r.bubble.visible ? r.bubble.y - r.bubble.height - 12 : r.tag.y - (cfg.tags ? 40 : 14);
                }
            }
        }
        function command(cmd, args) {
            switch (cmd) {
                case 'name':
                case 'nick': {
                    if (!args.length)
                        return [['Your name is "' + cfg.name + '". Change it with /name <new name>.', 'info']];
                    const n = cleanName(args.join(' '));
                    if (!n)
                        return [['Usage: /name <new name> (up to 16 characters)', 'err']];
                    setName(n);
                    return [['You are now "' + n + '".', 'ok']];
                }
                case 'who':
                case 'players':
                case 'online': {
                    if (!connected)
                        return [['Not connected. (/mp status)', 'err']];
                    const names = [cfg.name + ' (you)'].concat(Array.from(remotes.values()).map(r => r.name));
                    return [[online + ' online: ' + names.join(', '), 'info']];
                }
                case 'party': {
                    if (!connected)
                        return [['Parties need a multiplayer connection.', 'err']];
                    const a = (args[0] || 'list').toLowerCase();
                    if (a !== 'invite' && a !== 'accept' && a !== 'leave' && a !== 'list' && a !== 'keep' && a !== 'quick' && a !== 'decline')
                        return [['Usage: /party invite <name> | accept | leave | list', 'err']];
                    if (a === 'invite' || a === 'accept')
                        send({ t: 'caves', c: ctx.myCaves() });
                    send({ t: 'party', a, name: args.slice(1).join(' ') });
                    return [];
                }
                case 'devkey': {
                    const k = args.join(' ').trim();
                    if (!k)
                        return [['Usage: /devkey <key> | /devkey clear', 'info']];
                    cfg.devKey = k === 'clear' ? '' : k;
                    saveCfg();
                    if (started && cfg.enabled) {
                        disconnect();
                        retries = 0;
                        connect();
                    }
                    return [[k === 'clear' ? 'Dev key cleared.' : 'Dev key saved.', 'ok']];
                }
                case 'grant':
                case 'revoke':
                case 'devs': {
                    if (!connected)
                        return [['Permissions only work while connected to a server.', 'err']];
                    const action = cmd === 'devs' ? 'list' : cmd;
                    const name = args.join(' ').trim();
                    if (action !== 'list' && !name)
                        return [['Usage: /' + cmd + ' <player name>', 'err']];
                    send({ t: 'perm', action, name });
                    return [];
                }
                case 'tags': {
                    const a = (args[0] || '').toLowerCase();
                    cfg.tags = a === 'on' ? true : a === 'off' ? false : !cfg.tags;
                    saveCfg();
                    if (tagsEl)
                        tagsEl.checked = cfg.tags;
                    return [['Name tags ' + (cfg.tags ? 'on' : 'off') + '.', 'ok']];
                }
                case 'mp':
                case 'multiplayer': {
                    const a = (args[0] || 'status').toLowerCase();
                    if (a === 'on' || a === 'off') {
                        setEnabled(a === 'on');
                        return [['Multiplayer ' + a + '.', 'ok']];
                    }
                    if (a === 'server') {
                        if (!args[1])
                            return [['Server: ' + (bases() || { http: 'none configured' }).http + (cfg.server ? '' : ' (default)') + '. Usage: /mp server <host:port | reset>', 'info']];
                        setServer(args[1] === 'reset' ? '' : args[1]);
                        return [['Server set to ' + (bases() || { http: 'none' }).http + '.', 'ok']];
                    }
                    return [
                        ['Multiplayer: ' + (cfg.enabled ? (connected ? 'connected' : 'trying to connect') : 'off') + ' \u00B7 ' + online + ' online', connected ? 'ok' : 'info'],
                        ['Server: ' + (bases() || { http: 'none configured' }).http + ' \u00B7 Name: ' + cfg.name + ' \u00B7 Tags: ' + (cfg.tags ? 'on' : 'off'), 'info'],
                        ['Commands: /name /who /tags /mp on|off|server. Type without a / to chat.', 'info']
                    ];
                }
            }
            return null;
        }
        function chat(raw) {
            const text = cleanText(raw);
            if (!text)
                return [];
            if (!cfg.enabled)
                return [['Multiplayer is off, so nobody can hear you. Turn it on with /mp on. (Commands start with /)', 'err']];
            if (!connected)
                return [['Not connected to a server, so nobody can hear you. (/mp status \u00B7 commands start with /)', 'err']];
            send({ t: 'chat', text });
            return [];
        }
        return {
            update, command, chat, setTyping,
            // online the server decides, solo it's your own save so the name is enough
            attack, died,
            sendCaves() { if (connected)
                send({ t: 'caves', c: ctx.myCaves() }); },
            isDev: () => connected ? role !== null : cfg.name.trim().toLowerCase() === 'iamdev',
            isOwner: () => connected && role === 'owner',
            get ping() { return connected ? ping : null; },
            start() { started = true; disconnect(); if (cfg.enabled)
                connect(); },
            spectate, nextTarget,
            roster: () => Array.from(remotes.values(), r => r.name),
            get connected() { return connected; },
            get pvp() { return pvp; },
            setPvp(on) {
                if (on && !connected)
                    return false;
                pvp = on;
                send({ t: 'pvp', on });
                return true;
            },
            foes: () => pvp ? Array.from(remotes.values()).filter(r => r.pvp && r.init && !r.cave).map(r => Object.assign(r.foe, { id: r.id, x: r.x, y: r.y, r: r.size, name: r.name })) : [],
            shot(x, y, vx, vy, kind) { send({ t: 'shot', x, y, vx, vy, kind }); },
            hit(id, dmg) { send({ t: 'hit', id, dmg }); },
            down(by) { send({ t: 'down', by }); }
        };
    };
})(window);
