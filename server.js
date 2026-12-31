#!/usr/bin/env node
/* NO SAM INVOLVED */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const http = require("http");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const ws_ = require("ws");
const { WebSocketServer } = ws_;
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 100;
const MAX_PER_IP = Number(process.env.MAX_PER_IP) || 6;
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const ROOT = __dirname;
// Whoever knows DEV_KEY is the owner and can /grant dev commands to others. No key set = no owner.
const DEV_KEY = process.env.DEV_KEY || '';
const PERMS_FILE = path.join(ROOT, '.permissions.json'); // dotfiles are never served
const reserved = (n) => n.toLowerCase().replace(/[^a-z0-9]/g, '') === 'iamdev';
let granted = {}; // hashed player token -> last known name
try {
    granted = JSON.parse(fs.readFileSync(PERMS_FILE, 'utf8'));
}
catch (err) { }
function savePerms() {
    try {
        fs.writeFileSync(PERMS_FILE, JSON.stringify(granted, null, 2));
    }
    catch (err) {
        console.warn('could not save permissions:', err.message);
    }
}
const MIME = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
    '.wav': 'audio/wav', '.woff2': 'font/woff2'
};
const PRIVATE = new Set(['server.js', 'package.json', 'package-lock.json']);
// players can send anything, so only real strings get through
const str = (v) => typeof v === 'string' ? v : '';
const cleanName = (s) => str(s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const cleanText = (s) => str(s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : null;
// s = [x, y, vx, vy, angle, size, bodyColour, finColour, inCave]
function cleanState(s) {
    if (!Array.isArray(s) || s.length !== 9)
        return null;
    const out = [num(s[0], -1e7, 1e7), num(s[1], -1e7, 1e7), num(s[2], -200, 200), num(s[3], -200, 200),
        num(s[4], -1e4, 1e4), num(s[5], 2, 200), num(s[6], 0, 0xffffff), num(s[7], 0, 0xffffff), Math.max(0, Math.min(40, Math.floor(Number(s[8])) || 0))];
    return out.some(v => v === null) ? null : out;
}
const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    let url;
    try {
        url = new URL(req.url || '/', 'http://localhost');
    }
    catch (err) {
        res.writeHead(400);
        return res.end();
    }
    if (url.pathname === '/online') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        return res.end(JSON.stringify({ online: players.size, max: MAX_PLAYERS }));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405);
        return res.end();
    }
    let rel;
    try {
        rel = decodeURIComponent(url.pathname);
    }
    catch (err) {
        res.writeHead(400);
        return res.end();
    }
    if (rel === '/')
        rel = '/index.html';
    const file = path.normalize(path.join(ROOT, rel));
    const inside = file.startsWith(ROOT + path.sep);
    const parts = path.relative(ROOT, file).split(path.sep);
    const ext = path.extname(file).toLowerCase();
    if (!inside || !MIME[ext] || PRIVATE.has(path.basename(file)) || parts.some(p => p.startsWith('.') || p === 'node_modules' || p === 'src')) {
        res.writeHead(404);
        return res.end('Not found');
    }
    fs.readFile(file, (err, data) => {
        if (err) {
            res.writeHead(404);
            return res.end('Not found');
        }
        res.writeHead(200, { 'Content-Type': MIME[ext], 'Cache-Control': 'no-cache' });
        res.end(req.method === 'HEAD' ? undefined : data);
    });
});
const wss = new WebSocketServer({ server, maxPayload: 1024, perMessageDeflate: false });
const players = new Map();
const watchers = new Set(); // title screens spectating, not counted as players
const perIp = new Map();
const badKeys = new Map(); // ip -> times of recent wrong dev keys
let nextId = 1;
function send(ws, obj) { if (ws.readyState === 1)
    ws.send(JSON.stringify(obj)); }
