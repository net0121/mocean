# mocean

## Play offline

- Open `index.html` in a browser. Nothing is downloaded.
- Or host the folder (HTTPS or localhost) and visit it once. After that it loads without a connection.

Progress is saved in the browser.

When players are online the title screen follows them around. Your server needs this version of `server.js` for that.

## Multiplayer

    npm install
    npm start

Then open http://localhost:3000. Other devices on the same Wi-Fi can join using this computer's IP address, no internet needed.

## Dev permissions

1. Set `DEV_KEY` on the server, e.g. `DEV_KEY=something-long npm start`. On Render, set it under Environment.
2. In game, type `/devkey <your key>`. You're now the owner.
3. `/grant <name>` gives a connected player the dev commands. `/revoke <name>` takes them away, `/devs` lists them.

Grants are saved in `.permissions.json`. Hosts with temporary disks (Render's free plan) lose it on restart.

## Changing the code

The source is TypeScript in `src/`. Don't edit `js/` or `server.js` by hand, they get overwritten.

    npm install
    npm run build

All of the TypeScript is checked in strict mode. Message types are in `src/shared/protocol.d.ts`.
PixiJS objects are typed as `any`.

## Developer room

Type `/devroom` (devs only, not listed in `/help`), or use the button in the dev menu. It has every ability, no cooldowns and practice targets, and nothing in it is saved. Playing solo, `/name iamdev` makes you a dev.

## PvP and powers

PvP is off until you press the PvP button or type `/pvp on`, and only players who both have it on can hurt each other. Shoot with `1` (or the Shoot button). The server checks range and rate, but each game keeps its own health, so a modified client could cheat.

Levelling up unlocks Warp Pearl (2), Kelp Grapple (3), Falling Stars (5), Rainbow Orb (9) and Mega Laser (10, aimed with the mouse or a finger).

Ultima is a sidequest: find three star shards to learn it, three deeper ones for Ultira, then defeat Nessie for Ultiga. `/quest` shows the next step.

The Loch Ness Monster swims in open water east of cave 20, about 450 m down. Swim close and use Bubble Shot and your level-up powers. Each player fights their own copy.