function broadcast(obj, exceptId) {
    const data = JSON.stringify(obj);
    for (const p of players.values())
        if (p.id !== exceptId && p.ws.readyState === 1)
            p.ws.send(data);
    if (obj.t === 'chat' || obj.t === 'typing')
        return; // spectators don't get to read chat
    for (const w of watchers)
        if (w.ws.readyState === 1)
            w.ws.send(data);
}
const roleOf = (p) => p.owner ? 'owner' : Object.hasOwn(granted, p.token) ? 'dev' : null;
const sys = (p, text) => send(p.ws, { t: 'sys', text });
function uniqueName(want, self) {
    const taken = (n) => [...players.values()].some(o => o !== self && o.name.toLowerCase() === n.toLowerCase());
    let name = want;
    for (let i = 2; taken(name); i++)
        name = want.slice(0, 12) + i;
    return name;
}
const renames = new Map();
function rename(p, want) {
    clearTimeout(renames.get(p));
    if (players.get(p.id) !== p)
        return;
    const wait = 2000 - (Date.now() - p.lastName);
    if (wait > 0) {
        renames.set(p, setTimeout(() => rename(p, want), wait));
        return;
    }
    const n = uniqueName(want, p);
    if (n === p.name)
        return;
    p.lastName = Date.now();
    p.name = n;
    if (Object.hasOwn(granted, p.token)) {
        granted[p.token] = n;
        savePerms();
    }
    broadcast({ t: 'name', id: p.id, name: n }, p.id);
    send(p.ws, { t: 'name', id: p.id, name: n });
    const party = parties.get(p);
    if (party)
        partyUpdate(party);
}
// quick match: whoever is looking gets paired up, up to four
let seeking = null;
const open = new WeakSet();
// parties: up to four players who share cave clears while they stay together
const PARTY_MAX = 4, INVITE_MS = 60000;
const parties = new Map(), caves = new Map(), invites = new Map();
const settings = new WeakMap();
function setting(party) {
    let s = settings.get(party);
    if (!s)
        settings.set(party, s = { keep: false, seed: 1 + Math.floor(Math.random() * 1e6) });
    return s;
}
function partyUpdate(party) {
    const all = [...party], names = all.map(p => p.name);
    for (const p of all) {
        const theirs = new Set();
        for (const o of all)
            if (o !== p)
                for (const id of caves.get(o) || [])
                    theirs.add(id);
        send(p.ws, { t: 'party', m: names, c: [...theirs], k: setting(party).keep, seed: setting(party).seed });
    }
}
function leaveParty(p) {
    const party = parties.get(p);
    if (!party)
        return;
    party.delete(p);
    parties.delete(p);
    send(p.ws, { t: 'party', m: [], c: [], k: false, seed: 0 });
    for (const o of party)
        sys(o, p.name + ' left the party.');
    if (party.size < 2)
        for (const o of [...party]) {
            party.delete(o);
            parties.delete(o);
            send(o.ws, { t: 'party', m: [], c: [], k: false, seed: 0 });
        }
    else
        partyUpdate(party);
}
function partyCommand(p, action, target) {
    if (action === 'leave') {
        if (parties.has(p))
            sys(p, 'You left the party.');
        else
            sys(p, 'You are not in a party.');
        leaveParty(p);
        return;
    }
    if (action === 'decline') {
        const inv = invites.get(p);
        invites.delete(p);
        if (inv)
            sys(inv.from, p.name + ' declined your invite.');
        return;
    }
    if (action === 'quick') {
        if (parties.has(p))
            return sys(p, 'You are already in a party.');
        let party = [...parties.values()].find(x => open.has(x) && x.size < PARTY_MAX);
        if (!party && seeking && seeking !== p && players.get(seeking.id) === seeking && !parties.has(seeking))
            party = new Set([seeking]);
        if (!party) {
            seeking = p;
            return sys(p, 'Looking for a party\u2026 you will join as soon as someone else searches.');
        }
        seeking = null;
        open.add(party);
        party.add(p);
        for (const o of party) {
            parties.set(o, party);
            sys(o, p.name + ' joined the party.');
        }
        return partyUpdate(party);
    }
    if (action === 'invite') {
        const o = [...players.values()].find(q => q !== p && q.name.toLowerCase() === target.toLowerCase());
        if (!o)
            return sys(p, 'No player called that is online.');
        if (parties.has(o))
            return sys(p, o.name + ' is already in a party.');
        if ((parties.get(p)?.size || 0) >= PARTY_MAX)
            return sys(p, 'Your party is full.');
        invites.set(o, { from: p, at: Date.now() });
        sys(o, p.name + ' invited you to a party. Type /party accept');
        send(o.ws, { t: 'invite', from: p.name });
        return sys(p, 'Invited ' + o.name + '.');
    }
    if (action === 'accept') {
        const inv = invites.get(p);
        invites.delete(p);
        if (!inv || Date.now() - inv.at > INVITE_MS || players.get(inv.from.id) !== inv.from)
            return sys(p, 'You have no open invite.');
        if (parties.has(p))
            return sys(p, 'Leave your party first.');
        const party = parties.get(inv.from) || new Set([inv.from]);
        if (party.size >= PARTY_MAX)
            return sys(p, 'That party is full.');
        party.add(p);
        for (const o of party) {
            parties.set(o, party);
            sys(o, p.name + ' joined the party.');
        }
        return partyUpdate(party);
    }
    if (action === 'keep') {
        const mine = parties.get(p);
        if (!mine || [...mine][0] !== p)
            return sys(p, 'Only the party leader can change that.');
        setting(mine).keep = target === 'on';
        for (const o of mine)
            sys(o, setting(mine).keep ? 'Leader: members keep progress when they leave.' : 'Leader: party progress is lost on leaving.');
        return partyUpdate(mine);
    }
    const party = parties.get(p);
    sys(p, party ? 'Party: ' + [...party].map(o => o.name).join(', ') : 'You are not in a party. /party invite <name>');
}
function checkKey(p, key) {
    if (!DEV_KEY || typeof key !== 'string' || !key)
        return false;
    const recent = (badKeys.get(p.ip) || []).filter(t => Date.now() - t < 600000);
    if (recent.length >= 5)
        return false;
    const hash = (s) => crypto.createHash('sha256').update(s).digest();
    if (crypto.timingSafeEqual(hash(key), hash(DEV_KEY)))
        return true;
    badKeys.set(p.ip, recent.concat(Date.now()));
    return false;
}
function permissionCommand(p, action, target) {
    if (!p.owner)
        return sys(p, 'Only the developer can manage permissions.');
    if (action === 'list') {
        const names = Object.values(granted);
        return sys(p, names.length ? 'Devs: ' + names.join(', ') : 'Nobody else has dev permissions.');
    }
    const want = cleanName(target).toLowerCase();
    const online = Array.from(players.values()).filter(o => o.name.toLowerCase() === want);
    if (action === 'grant') {
        if (!online.length)
            return sys(p, 'No player online called "' + target + '". They need to be connected.');
        if (online.length > 1)
            return sys(p, 'More than one player has that name. Ask yours to /name something unique.');
        const o = online[0];
        if (o === p)
            return sys(p, 'You already have every permission.');
        if (!o.token)
            return sys(p, 'Their game is out of date. Ask them to reload.');
        granted[o.token] = o.name;
    }
    else if (action === 'revoke') {
        const tokens = Object.keys(granted).filter(t => granted[t].toLowerCase() === want);
        if (!tokens.length)
            return sys(p, '"' + target + '" does not have dev permissions.');
        tokens.forEach(t => delete granted[t]);
    }
    else
        return;
    savePerms();
    const changed = action === 'grant' ? online : Array.from(players.values()).filter(o => !o.owner && !roleOf(o));
    for (const o of changed) {
        send(o.ws, { t: 'role', role: roleOf(o) });
        if (o.name.toLowerCase() === want)
            sys(o, action === 'grant' ? 'You were given dev permissions.' : 'Your dev permissions were removed.');
    }
    sys(p, (action === 'grant' ? 'Granted dev permissions to ' : 'Revoked dev permissions from ') + target + '.');
}
wss.on('connection', (ws, req) => {
    const ip = (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
    if ((perIp.get(ip) || 0) >= MAX_PER_IP) {
        send(ws, { t: 'err', text: 'Too many connections from your address.' });
        return ws.close(1008);
    }
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    const p = { id: nextId++, ws, ip, name: '', joined: false, watching: false, owner: false, token: '', typing: false,
        s: null, dirty: false, lastS: 0, chatTimes: [], lastName: 0, lastPing: 0,
        pvp: false, shotTimes: [], hitTimes: [], hurtBy: new Map() };
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    setTimeout(() => { if (!p.joined && !p.watching)
        ws.terminate(); }, 10000);
    ws.on('message', (raw) => {
        let m;
        try {
            m = JSON.parse(raw.toString());
        }
        catch (err) {
            return;
        }
        if (!m || typeof m.t !== 'string')
            return;
        const now = Date.now();
        if (m.t === 'ping') {
            if (now - p.lastPing > 400) {
                p.lastPing = now;
                send(ws, { t: 'pong', ts: typeof m.ts === 'number' ? m.ts : 0 });
            }
            return;
        }
        if (m.t === 'watch') {
            if (p.joined || p.watching)
                return;
            if (watchers.size >= MAX_PLAYERS)
                return ws.close(1013);
            p.watching = true;
            watchers.add(p);
            return send(ws, { t: 'watching', n: players.size,
                players: Array.from(players.values()).map(o => ({ id: o.id, name: o.name, s: o.s, pvp: o.pvp })) });
        }
        if (m.t === 'join') {
            if (p.joined || p.watching)
                return;
            if (players.size >= MAX_PLAYERS) {
                send(ws, { t: 'err', text: 'The server is full.' });
                return ws.close(1013);
            }
            p.name = cleanName(m.name) || ('Fish' + p.id);
            p.owner = checkKey(p, m.key);
            p.token = typeof m.token === 'string' && /^[0-9a-f]{32}$/.test(m.token)
                ? crypto.createHash('sha256').update(m.token).digest('hex') : '';
            const denied = reserved(p.name) && !p.owner;
            if (denied)
                p.name = 'Fish' + p.id;
            p.joined = true;
            p.name = uniqueName(p.name, p);
            players.set(p.id, p);
            if (Object.hasOwn(granted, p.token) && granted[p.token] !== p.name) {
                granted[p.token] = p.name;
                savePerms();
            }
            send(ws, { t: 'welcome', id: p.id, name: p.name, role: roleOf(p), n: players.size,
                players: Array.from(players.values()).filter(o => o !== p).map(o => ({ id: o.id, name: o.name, s: o.s, typing: !!o.typing, pvp: o.pvp })) });
            broadcast({ t: 'join', p: { id: p.id, name: p.name }, n: players.size }, p.id);
            if (denied)
                send(ws, { t: 'sys', text: 'That name is reserved, so you were renamed ' + p.name + '. Pick another with /name.' });
            return;
        }
        if (!p.joined)
            return;
        if (m.t === 's') {
            if (now - p.lastS < 40)
                return;
            const s = cleanState(m.s);
            if (s) {
                p.s = s;
                p.dirty = true;
                p.lastS = now;
            }
        }
        else if (m.t === 'chat') {
            const text = cleanText(m.text);
            if (!text)
                return;
            p.chatTimes = p.chatTimes.filter(t => now - t < 10000);
            if (p.chatTimes.length >= 5 || (p.chatTimes.length && now - p.chatTimes[p.chatTimes.length - 1] < 600)) {
                return send(ws, { t: 'sys', text: 'Slow down \u2014 you are sending messages too fast.' });
            }
            p.chatTimes.push(now);
            p.typing = false;
            broadcast({ t: 'chat', id: p.id, name: p.name, text });
        }
        else if (m.t === 'party') {
            partyCommand(p, m.a, cleanText(m.name));
        }
        else if (m.t === 'co') {
            for (const o of parties.get(p) || [])
                if (o !== p && o.s && o.s[8] === m.s?.c)
                    send(o.ws, { t: 'co', s: m.s });
        }
        else if (m.t === 'hp') {
            const clamp = (v) => Math.max(0, Math.min(40, Math.floor(Number(v)) || 0));
            for (const o of parties.get(p) || [])
                if (o !== p)
                    send(o.ws, { t: 'hp', h: clamp(m.h), m: clamp(m.m), name: p.name });
        }
        else if (m.t === 'atk') {
            const k = String(m.k).slice(0, 20), a = Number(m.a) || 0;
            for (const o of players.values())
                if (o !== p && o.s && p.s && o.s[8] === p.s[8])
                    send(o.ws, { t: 'atk', k, a, by: p.id });
        }
        else if (m.t === 'die') {
            const x = Number(m.x) || 0, y = Number(m.y) || 0, r = Math.max(5, Math.min(200, Number(m.r) || 20));
            // inside a cave only a party shares the same maze, so only they can place it
            for (const o of players.values())
                if (o !== p && o.s && p.s && o.s[8] === p.s[8] && (!p.s[8] || parties.get(p)?.has(o)))
                    send(o.ws, { t: 'die', x, y, r });
        }
        else if (m.t === 'caves') {
            if (!Array.isArray(m.c))
                return;
            caves.set(p, m.c.filter(n => Number.isInteger(n) && n >= 1 && n <= 40).slice(0, 40));
            const party = parties.get(p);
            if (party)
                partyUpdate(party);
        }
        else if (m.t === 'typing') {
            const on = m.on === true;
            if (on === p.typing)
                return;
            p.typing = on;
            broadcast({ t: 'typing', id: p.id, on }, p.id);
        }
        else if (m.t === 'pvp') {
            const on = m.on === true;
            if (on === p.pvp)
                return;
            p.pvp = on;
            broadcast({ t: 'pvp', id: p.id, on }, p.id);
        }
        else if (m.t === 'shot') {
            const x = num(m.x, -1e7, 1e7), y = num(m.y, -1e7, 1e7), vx = num(m.vx, -30, 30), vy = num(m.vy, -30, 30);
            const kind = ['bubble', 'star', 'orb', 'buddy'].find(k => k === m.kind);
            p.shotTimes = p.shotTimes.filter(t => now - t < 1000);
            if (!p.pvp || !kind || x === null || y === null || vx === null || vy === null || p.shotTimes.length >= 16)
                return;
            p.shotTimes.push(now);
            for (const o of players.values())
                if (o !== p && o.pvp)
                    send(o.ws, { t: 'shot', x, y, vx, vy, kind });
        }
        else if (m.t === 'hit') {
            // both must have PvP on, be out in the open, and be close enough to plausibly hit
            const o = typeof m.id === 'number' ? players.get(m.id) : undefined;
            const dmg = num(m.dmg, 1, 2);
            p.hitTimes = p.hitTimes.filter(t => now - t < 1000);
            if (!o || o === p || !p.pvp || !o.pvp || dmg === null || !p.s || !o.s || p.s[8] || o.s[8])
                return;
            if (p.hitTimes.length >= 10 || Math.hypot(p.s[0] - o.s[0], p.s[1] - o.s[1]) > 1600)
                return;
            p.hitTimes.push(now);
            o.hurtBy.set(p.id, now);
            send(o.ws, { t: 'hurt', by: p.id, dmg, x: p.s[0], y: p.s[1] });
        }
        else if (m.t === 'down') {
            const by = typeof m.by === 'number' ? players.get(m.by) : undefined;
            if (!by || now - (p.hurtBy.get(by.id) || 0) > 3000)
                return;
            p.hurtBy.clear();
            broadcast({ t: 'chat', id: 0, name: 'PvP', text: by.name + ' knocked out ' + p.name });
        }
        else if (m.t === 'perm') {
            permissionCommand(p, m.action, str(m.name));
        }
        else if (m.t === 'name') {
            const n = cleanName(m.name);
            if (!n)
                return;
            if (reserved(n) && !p.owner) {
                send(ws, { t: 'sys', text: 'That name is reserved.' });
                return send(ws, { t: 'name', id: p.id, name: p.name });
            }
            rename(p, n);
        }
    });
    ws.on('close', () => {
        const c = (perIp.get(ip) || 1) - 1;
        if (c <= 0)
            perIp.delete(ip);
        else
            perIp.set(ip, c);
        watchers.delete(p);
        leaveParty(p);
        caves.delete(p);
        invites.delete(p);
        if (p.joined && players.delete(p.id))
            broadcast({ t: 'leave', id: p.id, n: players.size });
    });
    ws.on('error', () => { });
});
// batch position updates, 15/s
setInterval(() => {
    const rows = [];
    for (const p of players.values())
        if (p.dirty && p.s) {
            rows.push([p.id, ...p.s]);
            p.dirty = false;
        }
    if (!rows.length)
        return;
    for (const p of players.values()) {
        const mine = rows.filter(r => r[0] !== p.id);
        if (mine.length)
            send(p.ws, { t: 'snap', p: mine });
    }
    for (const w of watchers)
        send(w.ws, { t: 'snap', p: rows });
}, 66);
setInterval(() => {
    for (const ws of wss.clients) {
        if (ws.alive === false) {
            ws.terminate();
            continue;
        }
        ws.alive = false;
        try {
            ws.ping();
        }
        catch (err) { }
    }
}, 20000);
server.listen(PORT, HOST, () => console.log(`mocean server on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
process.on('SIGINT', () => { wss.close(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 500); });
