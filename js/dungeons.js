"use strict";
(function (global) {
    "use strict";
    global.MoceanDungeons = function (ctx) {
        const { app, world, player, keys, rand, randi, clamp, lerpAngle, floorY, PLAYER_COLORS, SHARK_COLORS, drawFishShape, view, hideWhenInside, addXP, popText, burstBubbles, playBlip, isStarted, getLevel, getDifficulty, mouseScreen, showHoverLabel, hideHoverLabel } = ctx;
        const SAVE_KEY = 'mocean.dungeons.v2';
        const OLD_SAVE_KEY = 'mocean.dungeons.v1';
        const OLD_TO_NEW = { 1: 1, 2: 4, 3: 3, 4: 18, 5: 9 }; // old v1 cave numbers -> new ones
        const BIO = MoceanBiomes;
        const T = 110, TAU = Math.PI * 2;
        const BASE_HP = 5;
        const ROUND = { cap: PIXI.LINE_CAP.ROUND, join: PIXI.LINE_JOIN.ROUND };
        // one row per cave, west to east. x comes from biomes.js
        const RAW = [
            [1, 'Coral Hollow', 5, 4, 3, 0x2b6f78, 0x0a2a33, 0x7fe8d4, 0, 'shapeshift', ['crab', 'urchin'],
                { kind: 'crab', name: 'Claw Baron', r: 60 }],
            [2, 'Anemone Maze', 5, 4, 3, 0x8a3a6f, 0x2a0b22, 0xff9bd2, 0, 'rapid', ['puffer', 'urchin'],
                { kind: 'puffer', name: 'Captain Bloat', r: 54 }],
            [3, 'Glimmer Grotto', 6, 5, 4, 0x5a3a8a, 0x150b2a, 0xd59bff, 5200, 'glow', ['jelly', 'angler'],
                { kind: 'angler', name: 'Lantern King', r: 58 }],
            [4, 'Kelp Labyrinth', 7, 5, 4, 0x2f6b3a, 0x0b2412, 0xb6ff7a, 3000, 'dash', ['eel', 'puffer'],
                { kind: 'eel', name: 'Kelp Strangler', r: 44 }],
            [5, 'Sargasso Tangle', 7, 5, 5, 0x4a6a2a, 0x141f0b, 0xe0ff7a, 0, 'triple', ['jelly', 'eel'],
                { kind: 'jelly', name: 'Sargasso Queen', r: 58, pal: [0x7fe8a8, 0xd5ff9b] }],
            [6, "Siren's Cove", 8, 6, 5, 0x3a7a9a, 0x0b2330, 0xa8f0ff, 2400, 'heal', ['jelly', 'puffer', 'eel'],
                { kind: 'siren', name: 'Lorelei, the Siren Queen', r: 70, legend: true }],
            [7, 'Drowned Citadel', 8, 6, 5, 0x5a6068, 0x14171c, 0xcfd8e4, 0, 'magnet', ['crab', 'eel', 'urchin'],
                { kind: 'crab', name: 'Iron Lobster Warlord', r: 68, pal: [0x9aa8b8, 0xe6f0ff] }],
            [8, 'Shipwreck Graveyard', 9, 6, 6, 0x6a4e33, 0x1f150b, 0xe8c88a, 0, 'camo', ['eel', 'crab', 'angler'],
                { kind: 'ghostship', name: 'The Flying Dutchman', r: 84, legend: true }],
            [9, 'Tidal Temple', 9, 7, 6, 0x8a7a3a, 0x2a230b, 0xffe28a, 1100, 'wings', ['jelly', 'crab', 'puffer', 'eel'],
                { kind: 'shark', name: 'Tidal Megalodon', r: 60 }],
            [10, 'Ember Vents', 10, 7, 6, 0x7a3a22, 0x2a0f08, 0xff9d5c, 0, 'ink', ['urchin', 'puffer', 'crab'],
                { kind: 'ray', name: 'Magma Manta', r: 62 }],
            [11, 'Obsidian Forge', 10, 7, 7, 0x5a2a2a, 0x1f0a0a, 0xff6a3a, 0, 'whirl', ['crab', 'eel', 'urchin'],
                { kind: 'dragon', name: 'Ryujin, the Dragon King', r: 76, legend: true }],
            [12, 'Thunder Spire', 11, 7, 7, 0x6a5a1f, 0x241f08, 0xffe14d, 3800, 'chain', ['eel', 'jelly', 'puffer'],
                { kind: 'eel', name: 'Thunder Eel Tyrant', r: 56, pal: [0xffe14d, 0xffffff] }],
            [13, 'Frostbite Cavern', 11, 8, 7, 0x5a8aa8, 0x0e2230, 0xdff6ff, 0, 'pierce', ['puffer', 'urchin', 'jelly'],
                { kind: 'shark', name: 'Great White Frostjaw', r: 66, cols: { body: 0xe8f4ff, fin: 0xffffff } }],
            [14, 'Glacier Gullet', 12, 8, 8, 0x4a7a9a, 0x0b1f30, 0xbfe9ff, 1700, 'sonar', ['jelly', 'angler', 'eel'],
                { kind: 'turtle', name: 'Aspidochelone, the Island Turtle', r: 88, legend: true }],
            [15, 'Midgard Deep', 12, 8, 8, 0x3a4a8a, 0x0a0f2a, 0x9bb8ff, 0, 'ripple', ['eel', 'crab', 'angler'],
                { kind: 'serpent', name: 'Jormungandr, the World Serpent', r: 80, legend: true, pal: [0x7aa8ff, 0xdff6ff] }],
            [16, 'Twilight Bloom', 13, 8, 8, 0x6a3a8a, 0x1a0b2a, 0xff7ad9, 0, 'riptide', ['jelly', 'urchin', 'angler'],
                { kind: 'hydra', name: 'The Sea Hydra', r: 78, legend: true }],
            [17, 'Lantern Warren', 13, 9, 9, 0x2a7a6a, 0x082420, 0x58ffd8, 6300, 'ghost', ['angler', 'jelly', 'eel'],
                { kind: 'angler', name: 'Deepglow Matriarch', r: 70, pal: [0x58e0d0, 0xa8ffe8] }],
            [18, 'Abyssal Vault', 14, 9, 9, 0x7a2f3f, 0x2a0b13, 0xff7a8f, 0, 'shield', ['urchin', 'angler', 'eel'],
                { kind: 'kraken', name: 'Abyss Kraken', r: 72, legend: true }],
            [19, 'Charybdis Maw', 14, 9, 10, 0x2a2a5a, 0x0b0b1f, 0x7a9bff, 4600, 'cannon', ['jelly', 'angler', 'crab', 'eel'],
                { kind: 'charybdis', name: 'Charybdis, the Devouring Maw', r: 84, legend: true }],
            [20, "Leviathan's Throne", 15, 10, 10, 0x3a2a6a, 0x0e0a22, 0xffd36a, 0, 'tsunami', ['eel', 'angler', 'jelly', 'crab', 'puffer'],
                { kind: 'leviathan', name: 'Leviathan, the Sea Serpent King', r: 92, legend: true }],
            [21, 'Abyssal Gauntlet', 16, 10, 12, 0x252b48, 0x090d1b, 0x8aa8ff, -6800, 'quad', ['kraken', 'eel', 'angler'], { kind: 'sky_crown', name: 'Astraeus, the Void Crown', r: 96, legend: true, pal: [0x8aa8ff, 0xe5f0ff] }],
            [22, 'The Drowned Archive', 17, 11, 13, 0x34475a, 0x0b1722, 0x9be8ff, -7120, 'surge', ['ghostship', 'jelly', 'urchin'], { kind: 'sky_archivist', name: 'Mnemora, the Star Archivist', r: 102, legend: true, pal: [0x9be8ff, 0xffffff] }],
            [23, 'Black Coral Cathedral', 18, 11, 14, 0x462c56, 0x14091c, 0xff8fdb, -7440, 'flame', ['siren', 'angler', 'crab'], { kind: 'sky_seraph', name: 'Vespera, Coral Seraph', r: 100, legend: true, pal: [0xff8fdb, 0xffd7f2] }],
            [24, 'The Furnace Below', 19, 12, 15, 0x623321, 0x1c0a05, 0xff713b, -7760, 'decoy', ['dragon', 'eel', 'puffer'], { kind: 'sky_solar', name: 'Heliophage, the Sun-Eater', r: 108, legend: true, pal: [0xff713b, 0xffdf75] }],
            [25, 'Glacier of Teeth', 20, 12, 16, 0x4a6377, 0x101c29, 0xc9f5ff, -8080, 'freeze', ['shark', 'turtle', 'urchin'], { kind: 'sky_frost', name: 'Nix-Null, the Frozen Comet', r: 112, legend: true, pal: [0xc9f5ff, 0xffffff] }],
            [26, 'The Starless Maze', 21, 13, 17, 0x32264f, 0x0d0718, 0xc7a4ff, -8400, 'boomerang', ['hydra', 'jelly', 'angler'], { kind: 'sky_wraith', name: 'The Umbral Choir', r: 112, legend: true, pal: [0xc7a4ff, 0x6540a8] }],
            [27, 'Throne of Broken Tides', 22, 13, 18, 0x254e62, 0x07151e, 0x65e6ff, -8720, 'nova', ['serpent', 'kraken', 'eel'], { kind: 'sky_titan', name: 'Pelagor, Sky-Tide Titan', r: 118, legend: true, pal: [0x65e6ff, 0xd9ffff] }],
            [28, 'The Hollow Moon', 23, 14, 19, 0x4b3e72, 0x110d24, 0xe2c7ff, -9040, 'leech', ['ray', 'siren', 'angler'], { kind: 'sky_moon', name: 'Lunaclysm, the Hollow Moon', r: 120, legend: true, pal: [0xe2c7ff, 0xffffff] }],
            [29, 'Grave of the First Sea', 24, 14, 20, 0x343a49, 0x080b13, 0xc4d6e8, -9360, 'mine', ['ghostship', 'charybdis', 'kraken'], { kind: 'sky_reaper', name: 'The First Reaper', r: 124, legend: true, pal: [0xc4d6e8, 0x7d8aa8] }],
            [30, 'The Endless Pressure', 25, 15, 21, 0x1d3c50, 0x050d15, 0x55cfff, -9680, 'stars', ['leviathan', 'serpent', 'hydra'], { kind: 'sky_maelstrom', name: 'Vortexion, the Living Maelstrom', r: 128, legend: true, pal: [0x55cfff, 0x9b7cff] }],
            [31, 'Tempest Engine', 26, 15, 22, 0x3d405d, 0x0c0d1b, 0xffc56f, -13300, 'octa', ['dragon', 'ray', 'eel'], { kind: 'sky_tempest', name: 'Keraunos, Storm-Heart', r: 132, legend: true, pal: [0xffc56f, 0xffffff] }],
            [32, 'The Shattered Current', 27, 16, 23, 0x27575a, 0x06191a, 0x78ffe0, -14000, 'seekers', ['hydra', 'kraken', 'siren'], { kind: 'sky_prism', name: 'Prismarch, the Shattered Current', r: 136, legend: true, pal: [0x78ffe0, 0xff8fdb] }],
            [33, 'Abyss Without End', 28, 16, 24, 0x2b2145, 0x080511, 0xd59bff, -13600, 'shrink', ['charybdis', 'leviathan', 'angler'], { kind: 'sky_null', name: 'Nullith, the Unmaking', r: 140, legend: true, pal: [0xd59bff, 0x3a245f] }],
            [34, 'The Last Horizon', 29, 17, 25, 0x263f68, 0x060c20, 0x9be8ff, -14700, 'anchor', ['serpent', 'dragon', 'kraken'], { kind: 'sky_horizon', name: 'Horizara, World-Ender', r: 146, legend: true, pal: [0x9be8ff, 0xffd36a] }],
            [35, 'Lotan’s End', 31, 18, 28, 0x33205d, 0x070313, 0xffd36a, -15700, 'beam', ['leviathan', 'hydra', 'charybdis', 'dragon'], { kind: 'sky_lotan', name: 'Leviathan-Lotan', r: 172, legend: true, finalBoss: true, pal: [0xffd36a, 0x9b7cff] }],
            // the Endless Sky
            [36, 'The Cloud Nursery', 0, 0, 0, 0x7a9ac8, 0x23385a, 0xffffff, -200500, '', ['jelly', 'puffer', 'ray'], { kind: 'sky_seraph', name: 'Gulper, the Bottomless', r: 126, legend: true, pal: [0xffffff, 0x9be8ff] }],
            [37, 'Sunspire Steps', 0, 0, 0, 0xb98a4a, 0x3a2a14, 0xffe28a, -200900, '', ['dragon', 'crab', 'eel'], { kind: 'sky_solar', name: 'Cinderjaw, the Ember Angler', r: 130, legend: true, pal: [0xffe28a, 0xff8f5a] }],
            [38, 'The Thunder Loft', 0, 0, 0, 0x565a86, 0x14162c, 0xfff06a, -199000, '', ['eel', 'serpent', 'jelly'], { kind: 'sky_tempest', name: 'Voltmaw, the Storm Hammerhead', r: 134, legend: true, pal: [0xfff06a, 0x9b7cff] }],
            [39, 'Aurora Hollow', 0, 0, 0, 0x3a8a7a, 0x0c2a28, 0x7dffc8, -198800, '', ['siren', 'kraken', 'angler'], { kind: 'sky_prism', name: 'Prismclaw, the Crystal Crab', r: 138, legend: true, pal: [0x7dffc8, 0xff8fdb] }],
            [40, 'The Mirror at the Top', 0, 0, 0, 0x8a8aa8, 0x14141f, 0xffffff, -202400, '', ['shark', 'eel', 'jelly', 'angler'], { kind: 'you', name: 'You', r: 46, legend: true, finalBoss: true, pal: [0xffa45c, 0xffd8a8] }]
        ];
        const SEA_CAVES = 35;
        const SKY_X = { 36: -2600, 37: 2700, 38: -4200, 39: 4300, 40: 0 };
        let prevArea = 0, prevBossHp = 0;
        const DUNGEONS = RAW.map(([id, name, _mw, _mh, _guards, wall, floor, accent, floatY, ability, enemies, boss]) => {
            const mh = 4 + Math.floor(id * 0.4);
            let mw = 5 + Math.floor(id * 0.6);
            while (mw * mh <= prevArea)
                mw++;
            prevArea = mw * mh;
            const guards = 3 + id + Math.floor(id / 3);
            let bossHp = (id < 10 ? 12 + 3 * id : (12 + 4 * id) * (1 + 0.08 * (id - 9))) * (boss.legend ? (id < 10 ? 1.4 : 1.12) : 1);
            if (id >= 21)
                bossHp *= 1.55 + (id - 21) * 0.12;
            if (boss.finalBoss)
                bossHp *= 5.5;
            if (id > 35)
                bossHp = [10000, 11000, 12000, 13000, 18000][id - 36];
            if (boss.kind === 'you')
                bossHp *= 3;
            bossHp = Math.max(Math.round(bossHp), prevBossHp + 2);
            prevBossHp = bossHp;
            const d = { id, name, x: SKY_X[id] !== undefined ? SKY_X[id] : BIO.dungeonX(id), mw, mh, guards, wall, floor, accent, ability, enemies, boss, bossHp, finalBoss: !!boss.finalBoss };
            if (floatY)
                d.floatY = floatY;
            d.rock = BIO.mixHex(wall, 0x202028, 0.45);
            d.biome = BIO.biomeForCave(id);
            d.legend = !!boss.legend;
            const SKY_THEMES = [
                ['Astra Crown Reach', 'star-runes', 'gravity wells', 0x8aa8ff],
                ['Archive of Falling Stars', 'constellations', 'starlight mines', 0x9be8ff],
                ['Black Coral Basilica', 'coral-spires', 'thorn blooms', 0xff8fdb],
                ['Solar Furnace', 'magma-veins', 'ember vents', 0xff713b],
                ['Cometglass Glacier', 'ice-fractures', 'frost bursts', 0xc9f5ff],
                ['Choir of the Starless', 'void-sigils', 'void pulses', 0xc7a4ff],
                ['Broken Tide Throne', 'tidal-rings', 'surge currents', 0x65e6ff],
                ['Hollow Moon Grotto', 'lunar-phases', 'moon shards', 0xe2c7ff],
                ['First Sea Ossuary', 'bone-mosaics', 'soul wisps', 0xc4d6e8],
                ['Endless Pressure Engine', 'maelstrom-spirals', 'pressure bursts', 0x55cfff],
                ['Stormheart Foundry', 'lightning-traces', 'storm strikes', 0xffc56f],
                ['Prismatic Shatterways', 'prism-facets', 'prism beams', 0x78ffe0],
                ['Null Sea Expanse', 'erasure-marks', 'null zones', 0xd59bff],
                ['World-End Horizon', 'horizon-arcs', 'horizon waves', 0x9be8ff],
                ['Lotan’s Secret Reliquary', 'ancient-scales', 'Lotan surge', 0xffd36a],
                ['Nimbus Nursery', 'horizon-arcs', 'cloud bursts', 0xffffff],
                ['Sunspire', 'magma-veins', 'sun flares', 0xffe28a],
                ['Thunder Loft', 'lightning-traces', 'storm strikes', 0xfff06a],
                ['Aurora Hollow', 'prism-facets', 'aurora beams', 0x7dffc8],
                ['The Mirror', 'prism-facets', 'reflections', 0xffffff]
            ];
            if (id >= 21 && SKY_THEMES[id - 21]) {
                const sky = SKY_THEMES[id - 21];
                d.skyTheme = { name: sky[0], motif: sky[1], hazardName: sky[2], hazardColor: sky[3] };
            }
            boss.legend = d.legend;
            return d;
        });
        const ABILITIES = {
            shapeshift: { name: 'Shapeshift', key: 'F', desc: 'Morph into a shark (bigger, 2x-damage bubbles) or a glass minnow' },
            dash: { name: 'Tidal Dash', key: 'Shift', desc: 'Burst of speed' },
            glow: { name: 'Biolight', key: 'G', desc: 'Glow to light up dark caves' },
            shield: { name: 'Bubble Shield', key: 'B', desc: 'Guardians pass right through you, and enemy shots bounce back at them' },
            wings: { name: 'Sea Wings', key: 'Space', desc: 'Hold Space in the air to glide' },
            rapid: { name: 'Rapid Bubbles', key: 'Q', dur: 360, cd: 900, caveOnly: true, desc: 'Fire bubbles 2.6x faster for 6 s' },
            triple: { name: 'Triple Shot', key: 'E', dur: 480, cd: 1080, caveOnly: true, desc: 'Bubbles fly in a 3-way fan for 8 s' },
            heal: { name: 'Tide Heal', key: 'T', cd: 2700, caveOnly: true, desc: 'Restore 2 hearts, plus 1 for every 2 heart upgrades' },
            magnet: { name: 'Pearl Magnet', key: 'U', dur: 600, cd: 1500, desc: 'Pearls fly to you and you eat from further away for 10 s' },
            camo: { name: 'Camouflage', key: 'C', dur: 360, cd: 1680, caveOnly: true, desc: 'Guardians and bosses lose track of you for 6 s' },
            ink: { name: 'Ink Cloud', key: 'Y', dur: 360, cd: 1320, caveOnly: true, desc: 'A cloud that blinds and slows guardians and eats enemy shots' },
            whirl: { name: 'Whirlpool', key: 'V', dur: 240, cd: 1800, caveOnly: true, desc: 'A vortex that drags guardians in and shreds them' },
            chain: { name: 'Chain Lightning', key: 'Z', cd: 1200, caveOnly: true, desc: 'Zap up to 4 enemies for 2 damage each' },
            pierce: { name: 'Piercing Bubbles', key: 'R', dur: 420, cd: 1200, caveOnly: true, desc: 'Bubbles punch through enemies and hit twice as hard for 7 s' },
            sonar: { name: 'Sonar Ping', key: 'O', cd: 1500, desc: 'Reveal the whole cave map (or point to the next cave)' },
            ripple: { name: 'Time Ripple', key: 'I', dur: 240, cd: 1800, caveOnly: true, desc: 'Everything hostile slows to 40% for 4 s' },
            riptide: { name: 'Riptide', key: 'P', cd: 1500, caveOnly: true, desc: 'Shockwave: 2 damage and a big shove to everything near you' },
            ghost: { name: 'Ghost Current', key: 'N', dur: 150, cd: 2400, caveOnly: true, desc: 'Swim through cave walls for 2.5 s (not during a boss fight)' },
            cannon: { name: 'Pearl Cannon', key: 'X', cd: 1320, caveOnly: true, desc: 'One giant piercing bubble: 6 damage' },
            tsunami: { name: 'Tsunami', key: 'M', cd: 3600, caveOnly: true, desc: 'A wave wipes enemy shots and hits everything hard' },
            quad: { name: 'Quad Shot', key: '4', dur: 480, cd: 1080, caveOnly: true, desc: 'Bubbles fly in a 4-way fan for 8 s' },
            surge: { name: 'Overdrive', key: 'H', dur: 240, cd: 1080, desc: 'A long, fast boost: 2.6x speed for 4 s, in caves and open water (Tidal Dash is only a quick burst)' },
            nova: { name: 'Nova Burst', key: 'K', cd: 1500, caveOnly: true, desc: 'A blinding ring: 5 damage to everything near you, and it erases enemy shots' },
            octa: { name: 'Octa Shot', key: 'J', dur: 420, cd: 1200, caveOnly: true, desc: 'Bubbles fly out in 8 directions at once for 7 s' },
            flame: { name: 'Clinging Flame', key: 'A', cd: 900, caveOnly: true, desc: 'A spark that hits hard, sticks, and keeps burning for 4 s' },
            decoy: { name: 'Decoy Shrimp', key: 'S', dur: 300, cd: 1200, caveOnly: true, desc: 'Drop a fake snack that lures guardians, then pops' },
            freeze: { name: 'Frost Snap', key: 'D', cd: 1500, caveOnly: true, desc: 'Freeze nearby enemies solid for 3 s (bosses for 2 s)' },
            boomerang: { name: 'Shell Boomerang', key: 'W', cd: 420, caveOnly: true, desc: 'A spinning shell that freezes what it hits, going out and coming back' },
            leech: { name: 'Lamprey Bite', key: 'L', cd: 900, caveOnly: true, desc: 'A lamprey bites the closest enemy and brings you back a heart' },
            mine: { name: 'Sea Mine', key: '5', cd: 480, caveOnly: true, desc: 'Leave a mine that explodes when something swims close (up to 4)' },
            stars: { name: 'Starfish Guard', key: '6', dur: 480, cd: 1500, caveOnly: true, desc: 'Four starfish circle you, hurting enemies and blocking shots for 8 s' },
            seekers: { name: 'Seeker Fish', key: '7', cd: 1200, caveOnly: true, desc: 'Five little fish that chase down enemies on their own' },
            shrink: { name: 'Shrink Spell', key: '8', cd: 1500, caveOnly: true, desc: 'Shrink nearby enemies for 6 s (bosses 4 s): they take double damage' },
            anchor: { name: 'Anchor Drop', key: '9', cd: 1200, caveOnly: true, desc: 'Drop an anchor on the closest enemy, crushing and stunning the area' },
            beam: { name: 'Lantern Beam', key: '0', dur: 240, cd: 900, desc: 'A wide cone of light you aim: it burns, freezes guardians, melts enemy shots and lights up the cave' },
            shoot: { name: 'Bubble Shot', key: '1', cd: 18, pvp: true, desc: 'Fire a bubble at another PvP player' },
            warp: { name: 'Warp Pearl', key: '2', cd: 420, level: 2, desc: 'Blink forward in the direction you face' },
            grapple: { name: 'Kelp Grapple', key: '3', cd: 90, level: 3, desc: 'Aim a vine, zip to it unharmed, and slam into whatever it grabs' },
            starfall: { name: 'Falling Stars', key: '-', cd: 900, level: 5, desc: 'Stars rain down on the closest enemy' },
            laser: { name: 'Mega Laser', key: ';', dur: 360, cd: 720, level: 30, need: 30, desc: 'A colossal beam you aim yourself. Goes through walls and shields' },
            ultima: { name: 'Ultima', key: "'", cd: 2700, desc: 'Charge up, then blast everything around you. Grows stronger through its sidequest' },
            orb: { name: 'Rainbow Orb', key: ',', cd: 600, level: 9, desc: 'A bouncing orb that keeps hitting for 7 s' },
            // Tide Majic
            sword: { name: 'Majic Sword', key: '=', dur: 600, cd: 1500, majic: true, desc: 'Tide Majic: a ridiculous sword for 10 s. Press Space to slash for catastrophic damage' },
            missiles: { name: 'Missiles', key: '[', cd: 900, majic: true, desc: 'Tide Majic: seven strong homing missiles that explode on impact' },
            breath: { name: 'Aqua Breath', key: ']', dur: 200, cd: 1100, majic: true, desc: 'Tide Majic: blast a torrent of water where you aim' },
            duck: { name: 'Mega Ducky', key: '.', cd: 1400, majic: true, desc: 'Tide Majic: a giant rubber duck falls on your enemy. Squeak.' },
            disco: { name: 'Disco Fever', key: '\\', dur: 420, cd: 2400, majic: true, desc: 'Tide Majic: a disco ball zaps everything around you and makes guardians too busy dancing to fight' },
            hammer: { name: 'Bonk Hammer', key: '`', cd: 1200, majic: true, desc: 'Tide Majic: a huge magic hammer. Every enemy nearby, bosses too, cannot attack for 5 s' }
        };
        const TIMED = Object.keys(ABILITIES).filter(id => ABILITIES[id].cd);
        const FORMS = {
            fish: { name: 'Reef Fish', colors: PLAYER_COLORS, size: 1.0, speed: 1.0, level: 0 },
            shark: { name: 'Shark', colors: SHARK_COLORS, size: 1.55, speed: 1.12, level: 3 },
            minnow: { name: 'Glass Minnow', colors: { body: 0xbff5ff, fin: 0xffffff }, size: 0.55, speed: 1.4, level: 0 }
        };
        const FORM_ORDER = ['fish', 'shark', 'minnow'];
        // save
        const save = { cleared: [], form: 'fish', glow: false, up: { hearts: 0, rate: 0, str: 0 }, temp: [], won: [] };
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (raw)
                Object.assign(save, JSON.parse(raw));
            else {
                const old = JSON.parse(localStorage.getItem(OLD_SAVE_KEY) || 'null'); // carry over a v1 save just in case ;)
                if (old) {
                    save.cleared = (old.cleared || []).map((n) => OLD_TO_NEW[n]).filter(Boolean);
                    save.form = old.form || 'fish';
                    save.glow = !!old.glow;
                }
            }
        }
        catch (err) { }
        save.up = Object.assign({ hearts: 0, rate: 0, str: 0 }, save.up);
        function persist() { try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(save));
        }
        catch (err) { } }
        // party progress is on loan. leaving returns it, except final-seven caves you beat yourself
        const FINAL_SEVEN = 34;
        let inParty = false, partySeed = 0;
        const ownCaves = () => save.cleared.filter(id => !save.temp.includes(id) || save.won.includes(id));
        function leaveParty() {
            inParty = false;
            partySeed = 0;
            if (save.keep) {
                save.keep = false;
                save.temp = [];
                save.won = [];
                persist();
                return;
            }
            if (!save.temp.length)
                return;
            save.cleared = save.cleared.filter(id => !save.temp.includes(id) || (id >= FINAL_SEVEN && save.won.includes(id)));
            save.temp = [];
            save.won = [];
            persist();
        }
        function party(members, theirs, keep = false, seed = 0) {
            if (!members.length) {
                leaveParty();
                return;
            }
            inParty = true;
            partySeed = seed;
            save.keep = keep;
            const gone = keep ? [] : save.temp.filter(id => !theirs.includes(id) && !save.won.includes(id));
            save.cleared = save.cleared.filter(id => !gone.includes(id));
            save.temp = save.temp.filter(id => !gone.includes(id));
            for (const id of theirs)
                if (!save.cleared.includes(id)) {
                    save.cleared.push(id);
                    save.temp.push(id);
                }
            persist();
        }
        leaveParty(); // closing the game counts as leaving
        // upgrades, one every 3 levels
        const UP_CAP = { hearts: 7, rate: 8, str: 10 };
        const UP_KEYS = ['hearts', 'rate', 'str'];
        // difficulty scaling for caves
        const DIFF = {
            peaceful: { guards: 0.5, speed: 0.8, shooter: 0, bossHp: 0.7, shot: 0.85, rest: 1.3, hearts: 2, inv: 160, xp: 0.75 },
            normal: { guards: 1, speed: 1, shooter: 1, bossHp: 1, shot: 1, rest: 1, hearts: 0, inv: 110, xp: 1 },
            hard: { guards: 1.4, speed: 1.2, shooter: 1.5, bossHp: 1.4, shot: 1.15, rest: 0.8, hearts: -1, inv: 80, xp: 1.25 }
        };
        const dif = () => DIFF[getDifficulty ? getDifficulty() : 'normal'] || DIFF.normal;
        const gain = (n, label) => devRoom ? undefined : addXP(Math.max(1, Math.round(n * dif().xp)), label);
        const maxHp = () => Math.max(3, BASE_HP + save.up.hearts + dif().hearts);
        const rateMul = () => 1 + 0.12 * save.up.rate;
        const strMul = () => 1 + 0.25 * save.up.str;
        const upUsed = () => save.up.hearts + save.up.rate + save.up.str;
        const upOwed = () => Math.max(0, Math.floor(getLevel() / 3) - upUsed());
        const upOpen = (k) => save.up[k] < UP_CAP[k];
        const UPGRADES = {
            hearts: { name: 'Bigger Heart', icon: '♥', desc: '+1 max heart in caves, and heal 1 now',
                now: () => `${maxHp()} hearts`, next: () => `${maxHp() + 1} hearts` },
            rate: { name: 'Bubble Rate', icon: '○', desc: 'Fire bubbles 12% faster',
                now: () => `${Math.round(rateMul() * 100)}% fire rate`, next: () => `${Math.round((rateMul() + 0.12) * 100)}% fire rate` },
            str: { name: 'Strength', icon: '✦', desc: '+25% damage to guardians and bosses',
                now: () => `${Math.round(strMul() * 100)}% damage`, next: () => `${Math.round((strMul() + 0.25) * 100)}% damage` }
        };
        let scene = null;
        let devRoom = false;
        function has(id) {
            const ab = ABILITIES[id];
            if (ab.pvp)
                return (ctx.pvpOn() || ctx.bossNear()) && !active;
            if (devRoom || scene?.id === id)
                return true;
            if (ab.majic)
                return !!save.majic?.includes(id);
            if (id === 'ultima')
                return ctx.ultimaTier() > 0;
            if (ab.level)
                return getLevel() >= ab.level && (!ab.need || save.cleared.includes(ab.need));
            return save.cleared.some(n => DUNGEONS[n - 1]?.ability === id);
        }
        const unlockedList = () => Object.keys(ABILITIES).filter(has);
        if (!has('shapeshift'))
            save.form = 'fish';
        const caveC = new PIXI.Container();
        const caveG = new PIXI.Graphics();
        caveC.addChild(caveG);
        const dungeonC = new PIXI.Container();
        dungeonC.visible = false;
        const mazeG = new PIXI.Graphics();
        const entG = new PIXI.Graphics();
        const bossG = new PIXI.Graphics();
        dungeonC.addChild(mazeG, entG, bossG);
        const labels = DUNGEONS.map(d => {
            const t = new PIXI.Text('', { fontFamily: 'Roboto Mono, monospace', fontSize: 15, fill: 0xdff6ff,
                stroke: 0x000000, strokeThickness: 3 });
            t.anchor.set(0.5, 1);
            caveC.addChild(t);
            return t;
        });
        world.addChildAt(caveC, world.getChildIndex(ctx.terrainG) + 1);
        world.addChildAt(dungeonC, world.getChildIndex(ctx.bubblesG));
        const auraG = new PIXI.Graphics();
        app.stage.addChildAt(auraG, app.stage.getChildIndex(ctx.playerG));
        const darkCanvas = document.createElement('canvas');
        darkCanvas.width = darkCanvas.height = 512;
        {
            const c = darkCanvas.getContext('2d');
            const gr = c.createRadialGradient(256, 256, 0, 256, 256, 256);
            gr.addColorStop(0, 'rgba(1,6,10,0)');
            gr.addColorStop(0.10, 'rgba(1,6,10,0)');
            gr.addColorStop(0.19, 'rgba(1,6,10,0.9)');
            gr.addColorStop(0.26, 'rgba(1,6,10,1)');
            gr.addColorStop(1, 'rgba(1,6,10,1)');
            c.fillStyle = gr;
            c.fillRect(0, 0, 512, 512);
        }
        const darkS = new PIXI.Sprite(PIXI.Texture.from(darkCanvas));
        darkS.anchor.set(0.5);
        darkS.visible = false;
        app.stage.addChild(darkS);
        const bar = document.createElement('div');
        bar.id = 'ability-bar';
        document.body.appendChild(bar);
        const chips = {};
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ability-close';
        closeBtn.textContent = 'Close \u2715';
        closeBtn.addEventListener('click', () => { abOpen = false; refreshBar(); });
        bar.appendChild(closeBtn);
        for (const id of Object.keys(ABILITIES)) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'ability-chip';
            // a mouse fires on press. a finger fires on tap, so dragging the list only scrolls it
            b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.pointerType === 'touch')
                return; e.preventDefault(); activate(id); });
            b.addEventListener('click', (e) => { if (e.pointerType !== 'touch')
                return; activate(id); abOpen = false; refreshBar(); });
            bar.appendChild(b);
            chips[id] = b;
        }
        // with a mouse you can also list the ones still locked, and hover to see what they do
        const allBtn = document.createElement('button');
        allBtn.type = 'button';
        allBtn.className = 'ability-chip ability-all';
        allBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); showAll = !showAll; refreshBar(); });
        bar.appendChild(allBtn);
        let showAll = false;
        function tooltip(id) {
            const ab = ABILITIES[id];
            const cave = DUNGEONS.find(d => d.ability === id);
            const how = has(id) ? '' : id === 'ultima' ? '\nSomeone out there knows its secret' : ab.pvp ? '\nTurn PvP on to use it' : ab.level ? `\nUnlocks at level ${ab.level}${ab.need ? ` after clearing cave ${ab.need}` : ''}` : cave ? `\nClear cave ${cave.id}: ${cave.name}` : '';
            return `${ab.desc}\nKey: ${ab.key}${ab.cd && ab.cd >= 120 ? ` \u00B7 ${Math.round(ab.cd / 60)}s cooldown` : ''}${how}`;
        }
        // on the ol' tele, the abilities hide behind one button
        const isTouch = window.matchMedia ? window.matchMedia('(pointer:coarse)') : { matches: false };
        const abBtn = document.createElement('button');
        abBtn.id = 'ability-toggle';
        abBtn.type = 'button';
        abBtn.textContent = 'Abilities';
        abBtn.style.display = 'none';
        abBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); abOpen = !abOpen; refreshBar(); });
        document.body.appendChild(abBtn);
        let abOpen = false;
        const mapEl = document.createElement('canvas');
        mapEl.id = 'dungeon-map';
        document.body.appendChild(mapEl);
        const mapCtx = mapEl.getContext('2d');
        const banner = document.createElement('div');
        banner.id = 'ability-banner';
        banner.innerHTML = '<div class="ab-small"></div><div class="ab-big"></div><div class="ab-desc"></div>';
        document.body.appendChild(banner);
        function showBanner(small, big, desc) {
            banner.children[0].textContent = small;
            banner.children[1].textContent = big;
            banner.children[2].textContent = desc || '';
            banner.classList.remove('show');
            void banner.offsetWidth;
            banner.classList.add('show');
        }
        const waterBgEl = document.getElementById('water-bg');
        const caveHud = document.createElement('div');
        caveHud.id = 'cave-hud';
        caveHud.style.display = 'none';
        document.body.appendChild(caveHud);
        const upMenu = document.createElement('div');
        upMenu.id = 'upgrade-menu';
        upMenu.style.display = 'none';
        upMenu.innerHTML = '<div class="up-box"><div class="up-small"></div><div class="up-big">Choose an upgrade</div><div class="up-cards"></div></div>';
        document.body.appendChild(upMenu);
        const upSmall = upMenu.querySelector('.up-small'), upCards = upMenu.querySelector('.up-cards');
        let menuOpen = false, menuDelay = -1;
        function openUpgradeMenu() {
            menuOpen = true;
            hideHoverLabel();
            keys.left = keys.right = keys.up = keys.down = keys.space = false;
            const n = upOwed();
            upSmall.textContent = `Level ${getLevel()} · ${n} upgrade${n > 1 ? 's' : ''} to pick`;
            upCards.innerHTML = '';
            UP_KEYS.forEach((k, i) => {
                const u = UPGRADES[k], open = upOpen(k), btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'up-card' + (open ? '' : ' maxed');
                btn.disabled = !open;
                btn.innerHTML = `<div class="up-key">${i + 1}</div><div class="up-icon">${u.icon}</div><div class="up-name">${u.name}</div>` +
                    `<div class="up-desc">${u.desc}</div><div class="up-stat">${open ? `${u.now()} → ${u.next()}` : 'MAXED'}</div>` +
                    `<div class="up-lvl">${save.up[k]} / ${UP_CAP[k]}</div>`;
                btn.addEventListener('click', () => chooseUpgrade(k));
                upCards.appendChild(btn);
            });
            upMenu.style.display = 'flex';
        }
        function chooseUpgrade(k) {
            if (!menuOpen || !upOpen(k))
                return;
            save.up[k]++;
            if (k === 'hearts' && M) {
                M.php = Math.min(maxHp(), M.php + 1);
                caveHud._key = null;
            }
            persist();
            menuOpen = false;
            upMenu.style.display = 'none';
            menuDelay = upOwed() > 0 ? 15 : -1;
            burstBubbles(player.x, player.y, 16);
            playBlip();
            popText(UPGRADES[k].name + '!', 'flip');
        }
        function resetUpgrades() { save.up = { hearts: 0, rate: 0, str: 0 }; persist(); if (M)
            caveHud._key = null; }
        function updateUpgradeOffer(dt) {
            if (menuOpen || !isStarted())
                return;
            if (upOwed() > 0 && UP_KEYS.some(upOpen)) {
                if (menuDelay < 0)
                    menuDelay = 100;
                menuDelay -= dt;
                if (menuDelay <= 0) {
                    menuDelay = -1;
                    openUpgradeMenu();
                }
            }
            else
                menuDelay = -1;
        }
        const compass = document.createElement('div');
        compass.id = 'cave-compass';
        compass.style.display = 'none';
        compass.innerHTML = '<div class="cc-arrow">▲</div><div class="cc-label"></div>';
        document.body.appendChild(compass);
        const ccArrow = compass.children[0], ccLabel = compass.children[1];
        // caves 21-30 are in the upturned sea, 31-35 in deep space
        const SPACE_CAVE_Y = -12400, INV_SEA_Y = -6500;
        const placeOf = (d) => !d.floatY ? 'on the seafloor'
            : d.floatY < SPACE_CAVE_Y ? `drifting in deep space, ${Math.round(-d.floatY / 8)} m up`
                : d.floatY < INV_SEA_Y ? `floating in the upturned sea, ${Math.round(-d.floatY / 8)} m up`
                    : `floats ~${Math.round(d.floatY / 8)} m deep`;
        const regionOf = (d) => d.id > SEA_CAVES ? 'Endless Sky' : d.floatY && d.floatY < SPACE_CAVE_Y ? 'Deep Space' : d.floatY && d.floatY < INV_SEA_Y ? 'Upturned Sea' : d.biome.name;
        function updateCompass() {
            if (!isStarted() || active) {
                compass.style.display = 'none';
                return;
            }
            const best = nextCave();
            if (!best) {
                compass.style.display = 'none';
                return;
            }
            // sky caves are reached through the gate, so point there first
            const inSky = ctx.realm().inRealm(player.y), wantSky = best.id > SEA_CAVES;
            const to = wantSky === inSky ? { x: best.x, y: mouthY(best) } : inSky ? ctx.realm().HOME : ctx.realm().GATE;
            const bd = Math.hypot(to.x - player.x, to.y - player.y);
            const W = app.screen.width, H = app.screen.height;
            const dx = to.x - player.x, dy = to.y - player.y;
            if (Math.abs(dx) < W / 2 - 110 && Math.abs(dy) < H / 2 - 70) {
                compass.style.display = 'none';
                return;
            }
            const k = Math.min((W / 2 - 110) / Math.max(Math.abs(dx), 1), (H / 2 - 70) / Math.max(Math.abs(dy), 1));
            compass.style.display = 'block';
            compass.style.left = (W / 2 + dx * k) + 'px';
            compass.style.top = (H / 2 + dy * k) + 'px';
            ccArrow.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)`;
            ccLabel.textContent = `Next: ${best.id}. ${best.name} · ${Math.round(bd / 8)} m`;
        }
        let jammed = 0;
        const mimic = MoceanMimic({
            player,
            size: () => player.size * look().size,
            abilities: () => Object.keys(ABILITIES).filter(has).map(id => ({ id, name: ABILITIES[id].name })),
            shoot: (x, y, a, sp, extra) => shoot(x, y, a, sp, extra),
            hurt: (x, y, n) => { if (shieldT <= 0 && invuln <= 0 && M && !M.done)
                damagePlayer(x, y, n); },
            lock: (frames) => { jammed = frames; },
            popText, burstBubbles, playBlip
        });
        let dashT = 0, dashCd = 0, shieldT = 0, shieldCd = 0, formCd = 0, invuln = 0, enterCd = 0;
        let lightR = 330;
        const TM = {}, CD = {};
        TIMED.forEach(id => { TM[id] = 0; CD[id] = 0; });
        const KEYMAP = {};
        for (const id of Object.keys(ABILITIES)) {
            const k = ABILITIES[id].key;
            if (k !== 'Space')
                KEYMAP[k.length === 1 ? k.toUpperCase() : k] = id;
        }
        const nextCave = () => DUNGEONS.find(d => !save.cleared.includes(d.id)) || null;
        function activate(id) {
            if (!isStarted() || !has(id) || cutNow())
                return;
            if (jammed > 0 && active) {
                popText('Jammed!', 'warn');
                return;
            }
            if (TIMED.includes(id)) {
                useTimed(id);
                return;
            }
            if (id === 'shapeshift') {
                if (formCd > 0)
                    return;
                formCd = 25;
                save.form = FORM_ORDER[(FORM_ORDER.indexOf(save.form) + 1) % FORM_ORDER.length];
                persist();
                ctx.cast(id);
                ctx.onCast(id);
                popText(FORMS[save.form].name, 'flip');
                playBlip();
            }
            else if (id === 'dash') {
                if (dashCd > 0)
                    return;
                const a = player.displayAngle;
                dashT = 14;
                dashCd = devRoom ? 0 : 110;
                player.vx += Math.cos(a) * 12;
                player.vy += Math.sin(a) * 12;
                ctx.cast(id);
                ctx.onCast(id);
                playBlip();
            }
            else if (id === 'glow') {
                save.glow = !save.glow;
                persist();
                if (save.glow)
                    ctx.cast(id);
                ctx.onCast(id);
                popText(save.glow ? 'Biolight on' : 'Biolight off', 'flip');
            }
            else if (id === 'shield') {
                if (shieldCd > 0 || shieldT > 0)
                    return;
                shieldT = 300;
                shieldCd = devRoom ? 0 : 720;
                burstBubbles(player.x, player.y, 16);
                ctx.cast(id);
                ctx.onCast(id);
                popText('Bubble Shield!', 'flip');
                playBlip();
            }
            else if (id === 'wings') {
                ctx.cast(id);
                ctx.onCast(id);
                popText('Sea Wings!', 'flip');
            }
        }
        function useTimed(id) {
            const ab = ABILITIES[id];
            // tapping the sword again swings it, for anyone without a space bar
            if (id === 'sword' && ctx.armed()) {
                ctx.slash();
                return;
            }
            if (ab.caveOnly && !(active && M)) {
                popText(ab.name + ' only works inside caves', 'warn');
                return;
            }
            if (CD[id] > 0)
                return;
            if (EFFECTS[id] ? !EFFECTS[id]() : !ctx.usePower(id))
                return;
            CD[id] = devRoom ? 0 : ab.cd;
            TM[id] = ab.dur || 0;
            if (id === 'shoot') {
                ctx.cast(id);
                ctx.onCast(id);
                return;
            }
            ctx.cast(id);
            ctx.onCast(id);
            burstBubbles(player.x, player.y, 12);
            if (!(id === 'sonar' && !active))
                popText(ab.name + '!', 'flip');
            playBlip();
        }
        let glass = [], cracks = null;
        function shatter(b, fromX, fromY) {
            const R = b.r + 30;
            for (let i = 0; i < 46; i++) {
                const a = i * TAU / 46 + rand(-0.1, 0.1), at = R * (i % 3 === 0 ? rand(0.4, 0.9) : 1);
                const push = fromX === undefined ? 0 : Math.atan2(b.y - fromY, b.x - fromX);
                const sp = rand(2, 8);
                glass.push({ x: b.x + Math.cos(a) * at, y: b.y + Math.sin(a) * at,
                    vx: Math.cos(a) * sp + (fromX === undefined ? 0 : Math.cos(push) * 5), vy: Math.sin(a) * sp - 1 + (fromX === undefined ? 0 : Math.sin(push) * 5),
                    a: rand(0, TAU), spin: rand(-0.25, 0.25), size: rand(8, 22), t: rand(45, 75) });
            }
            cracks = { x: b.x, y: b.y, r: R, t: 18 };
            popText('SHIELD SHATTERED', 'good');
            playBlip();
        }
        // lasers and Ultima punch straight through
        function breakShield(b, fromX, fromY) {
            if (b.shieldT > 0) {
                b.shieldT = 0;
                shatter(b, fromX, fromY);
            }
        }
        function drawGlass(dt) {
            if (cracks) {
                const c = cracks, k = c.t / 18;
                for (let i = 0; i < 11; i++) {
                    let a = i * TAU / 11 + 0.2, x = c.x, y = c.y;
                    entG.lineStyle(2.5, 0xffffff, k);
                    entG.moveTo(x, y);
                    for (let j = 1; j <= 4; j++) {
                        a += Math.sin(i * 7 + j * 3) * 0.35;
                        x += Math.cos(a) * c.r / 4;
                        y += Math.sin(a) * c.r / 4;
                        entG.lineTo(x, y);
                    }
                }
                entG.lineStyle(10 * k, 0xdff6ff, 0.8 * k);
                entG.drawCircle(c.x, c.y, c.r * (1 + (1 - k) * 0.5));
                c.t -= dt;
                if (c.t <= 0)
                    cracks = null;
            }
            for (const g of glass) {
                g.x += g.vx * dt;
                g.y += g.vy * dt;
                g.vy += 0.16 * dt;
                g.vx *= Math.pow(0.98, dt);
                g.a += g.spin * dt;
                g.t -= dt;
                const al = Math.min(1, g.t / 20), glint = Math.abs(Math.sin(g.a * 2));
                entG.lineStyle(1.5, 0xffffff, al);
                entG.beginFill(glint > 0.85 ? 0xffffff : 0x9be8ff, al * (0.3 + 0.5 * glint));
                entG.drawPolygon([g.x + Math.cos(g.a) * g.size, g.y + Math.sin(g.a) * g.size,
                    g.x + Math.cos(g.a + 2.3) * g.size * 0.5, g.y + Math.sin(g.a + 2.3) * g.size * 0.5,
                    g.x + Math.cos(g.a + 3.9) * g.size * 0.35, g.y + Math.sin(g.a + 3.9) * g.size * 0.35]);
                entG.endFill();
            }
            entG.lineStyle(0);
            glass = glass.filter(g => g.t > 0);
        }
        const DEATHS = {
            you: 'flip',
            crab: 'flip', turtle: 'flip', ghostship: 'sink', kraken: 'sink', leviathan: 'sink',
            eel: 'thrash', serpent: 'thrash', hydra: 'thrash', dragon: 'thrash', ray: 'thrash', shark: 'thrash',
            puffer: 'pop', jelly: 'pop', angler: 'pop', siren: 'pop', charybdis: 'pop'
        };
        let dying = null;
        const deathG = new PIXI.Graphics(), burstG = new PIXI.Graphics();
        dungeonC.addChild(deathG, burstG);
        function clearEffects() { mimic.reset(); jammed = 0; bossG.alpha = 1; dying = null; glass = []; cracks = null; deathG.clear(); burstG.clear(); }
        function stepDeath(dt, now) {
            deathG.clear();
            burstG.clear();
            if (!dying)
                return;
            const d = dying, b = d.b, before = d.t;
            d.t += dt;
            const k = Math.min(1, d.t / d.life), end = 0.72, p = Math.min(1, k / end);
            const col = b.pal ? b.pal[0] : M.d.accent;
            let x = b.x, y = b.y, rot = 0, sx = 1, sy = 1, al = 1;
            if (d.style === 'flip') {
                rot = Math.PI * p * p;
                y += -Math.sin(p * Math.PI) * 90 + p * p * 40;
            }
            else if (d.style === 'sink') {
                rot = 0.55 * p;
                y += p * p * 150;
                x += Math.sin(d.t * 0.5) * 6 * (1 - p);
                al = 1 - p * 0.5;
            }
            else if (d.style === 'thrash') {
                rot = Math.sin(d.t * 0.35) * 0.8 * (1 - p * 0.5);
                x += Math.sin(d.t * 0.27) * 40 * (1 - p);
                y += Math.cos(d.t * 0.33) * 30 * (1 - p);
                sx = 1 + Math.sin(d.t * 0.6) * 0.12;
            }
            else if (d.style === 'pop') {
                const swell = 1 + p * 0.55 + Math.sin(d.t * (0.3 + p)) * 0.07 * p;
                sx = sy = swell;
                x += Math.sin(d.t * 1.7) * 7 * p;
            }
            else {
                rot = p * p * 14;
                sx = sy = Math.max(0.02, 1 - p * p);
            }
            if (k < end) {
                const flash = Math.floor(d.t / (12 - 9 * p)) % 2 === 0 && p > 0.25;
                deathG.x = x;
                deathG.y = y;
                deathG.rotation = rot;
                deathG.scale.set(sx, sy);
                deathG.alpha = al;
                if (b.kind === 'shark' || b.kind === 'you')
                    deathG.rotation = b.ang + rot;
                if (b.kind === 'you')
                    drawFishShape(deathG, b.r * 0.9, flash ? { body: 0xffffff, fin: 0xffffff } : look().colors, d.t * 0.3, 1 - p, 0);
                else if (b.kind === 'shark')
                    drawFishShape(deathG, b.r * 0.9, flash ? { body: 0xffffff, fin: 0xffffff } : (b.cols || SHARK_COLORS), d.t * 0.3, 1 - p, 0);
                else
                    drawCreature(deathG, b.kind, 0, 0, b.ang, (BOSS_SCALE[b.kind] || 0.9) * b.r, now * 0.012, flash, b.pal);
                // little blasts breaking out all over it, faster and faster
                for (let i = 0; i < 9; i++) {
                    const born = i / 10 * d.life * end, age = (d.t - born) / 18;
                    if (age <= 0 || age >= 1)
                        continue;
                    const bx = x + Math.sin(i * 12.9) * b.r * 0.9, by = y + Math.cos(i * 7.3) * b.r * 0.7;
                    burstG.beginFill(0xffffff, 1 - age);
                    burstG.drawCircle(bx, by, 6 + age * 22);
                    burstG.endFill();
                    burstG.lineStyle(4 * (1 - age), col, 1 - age);
                    burstG.drawCircle(bx, by, 10 + age * 44);
                    burstG.lineStyle(0);
                    if (before < born + 1 && d.t >= born + 1)
                        burstBubbles(bx, by, 5);
                }
            }
            else {
                // the last bang: light, rings, rays and pieces in its own colours
                const q = (k - end) / (1 - end), fade = 1 - q, cy = d.style === 'sink' ? b.y + 150 : d.style === 'flip' ? b.y + 40 : b.y;
                if (before / d.life < end) {
                    burstBubbles(b.x, cy, 40);
                    playBlip();
                }
                burstG.beginFill(0xffffff, fade * fade);
                burstG.drawCircle(b.x, cy, b.r * (0.8 + q * 1.6));
                burstG.endFill();
                for (let i = 0; i < 3; i++) {
                    burstG.lineStyle(14 * fade + 1, i === 1 ? 0xffffff : col, fade);
                    burstG.drawCircle(b.x, cy, b.r + Math.max(0, q - i * 0.14) * (260 + b.r * 2));
                }
                burstG.lineStyle(7 * fade + 1, col, fade);
                for (let i = 0; i < 14; i++) {
                    const a = i * TAU / 14 + 0.3;
                    burstG.moveTo(b.x + Math.cos(a) * b.r * q, cy + Math.sin(a) * b.r * q);
                    burstG.lineTo(b.x + Math.cos(a) * (b.r + q * 320), cy + Math.sin(a) * (b.r + q * 320));
                }
                burstG.lineStyle(0);
                for (let i = 0; i < 34; i++) {
                    const a = i * 2.399, sp = 90 + (i % 5) * 70, px = b.x + Math.cos(a) * sp * q * 1.6, py = cy + Math.sin(a) * sp * q * 1.6 + q * q * 140, s = (7 + (i % 4) * 4) * fade + 2, t = a + q * 9;
                    burstG.beginFill(i % 3 === 0 ? 0xffffff : col, fade);
                    burstG.drawPolygon([px + Math.cos(t) * s, py + Math.sin(t) * s, px + Math.cos(t + 2.2) * s * 0.7, py + Math.sin(t + 2.2) * s * 0.7, px + Math.cos(t + 4) * s * 0.6, py + Math.sin(t + 4) * s * 0.6]);
                    burstG.endFill();
                }
            }
            if (k >= 1) {
                if (d.orb)
                    M.orbOn = true;
                dying = null;
            }
        }
        function damageBoss(n) {
            const b = M.boss;
            if (!b.active || b.dead)
                return;
            if (b.shieldT > 0)
                return;
            b.hp -= n * strMul() * (1 - (b.armor || 0)) * (b.shrunk && b.shrunk > 0 ? 2 : 1);
            b.hit = 6;
            if (b.hp <= 0)
                killBoss();
        }
        function hurtGuard(k, n) {
            const e = M.guards[k];
            e.hp -= n * strMul() * (e.shrunk && e.shrunk > 0 ? 2 : 1);
            if (e.hp > 0)
                return false;
            M.guards.splice(k, 1);
            burstBubbles(e.x, e.y, 8);
            ctx.died(e.x, e.y, e.r);
            gain((e.role === 'tank' ? 2 : 1) * (2 + M.d.id));
            if (e.role === 'bomber' && M.d.id >= 3 && !e.post && dif().shooter > 0)
                for (let i = 0; i < 6; i++)
                    shoot(e.x, e.y, i * Math.PI / 3, 2.4, { life: 75 });
            return true;
        }
        function openAhead(dist) {
            const a = player.displayAngle;
            for (let d = dist; d > 0; d -= 30) {
                const x = player.x + Math.cos(a) * d, y = player.y + Math.sin(a) * d;
                if (!isWall(Math.floor(x / T), Math.floor(y / T)))
                    return { x, y };
            }
            return { x: player.x, y: player.y };
        }
        const ringFx = (x, y, r1, col, life) => M.fx.push({ type: 'ring', x, y, r1, col, life: life || 30, max: life || 30 });
        function toy(kind, x, y, life, extra) {
            M.toys.push(Object.assign({ kind, x, y, vx: 0, vy: 0, t: 0, life, hits: [], back: false }, extra));
        }
        function targets() {
            const b = M.boss;
            return b.active && !b.dead ? [...M.guards, b] : [...M.guards];
        }
        const sizeOf = (t) => t.r;
        function nearest(range, from = player) {
            let best = null, bd = range;
            for (const t of targets()) {
                const d = Math.hypot(t.x - from.x, t.y - from.y) - sizeOf(t);
                if (d < bd) {
                    bd = d;
                    best = t;
                }
            }
            return best;
        }
        function strike(t, n) {
            if (t === M.boss) {
                damageBoss(n);
                return;
            }
            const k = M.guards.indexOf(t);
            if (k >= 0)
                hurtGuard(k, n);
        }
        const within = (p, range) => targets().filter(t => Math.hypot(t.x - p.x, t.y - p.y) < range + sizeOf(t));
        const BEAM_LEN = 640, BEAM_HALF = 0.34;
        let beamAngle = 0;
        function inCone(p, a, r) {
            const dx = p.x - player.x, dy = p.y - player.y, d = Math.hypot(dx, dy);
            if (d > BEAM_LEN + r)
                return false;
            const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a)));
            return off < BEAM_HALF + Math.atan2(r, d || 1);
        }
        function drawBeam(g, a, now) {
            const flick = 1 + Math.sin(now * 0.03) * 0.03;
            for (const [spread, len, col, al] of [[BEAM_HALF, 1, 0xffd36a, 0.16], [BEAM_HALF * 0.65, 0.92, 0xffe9a8, 0.2], [BEAM_HALF * 0.3, 0.84, 0xffffff, 0.28]]) {
                const pts = [player.x, player.y];
                for (let i = -6; i <= 6; i++)
                    pts.push(player.x + Math.cos(a + spread * i / 6) * BEAM_LEN * len * flick, player.y + Math.sin(a + spread * i / 6) * BEAM_LEN * len * flick);
                g.lineStyle(0);
                g.beginFill(col, al);
                g.drawPolygon(pts);
                g.endFill();
            }
            // motes drifting up the light
            for (let i = 0; i < 26; i++) {
                const t = (now * 0.0007 + i * 0.137) % 1, off = Math.sin(i * 12.9) * BEAM_HALF * 0.9;
                g.beginFill(0xfff6cf, 1 - t);
                g.drawCircle(player.x + Math.cos(a + off) * t * BEAM_LEN, player.y + Math.sin(a + off) * t * BEAM_LEN, 3 + 3 * (1 - t));
                g.endFill();
            }
            g.lineStyle(3, 0xffffff, 0.9);
            g.beginFill(0xffe9a8, 0.8);
            g.drawCircle(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, 9);
            g.endFill();
            g.lineStyle(0);
        }
        function steer(o, goal, speed, turn, dt) {
            const a = Math.atan2(goal.y - o.y, goal.x - o.x), k = 1 - Math.pow(1 - turn, dt);
            o.vx += (Math.cos(a) * speed - o.vx) * k;
            o.vy += (Math.sin(a) * speed - o.vy) * k;
            o.x += o.vx * dt;
            o.y += o.vy * dt;
        }
        // returns false once a toy is used up
        function stepToy(o, dt) {
            o.life -= dt;
            if (o.kind === 'decoy') {
                if (o.life > 0)
                    return true;
                ringFx(o.x, o.y, 160, 0xff9bd2, 22);
                for (const t of within(o, 150))
                    strike(t, 3);
                return false;
            }
            if (o.kind === 'mine') {
                o.t += dt;
                if (o.t > 30 && within(o, 70).length) {
                    ringFx(o.x, o.y, 180, 0xffa04d, 24);
                    for (const t of within(o, 170))
                        strike(t, 5);
                    return false;
                }
                return o.life > 0;
            }
            if (o.kind === 'star') {
                o.t += 0.07 * dt;
                o.x = player.x + Math.cos(o.t) * 85;
                o.y = player.y + Math.sin(o.t) * 85;
                // each starfish forgets who it hit every third of a second
                if (Math.floor(o.life / 20) !== Math.floor((o.life + dt) / 20))
                    o.hits.length = 0;
                for (const t of within(o, 14))
                    if (!o.hits.includes(t)) {
                        o.hits.push(t);
                        strike(t, 1);
                    }
                for (let i = M.shots.length - 1; i >= 0; i--)
                    if (Math.hypot(M.shots[i].x - o.x, M.shots[i].y - o.y) < 24)
                        M.shots.splice(i, 1);
                return o.life > 0;
            }
            if (o.kind === 'anchor') {
                if (o.life > 0)
                    return true;
                ringFx(o.x, o.y, 190, 0xcfd8e0, 24);
                for (const t of within(o, 160)) {
                    t.stun = 90;
                    strike(t, 6);
                }
                return false;
            }
            if (o.kind === 'boomerang') {
                o.t += dt;
                if (!o.back && (o.t > 34 || isWall(Math.floor((o.x + o.vx * dt) / T), Math.floor((o.y + o.vy * dt) / T)))) {
                    o.back = true;
                    o.hits.length = 0;
                }
                if (o.back)
                    steer(o, player, 14, 0.14, dt);
                else {
                    o.x += o.vx * dt;
                    o.y += o.vy * dt;
                }
                for (const t of within(o, 18))
                    if (!o.hits.includes(t)) {
                        o.hits.push(t);
                        t.stun = t === M.boss ? 120 : 180;
                        strike(t, 2);
                    }
                return o.life > 0 && !(o.back && Math.hypot(o.x - player.x, o.y - player.y) < 30);
            }
            if (o.kind === 'leech') {
                if (o.back) {
                    steer(o, player, 12, 0.18, dt);
                    if (Math.hypot(o.x - player.x, o.y - player.y) > 30)
                        return o.life > 0;
                    if (M.php < maxHp()) {
                        M.php++;
                        caveHud._key = null;
                        popText('+1 ♥', 'flip');
                    }
                    return false;
                }
                const t = nearest(700, o);
                if (!t)
                    return false;
                steer(o, t, 10, 0.18, dt);
                if (Math.hypot(t.x - o.x, t.y - o.y) < sizeOf(t) + 10) {
                    const e = t;
                    if (e.majic) {
                        save.majic = [...(save.majic || []), e.majic];
                        e.majic = undefined;
                        persist();
                        popText('Tide Majic stolen!', 'good');
                    }
                    strike(t, 3);
                    o.back = true;
                    o.life = 240;
                }
                return o.life > 0;
            }
            if (o.kind === 'seeker') {
                o.t += dt;
                const t = o.t > 12 ? nearest(600, o) : null;
                if (t)
                    steer(o, t, 9, 0.12, dt);
                else {
                    o.x += o.vx * dt;
                    o.y += o.vy * dt;
                }
                if (t && Math.hypot(t.x - o.x, t.y - o.y) < sizeOf(t) + 8) {
                    strike(t, 2);
                    return false;
                }
                return o.life > 0 && !isWall(Math.floor(o.x / T), Math.floor(o.y / T));
            }
            return false;
        }
        function updateToys(dt) {
            // walk backwards over a copy, since a toy can be removed while others act
            for (const o of [...M.toys].reverse())
                if (!stepToy(o, dt))
                    M.toys.splice(M.toys.indexOf(o), 1);
            for (const t of targets())
                if (t.shrunk && t.shrunk > 0)
                    t.shrunk -= dt;
            for (const t of targets()) {
                if (!t.burn || t.burn <= 0)
                    continue;
                const before = t.burn;
                t.burn -= dt;
                if (Math.floor(before / 20) !== Math.floor(t.burn / 20))
                    strike(t, 3);
            }
            if (TM.beam > 0) {
                const a = ctx.aim(player.displayAngle);
                beamAngle = a;
                M.shots = M.shots.filter(s => !inCone(s, a, 8));
                const burn = Math.floor(TM.beam / 10) !== Math.floor((TM.beam + dt) / 10);
                for (const t of targets()) {
                    if (!inCone(t, a, sizeOf(t)))
                        continue;
                    if (t !== M.boss)
                        t.stun = Math.max(t.stun || 0, 30);
                    if (burn)
                        strike(t, 3);
                }
            }
            if (shieldT > 0) {
                for (let i = M.shots.length - 1; i >= 0; i--) {
                    const sh = M.shots[i];
                    if (Math.hypot(sh.x - player.x, sh.y - player.y) > 80)
                        continue;
                    M.bubs.push({ x: sh.x, y: sh.y, vx: -sh.vx * 2.5, vy: -sh.vy * 2.5, life: 90, r: 10, dmg: 2, pierce: false, hits: [] });
                    M.shots.splice(i, 1);
                }
            }
        }
        function drawFlames(t, now) {
            for (let i = 0; i < 5; i++) {
                const a = i * 1.26 + now * 0.004, r = t.r * (0.55 + 0.2 * Math.sin(now * 0.02 + i));
                const x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r * 0.6, h = 11 + 6 * Math.sin(now * 0.03 + i * 2);
                entG.beginFill(0xff6a2a, 0.85);
                entG.drawPolygon([x - 6, y, x, y - h * 1.6, x + 6, y]);
                entG.endFill();
                entG.beginFill(0xffd36a, 0.95);
                entG.drawPolygon([x - 3, y, x, y - h * 0.8, x + 3, y]);
                entG.endFill();
            }
        }
        function drawToys(now) {
            for (const o of M.toys) {
                entG.lineStyle(0);
                if (o.kind === 'decoy') {
                    // a curled shrimp that wiggles, with sonar-like come-and-get-me rings
                    const w = Math.sin(now * 0.012) * 0.35;
                    entG.lineStyle(2, 0xff9bd2, 1 - (now * 0.001) % 1);
                    entG.drawCircle(o.x, o.y, 14 + ((now * 0.001) % 1) * 44);
                    for (let i = 0; i < 6; i++) {
                        const a = -0.4 + i * 0.62 + w * (i / 5);
                        entG.lineStyle(0);
                        entG.beginFill(i % 2 ? 0xffa98a : 0xff7a5a);
                        entG.drawCircle(o.x + Math.cos(a) * 14, o.y + Math.sin(a) * 14, 8 - i * 0.9);
                        entG.endFill();
                    }
                    entG.lineStyle(1.5, 0xffd0c0, 0.9);
                    for (const k of [-1, 1]) {
                        entG.moveTo(o.x + 14, o.y - 5);
                        entG.quadraticCurveTo(o.x + 30, o.y - 20 + k * 6, o.x + 26 + w * 14, o.y - 32 + k * 10);
                    }
                    entG.lineStyle(0);
                    entG.beginFill(0x14213a);
                    entG.drawCircle(o.x + 15, o.y - 6, 2);
                    entG.endFill();
                }
                else if (o.kind === 'mine') {
                    // bobs on its chain, horns turning, light blinking once armed
                    const y = o.y + Math.sin(now * 0.004 + o.x) * 4, armed = o.t > 30, on = armed && Math.sin(now * 0.012) > 0;
                    entG.lineStyle(2, 0x6a7686, 0.9);
                    for (let i = 0; i < 3; i++)
                        entG.drawCircle(o.x + Math.sin(now * 0.004 + i) * 2, y + 18 + i * 7, 3.5);
                    for (let i = 0; i < 8; i++) {
                        const a = i * Math.PI / 4 + now * 0.0012;
                        entG.lineStyle(4, 0x8b97a8, 1);
                        entG.moveTo(o.x, y);
                        entG.lineTo(o.x + Math.cos(a) * 19, y + Math.sin(a) * 19);
                        entG.lineStyle(0);
                        entG.beginFill(0xd5dde8);
                        entG.drawCircle(o.x + Math.cos(a) * 19, y + Math.sin(a) * 19, 3);
                        entG.endFill();
                    }
                    entG.lineStyle(2, 0x9aa8b8);
                    entG.beginFill(0x2b3440);
                    entG.drawCircle(o.x, y, 12);
                    entG.endFill();
                    entG.lineStyle(0);
                    if (on) {
                        entG.beginFill(0xff4a4a, 0.25);
                        entG.drawCircle(o.x, y, 30);
                        entG.endFill();
                    }
                    entG.beginFill(0xff4a4a, on ? 1 : 0.35);
                    entG.drawCircle(o.x, y, 4.5);
                    entG.endFill();
                }
                else if (o.kind === 'star') {
                    // plump starfish with a sparkling tail
                    for (let j = 3; j >= 0; j--) {
                        const back = o.t - j * 0.22, ox = o.x - (Math.cos(o.t) - Math.cos(back)) * 70, oy = o.y - (Math.sin(o.t) - Math.sin(back)) * 70;
                        const pts = [], big = j === 0 ? 1 : 0.6 - j * 0.1;
                        for (let i = 0; i < 10; i++) {
                            const a = i * Math.PI / 5 + o.t * 3, r = (i % 2 ? 8 : 18) * big;
                            pts.push(ox + Math.cos(a) * r, oy + Math.sin(a) * r);
                        }
                        entG.beginFill(j === 0 ? 0xff8a3a : 0xffd36a, j === 0 ? 1 : 0.5 - j * 0.1);
                        entG.drawPolygon(pts);
                        entG.endFill();
                    }
                    entG.beginFill(0xffe28a);
                    for (let i = 0; i < 5; i++) {
                        const a = i * Math.PI * 0.4 + o.t * 3;
                        entG.drawCircle(o.x + Math.cos(a) * 9, o.y + Math.sin(a) * 9, 2);
                    }
                    entG.drawCircle(o.x, o.y, 3);
                    entG.endFill();
                }
                else if (o.kind === 'boomerang') {
                    // a spinning scallop shell with two ghosts of itself
                    for (let j = 2; j >= 0; j--) {
                        const a = o.t * 0.55 - j * 0.8, al = 1 - j * 0.35, pts = [o.x, o.y];
                        for (let i = 0; i <= 10; i++) {
                            const t = a + i * 0.3 - 1.5, r = 20 + (i % 2) * 4;
                            pts.push(o.x + Math.cos(t) * r, o.y + Math.sin(t) * r);
                        }
                        entG.lineStyle(2, 0xfff0dc, al);
                        entG.beginFill(0xffb98a, al * 0.85);
                        entG.drawPolygon(pts);
                        entG.endFill();
                        if (!j)
                            for (let i = 1; i < 10; i += 2) {
                                const t = a + i * 0.3 - 1.5;
                                entG.moveTo(o.x, o.y);
                                entG.lineTo(o.x + Math.cos(t) * 19, o.y + Math.sin(t) * 19);
                            }
                    }
                }
                else if (o.kind === 'leech') {
                    // a long body that ripples behind a ring of teeth
                    const a = Math.atan2(o.vy, o.vx), c = Math.cos(a), sn = Math.sin(a);
                    for (let i = 9; i >= 0; i--) {
                        const wig = Math.sin(now * 0.02 - i * 0.8) * i * 1.3, px = o.x - c * i * 6 - sn * wig, py = o.y - sn * i * 6 + c * wig;
                        entG.lineStyle(0);
                        entG.beginFill(i % 2 ? 0x8a2f4a : 0xc0506a);
                        entG.drawCircle(px, py, 9 - i * 0.65);
                        entG.endFill();
                    }
                    entG.lineStyle(3, 0xffd0d8);
                    entG.beginFill(0x3a0a18);
                    entG.drawCircle(o.x + c * 5, o.y + sn * 5, 7);
                    entG.endFill();
                    entG.lineStyle(0);
                }
                else if (o.kind === 'seeker') {
                    // little fish, tails beating, leaving bubbles
                    const a = Math.atan2(o.vy, o.vx), c = Math.cos(a), sn = Math.sin(a), flap = Math.sin(now * 0.03 + o.x) * 5;
                    const pt = (f, side) => [o.x + c * f - sn * side, o.y + sn * f + c * side];
                    entG.beginFill(0x7fe8d4);
                    entG.drawPolygon([...pt(12, 0), ...pt(0, 6), ...pt(-8, 0), ...pt(0, -6)]);
                    entG.endFill();
                    entG.beginFill(0x4ac8b8);
                    entG.drawPolygon([...pt(-6, 0), ...pt(-17, 7 + flap), ...pt(-17, -7 + flap)]);
                    entG.endFill();
                    entG.beginFill(0x07151e);
                    entG.drawCircle(o.x + c * 6, o.y + sn * 6, 1.8);
                    entG.endFill();
                    entG.lineStyle(1.5, 0xdff6ff, 0.6);
                    for (let i = 1; i < 4; i++) {
                        const p = pt(-18 - i * 9, Math.sin(now * 0.02 + i) * 4);
                        entG.drawCircle(p[0], p[1], 3 - i * 0.6);
                    }
                    entG.lineStyle(0);
                }
                else if (o.kind === 'anchor') {
                    // drops on a chain, with a shadow that tightens under it
                    const y = o.y - Math.max(0, o.life) * 11, near = 1 - clamp(o.life / 34, 0, 1);
                    entG.lineStyle(0);
                    entG.beginFill(0x000000, 0.15 + 0.3 * near);
                    entG.drawEllipse(o.x, o.y + 12, 16 + 34 * near, 5 + 8 * near);
                    entG.endFill();
                    entG.lineStyle(3, 0x9aa8b8, 0.9);
                    for (let i = 1; i < 8; i++)
                        entG.drawEllipse(o.x + Math.sin(now * 0.01 + i) * 3, y - 58 - i * 13, 4, 8);
                    entG.lineStyle(9, 0x5a6678, 1);
                    entG.moveTo(o.x, y - 46);
                    entG.lineTo(o.x, y + 8);
                    entG.moveTo(o.x - 20, y - 30);
                    entG.lineTo(o.x + 20, y - 30);
                    entG.moveTo(o.x + 30, y - 8);
                    entG.quadraticCurveTo(o.x, y + 34, o.x - 30, y - 8);
                    entG.lineStyle(3, 0xe6eefa, 1);
                    entG.moveTo(o.x, y - 44);
                    entG.lineTo(o.x, y + 8);
                    entG.drawCircle(o.x, y - 54, 8);
                    entG.lineStyle(0);
                    entG.beginFill(0xcfd8e0);
                    for (const k of [-1, 1])
                        entG.drawPolygon([o.x + k * 38, y - 20, o.x + k * 22, y - 8, o.x + k * 36, y + 2]);
                    entG.endFill();
                }
            }
            for (const t of targets()) {
                if (t.burn && t.burn > 0)
                    drawFlames(t, now);
                if (t.stun && t.stun > 0) {
                    // caught in a lump of ice
                    const pts = [];
                    for (let i = 0; i < 9; i++) {
                        const a = i * Math.PI * 2 / 9, r = t.r + (i % 2 ? 7 : 19);
                        pts.push(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r);
                    }
                    entG.lineStyle(2.5, 0xeafaff, 0.95);
                    entG.beginFill(0x9be8ff, 0.3);
                    entG.drawPolygon(pts);
                    entG.endFill();
                    entG.lineStyle(3, 0xffffff, 0.8);
                    entG.moveTo(t.x - t.r * 0.5, t.y - t.r * 0.15);
                    entG.lineTo(t.x - t.r * 0.1, t.y - t.r * 0.6);
                    entG.lineStyle(0);
                }
            }
            entG.lineStyle(0);
            if (TM.beam > 0)
                drawBeam(entG, beamAngle, now);
            entG.lineStyle(0);
        }
        // hidden developer room: every ability, practice dummies, nothing saved
        let before = { form: 'fish', glow: false };
        function enterDevRoom() {
            if (active)
                exitDungeon();
            clearEffects();
            const returnPos = { x: player.x, y: player.y };
            const W = 20, H = 13;
            const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 1 : 0));
            const m = { W, H, g, open: [], dist: [], rooms: [], orbCell: [0, 0], door: { x: 0, y: 0 }, arena: { x0: 1, y0: 1, w: W - 2, h: H - 2 } };
            const d = Object.assign({}, DUNGEONS[0], { id: 0, name: 'Developer Room', wall: 0x3b2f5c, floor: 0x0c0a18, accent: 0xffd36a, returnPos });
            const start = { x: 4 * T, y: H / 2 * T };
            const spots = [[8, 3], [8, 6.5], [8, 10], [11, 4.5], [11, 8.5], [14, 6.5]];
            const guards = spots.map(([cx, cy], i) => ({
                kind: ['crab', 'puffer', 'urchin', 'jelly', 'eel', 'angler'][i], hp: 12, dir: 0, cx: 0, cy: 0, x: cx * T, y: cy * T, tx: cx * T, ty: cy * T,
                ncx: 0, ncy: 0, speed: 0, r: 22, ph: i, vx: 0, vy: 0, shooter: i === 4, cd: 100, post: { x: cx * T, y: cy * T }
            }));
            const boss = { kind: 'turtle', name: 'Practice Turtle', r: 70, legend: false, elite: false, hp: 500, max: 500, x: 17 * T, y: 6.5 * T,
                vx: 0, vy: 0, ang: Math.PI, state: 'idle', t: 0, hit: 0, active: true, dead: false, tier: 0, armor: 0, shieldT: 0 };
            before = { form: save.form, glow: save.glow };
            devRoom = true;
            buildMazeGraphics(d, m);
            M = { d, m, pearls: [], hearts: [], guards, hazards: [], treasure: null, start, mid: null, midDist: 0, checkpoint: null, orb: start, ac: start, orbOn: false,
                seen: Array.from({ length: H }, () => new Array(W).fill(true)), armed: false, done: false, frame: 0, boss, shots: [], bubs: [],
                php: maxHp(), fireCd: 0, sealed: false, fx: [], vortex: null, ink: null, sonarT: 0, toys: [], dev: true, cell: 8 };
            mapEl.width = W * 8;
            mapEl.height = H * 8;
            clearTimers();
            caveHud._key = null;
            active = true;
            player.flipping = false;
            player.inAir = false;
            player.x = start.x;
            player.y = start.y;
            player.vx = player.vy = 0;
            player.angle = player.displayAngle = 0;
            hideWhenInside(true);
            hideHoverLabel();
            waterBgEl.style.display = 'none';
            dungeonC.visible = true;
            darkS.visible = false;
            mapEl.style.display = 'block';
            showBanner('Developer Room', 'Every ability, no cooldowns');
        }
        function clearTimers() {
            TIMED.forEach(id => { TM[id] = 0; CD[id] = 0; });
            dashT = dashCd = shieldT = shieldCd = 0;
        }
        // dummies stay near their spot, drift toward a decoy, and come back when knocked out
        function stepDummy(e, dt, lure) {
            const goal = lure || { x: e.post.x, y: e.post.y + Math.sin(performance.now() * 0.001 + e.ph) * 40 };
            const k = 1 - Math.pow(0.97, dt);
            e.x += (goal.x - e.x) * k;
            e.y += (goal.y - e.y) * k;
        }
        let respawnT = 0, dummies = [];
        function tendDevRoom(dt) {
            if (!dummies.length || M.frame < 2)
                dummies = M.guards.map(e => Object.assign({}, e));
            if (M.boss.hp < 100)
                M.boss.hp = M.boss.max;
            if (M.php < 1)
                M.php = maxHp();
            if (M.guards.length >= dummies.length) {
                respawnT = 90;
                return;
            }
            respawnT -= dt;
            if (respawnT > 0)
                return;
            for (const d of dummies)
                if (!M.guards.some(e => e.ph === d.ph))
                    M.guards.push(Object.assign({}, d, { x: d.post.x, y: d.post.y }));
        }
        const EFFECTS = {
            rapid: () => true,
            triple: () => true,
            pierce: () => true,
            quad: () => true,
            octa: () => true,
            surge: () => {
                const a = player.displayAngle;
                player.vx += Math.cos(a) * 16;
                player.vy += Math.sin(a) * 16;
                return true;
            },
            nova: () => {
                for (let k = M.guards.length - 1; k >= 0; k--) {
                    if (Math.hypot(M.guards[k].x - player.x, M.guards[k].y - player.y) < 520)
                        hurtGuard(k, 5);
                }
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - player.x, b.y - player.y) < 520 + b.r)
                    damageBoss(5);
                for (let i = M.shots.length - 1; i >= 0; i--)
                    if (Math.hypot(M.shots[i].x - player.x, M.shots[i].y - player.y) < 520)
                        M.shots.splice(i, 1);
                return true;
            },
            camo: () => true,
            magnet: () => true,
            stars: () => { for (let i = 0; i < 4; i++)
                toy('star', player.x, player.y, 480, { t: i * Math.PI / 2 }); return true; },
            shrink: () => {
                for (const e of M.guards)
                    if (Math.hypot(e.x - player.x, e.y - player.y) < 420)
                        e.shrunk = 360;
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - player.x, b.y - player.y) < 420 + b.r)
                    b.shrunk = 240;
                return true;
            },
            beam: () => true,
            flame: () => {
                const a = player.displayAngle;
                M.bubs.push({ x: player.x + Math.cos(a) * 26, y: player.y + Math.sin(a) * 26, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10,
                    life: 110, r: 11, dmg: 4, pierce: false, hits: [], flame: true });
                return true;
            },
            decoy: () => { const p = openAhead(220); toy('decoy', p.x, p.y, 300); return true; },
            freeze: () => {
                for (const e of M.guards)
                    if (Math.hypot(e.x - player.x, e.y - player.y) < 380)
                        e.stun = 180;
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - player.x, b.y - player.y) < 380 + b.r)
                    b.stun = 120;
                return true;
            },
            boomerang: () => {
                const a = player.displayAngle;
                toy('boomerang', player.x, player.y, 240, { vx: Math.cos(a) * 12, vy: Math.sin(a) * 12 });
                return true;
            },
            leech: () => {
                if (!nearest(560)) {
                    popText('Nothing in range', 'warn');
                    return false;
                }
                toy('leech', player.x, player.y, 240);
                return true;
            },
            mine: () => {
                const mines = M.toys.filter(o => o.kind === 'mine');
                if (mines.length >= 4)
                    M.toys.splice(M.toys.indexOf(mines[0]), 1);
                toy('mine', player.x, player.y, 900);
                return true;
            },
            seekers: () => {
                for (let i = 0; i < 5; i++) {
                    const a = player.displayAngle + (i - 2) * 0.55;
                    toy('seeker', player.x, player.y, 200, { vx: Math.cos(a) * 7, vy: Math.sin(a) * 7 });
                }
                return true;
            },
            anchor: () => {
                const t = nearest(520), p = t || openAhead(220);
                toy('anchor', p.x, p.y, 34);
                return true;
            },
            ripple: () => true,
            heal: () => {
                if (M.php >= maxHp()) {
                    popText('Already at full health', 'warn');
                    return false;
                }
                const healAmount = 2 + Math.floor((save.up.hearts || 0) / 2);
                M.php = Math.min(maxHp(), M.php + healAmount);
                caveHud._key = null;
                return true;
            },
            ink: () => { M.ink = { x: player.x, y: player.y, r: 230, life: 360 }; return true; },
            whirl: () => { const p = openAhead(240); M.vortex = { x: p.x, y: p.y, life: 240, tick: 0 }; return true; },
            chain: () => {
                const near = M.guards.map(e => ({ e, d: Math.hypot(e.x - player.x, e.y - player.y) }))
                    .filter(o => o.d < 560).sort((a, b) => a.d - b.d).slice(0, 4);
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - player.x, b.y - player.y) < 720)
                    near.push({ boss: true, e: b });
                if (!near.length) {
                    popText('Nothing in range', 'warn');
                    return false;
                }
                let px = player.x, py = player.y;
                for (const o of near) {
                    M.fx.push({ type: 'bolt', x0: px, y0: py, x1: o.e.x, y1: o.e.y, life: 16, max: 16 });
                    px = o.e.x;
                    py = o.e.y;
                }
                for (const o of near) {
                    if (o.boss)
                        damageBoss(2);
                    else {
                        const k = M.guards.indexOf(o.e);
                        if (k >= 0)
                            hurtGuard(k, 2);
                    }
                }
                return true;
            },
            sonar: () => {
                if (active && M) {
                    for (const row of M.seen)
                        row.fill(true);
                    M.sonarT = 420;
                }
                else {
                    const n = nextCave();
                    if (!n)
                        popText('Sonar: every cave is cleared!', 'flip');
                    else {
                        const dx = n.x - player.x;
                        popText(`Sonar: ${n.name} is ${Math.round(Math.abs(dx) / 8)} m ${dx > 0 ? 'east' : 'west'}`, 'flip');
                    }
                }
                return true;
            },
            riptide: () => {
                for (let k = M.guards.length - 1; k >= 0; k--) {
                    const e = M.guards[k];
                    if (Math.hypot(e.x - player.x, e.y - player.y) > 360)
                        continue;
                    const a = Math.atan2(e.y - player.y, e.x - player.x);
                    if (!hurtGuard(k, 2)) {
                        e.vx += Math.cos(a) * 7;
                        e.vy += Math.sin(a) * 7;
                    }
                }
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - player.x, b.y - player.y) < 360 + b.r)
                    damageBoss(2);
                for (let i = M.shots.length - 1; i >= 0; i--)
                    if (Math.hypot(M.shots[i].x - player.x, M.shots[i].y - player.y) < 360)
                        M.shots.splice(i, 1);
                return true;
            },
            ghost: () => {
                if (M.sealed) {
                    popText('The boss has sealed the walls', 'warn');
                    return false;
                }
                return true;
            },
            cannon: () => {
                const a = player.displayAngle;
                M.bubs.push({ x: player.x + Math.cos(a) * 26, y: player.y + Math.sin(a) * 26, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11,
                    life: 100, r: 24, dmg: 6, pierce: true, hits: [], big: true });
                return true;
            },
            tsunami: () => {
                M.shots.length = 0;
                for (let k = M.guards.length - 1; k >= 0; k--)
                    hurtGuard(k, 4);
                damageBoss(Math.max(4, Math.ceil(M.boss.max * 0.1)));
                return true;
            }
        };
        function handleKey(e) {
            if (!isStarted())
                return false;
            if (menuOpen) {
                const i = ['1', '2', '3'].indexOf(e.key);
                if (i >= 0)
                    chooseUpgrade(UP_KEYS[i]);
                return true;
            }
            if (e.key === 'Escape' && active) {
                exitDungeon(false);
                return true;
            }
            if ((e.repeat && e.key !== '1') || e.ctrlKey || e.metaKey || e.altKey)
                return false;
            const id = KEYMAP[e.key.length === 1 ? e.key.toUpperCase() : e.key];
            if (!id || id === 'wings' || !has(id))
                return false;
            activate(id);
            return true;
        }
        const look = () => FORMS[save.form] || FORMS.fish;
        const cdOf = (id) => id === 'dash' ? [dashCd, 110] : id === 'shield' ? [shieldCd, 720] : TIMED.includes(id) ? [CD[id], ABILITIES[id].cd] : [0, 1];
        const onOf = (id) => id === 'glow' ? save.glow : id === 'shield' ? shieldT > 0 : id === 'dash' ? dashT > 0 : TIMED.includes(id) ? TM[id] > 0 : false;
        function refreshBar() {
            const list = unlockedList();
            const touch = isTouch.matches, have = isStarted() && (!touch || list.length > 0);
            abBtn.style.display = (touch && have) ? 'block' : 'none';
            document.body.classList.toggle('abilities-open', abOpen && have);
            bar.classList.toggle('menu', touch);
            if (!touch)
                abOpen = false;
            bar.style.display = have && (!touch || abOpen) ? 'flex' : 'none';
            abBtn.classList.toggle('open', abOpen);
            allBtn.style.display = touch ? 'none' : '';
            const allText = showAll ? 'Hide locked' : 'All abilities';
            if (allBtn.textContent !== allText)
                allBtn.textContent = allText;
            let anyOn = false;
            for (const id of Object.keys(ABILITIES)) {
                const el = chips[id], ab = ABILITIES[id];
                const owned = has(id);
                if (!owned && (touch || !showAll)) {
                    el.style.display = 'none';
                    continue;
                }
                el.style.display = '';
                if (id === 'ultima')
                    ab.name = ['Ultima', 'Ultima', 'Ultira', 'Ultiga'][devRoom ? 3 : ctx.ultimaTier()];
                const tip = tooltip(id);
                if (el.title !== tip)
                    el.title = tip;
                const [left, full] = cdOf(id);
                const waiting = left > 0 && !(id === 'shield' && shieldT > 0);
                let cls = 'ability-chip' + (ab.majic ? ' majic' : '');
                if (!owned)
                    cls += ' locked';
                else if (onOf(id)) {
                    cls += ' on';
                    anyOn = true;
                }
                else if (waiting)
                    cls += ' cd';
                if (el.className !== cls)
                    el.className = cls;
                const pct = waiting ? Math.round(100 * (1 - left / full)) : 100;
                if (el._pct !== pct) {
                    el._pct = pct;
                    el.style.setProperty('--cd', pct + '%');
                }
                let txt = isTouch.matches ? ab.name : `[${ab.key}] ${ab.name}`;
                if (id === 'shapeshift')
                    txt += ' · ' + look().name;
                if (waiting && full > 60)
                    txt += ' · ' + Math.ceil(left / 60) + 's';
                if (el.textContent !== txt) {
                    el.textContent = txt;
                }
            }
            abBtn.classList.toggle('active', anyOn);
        }
        function drawAura(now) {
            auraG.clear();
            auraG.x = app.screen.width / 2 + view.ox;
            auraG.y = app.screen.height / 2 + player.bob + view.oy;
            const s = player.size * look().size;
            const fade = (TM.camo > 0 || TM.ghost > 0) ? 0.4 : 1;
            if (ctx.playerG.alpha !== fade)
                ctx.playerG.alpha = fade;
            if (save.glow && has('glow')) {
                const p = 0.5 + 0.5 * Math.sin(now * 0.004);
                for (let i = 4; i >= 1; i--) {
                    auraG.beginFill(0x9be8ff, 0.05 + 0.02 * p);
                    auraG.drawCircle(0, 0, s * (1.2 + i * 0.9 + p * 0.25));
                    auraG.endFill();
                }
            }
            const spin = now * 0.003;
            if (shieldT > 0) {
                // a bubble with plates of light sliding round it
                const flick = shieldT < 70 && Math.floor(shieldT / 5) % 2 === 0 ? 0.4 : 1, R = s * 2.3;
                auraG.lineStyle(2.5, 0xcff6ff, 0.85 * flick);
                auraG.beginFill(0x9be8ff, 0.1 * flick);
                auraG.drawCircle(0, 0, R);
                auraG.endFill();
                for (let i = 0; i < 6; i++) {
                    const a = spin + i * Math.PI / 3, pts = [];
                    for (let j = 0; j < 6; j++)
                        pts.push(Math.cos(a) * R + Math.cos(j * Math.PI / 3 + a) * s * 0.45, Math.sin(a) * R + Math.sin(j * Math.PI / 3 + a) * s * 0.45);
                    auraG.lineStyle(1.5, 0xffffff, 0.8 * flick);
                    auraG.beginFill(0x9be8ff, 0.22 * flick);
                    auraG.drawPolygon(pts);
                    auraG.endFill();
                }
                auraG.lineStyle(3, 0xffffff, 0.7 * flick);
                auraG.arc(0, 0, R * 0.72, -2.6, -1.7);
            }
            auraG.lineStyle(0);
            const dots = (n, col, size, al, pos) => {
                for (let i = 0; i < n; i++) {
                    const [x, y] = pos(i);
                    auraG.beginFill(col, al);
                    auraG.drawCircle(x, y, size);
                    auraG.endFill();
                }
            };
            if (TM.ripple > 0) {
                auraG.lineStyle(2, 0x9be8ff, 0.5);
                auraG.drawCircle(0, 0, s * 3);
                for (let i = 0; i < 12; i++) {
                    const a = i * Math.PI / 6;
                    auraG.moveTo(Math.cos(a) * s * 2.7, Math.sin(a) * s * 2.7);
                    auraG.lineTo(Math.cos(a) * s * 3, Math.sin(a) * s * 3);
                }
                auraG.lineStyle(3, 0xdff6ff, 0.6);
                auraG.moveTo(0, 0);
                auraG.lineTo(Math.cos(-spin * 0.4) * s * 2.6, Math.sin(-spin * 0.4) * s * 2.6);
                auraG.lineStyle(0);
            }
            if (TM.magnet > 0)
                for (let i = 0; i < 8; i++) {
                    const t = (now * 0.0012 + i / 8) % 1, a = i * 2.4;
                    dots(1, 0xffe28a, 4 * t + 1, t, () => [Math.cos(a) * s * 4.5 * (1 - t), Math.sin(a) * s * 4.5 * (1 - t)]);
                }
            // the shooting upgrades: pearls orbiting, one per barrel
            const barrels = TM.octa > 0 ? 8 : TM.quad > 0 ? 4 : TM.triple > 0 ? 3 : TM.rapid > 0 || TM.pierce > 0 ? 2 : 0;
            if (barrels) {
                const col = TM.pierce > 0 ? 0xffd36a : TM.octa > 0 ? 0xffc9f0 : TM.quad > 0 ? 0xb6ff9b : 0xcff6ff, fast = TM.rapid > 0 ? 3 : 1;
                dots(barrels, col, s * 0.28, 0.95, i => [Math.cos(spin * fast + i * Math.PI * 2 / barrels) * s * 2.7, Math.sin(spin * fast + i * Math.PI * 2 / barrels) * s * 2.7]);
                if (TM.pierce > 0) {
                    const a = player.displayAngle, c = Math.cos(a), n = Math.sin(a);
                    auraG.beginFill(0xffd36a, 0.8);
                    auraG.drawPolygon([c * s * 3.2, n * s * 3.2, c * s * 1.6 - n * s * 0.8, n * s * 1.6 + c * s * 0.8, c * s * 2.1, n * s * 2.1, c * s * 1.6 + n * s * 0.8, n * s * 1.6 - c * s * 0.8]);
                    auraG.endFill();
                }
            }
            if (TM.surge > 0) {
                // licks of fire streaming off behind
                const ca = Math.cos(player.displayAngle), sa = Math.sin(player.displayAngle);
                for (let i = 0; i < 14; i++) {
                    const t = (now * 0.004 + i * 0.071) % 1, side = Math.sin(i * 12.9) * s * 1.1 * (1 - t * 0.5);
                    dots(1, t < 0.35 ? 0xfff06a : t < 0.7 ? 0xffb03a : 0xff5a2a, s * 0.55 * (1 - t) + 1, 0.85 * (1 - t), () => [-ca * s * (0.8 + t * 4.5) - sa * side, -sa * s * (0.8 + t * 4.5) + ca * side]);
                }
            }
            if (dashT > 0) {
                const ca = Math.cos(player.displayAngle), sa = Math.sin(player.displayAngle);
                for (let i = -2; i <= 2; i++) {
                    auraG.lineStyle(3, 0xffffff, 0.7 - Math.abs(i) * 0.15);
                    auraG.moveTo(-sa * i * s * 0.5 - ca * s, ca * i * s * 0.5 - sa * s);
                    auraG.lineTo(-sa * i * s * 0.5 - ca * s * (3.6 - Math.abs(i) * 0.6), ca * i * s * 0.5 - sa * s * (3.6 - Math.abs(i) * 0.6));
                }
                auraG.lineStyle(0);
            }
        }
        const baseY = (d) => floorY(d.x);
        const mouthY = (d) => d.floatY ? d.floatY : baseY(d) - 50;
        const exitPos = (d, dx) => ({ x: d.x + dx, y: d.floatY ? d.floatY : baseY(d) - 70 });
        // a rise in the seabed, made of the same sand and strata as the floor around it
        function drawMound(d) {
            const R = 330, N = 44, H = 215;
            const rise = (i) => {
                const u = i / N * 2 - 1, bell = Math.pow((Math.cos(u * Math.PI) + 1) / 2, 0.6);
                return { x: d.x + u * R, h: bell * (1 + Math.sin(i * 1.9 + d.id) * 0.05 + Math.sin(i * 0.7 + d.id * 3) * 0.06) };
            };
            caveG.lineStyle(0);
            // each layer of sand lifts over the cave; at the ends they meet the seabed's own layers exactly
            const OFF = [0, 34, 96, 210], LIFT = [1, 0.7, 0.4, 0];
            const edge = (p, j) => floorY(p.x) + OFF[j] + Math.sin(p.x * 0.013 + OFF[j]) * OFF[j] * 0.06 - p.h * H * LIFT[j];
            for (let band = 0; band < 3; band++) {
                for (let i = 0; i < N; i++) {
                    const p = rise(i), q = rise(i + 1), x2 = q.x + 1;
                    caveG.beginFill(BIO.bandColor((p.x + q.x) / 2, band));
                    caveG.drawPolygon([p.x, edge(p, band), x2, edge(q, band), x2, edge(q, band + 1) + 2, p.x, edge(p, band + 1) + 2]);
                    caveG.endFill();
                }
            }
            const spark = BIO.sparkleAt(d.x);
            caveG.lineStyle(1.5, spark, 0.4);
            for (let i = 0; i <= N; i++) {
                const p = rise(i), y = floorY(p.x) - p.h * H;
                i ? caveG.lineTo(p.x, y) : caveG.moveTo(p.x, y);
            }
            caveG.lineStyle(0);
            for (let k = 0; k < 70; k++) {
                const u = Math.sin(k * 91.7 + d.id * 13.1), v = Math.abs(Math.sin(k * 47.3 + d.id * 7.9));
                const x = d.x + u * R * 0.85, top = rise((u * 0.85 + 1) / 2 * N).h * H;
                caveG.beginFill(spark, 0.14);
                caveG.drawCircle(x, floorY(x) - v * top * 0.9, 1 + (k % 3) * 0.8);
                caveG.endFill();
            }
        }
        function drawEntrances(now) {
            caveG.clear();
            DUNGEONS.forEach((d, i) => {
                const lab = labels[i], fl = !!d.floatY, my = mouthY(d);
                if (Math.abs(player.x - d.x) > 2400 || Math.abs(player.y - my) > 2400) {
                    lab.visible = false;
                    return;
                }
                lab.visible = true;
                const done = save.cleared.includes(d.id);
                if (d.id > SEA_CAVES) {
                    drawMirrorSky(d, my, now);
                    // gold ring once cleared
                    caveG.lineStyle(3, done ? 0xffe28a : 0xffffff, 0.55 + 0.3 * Math.sin(now * 0.003 + d.id));
                    caveG.drawEllipse(d.x, my, 62, 58);
                    lab.text = (done ? '★ ' : '') + (d.legend ? '✦ ' : '') + d.id + '. ' + d.name;
                    lab.style.fill = d.legend ? 0xffd36a : 0xffffff;
                    lab.x = d.x;
                    lab.y = my - 195;
                    return;
                }
                if (!fl)
                    drawMound(d);
                else {
                    caveG.lineStyle(2, 0x1c1c22, 0.7);
                    caveG.beginFill(d.rock);
                    const N = 20;
                    for (let k = 0; k < N; k++) {
                        const a = (k / N) * Math.PI * 2, sn = Math.sin(a), bump = 1 + Math.sin(k * 2.3 + d.id) * 0.08;
                        const ry = sn > 0 ? (k % 2 ? 150 : 100) : 105;
                        const px = d.x + Math.cos(a) * 175 * bump, py = my + sn * ry * bump;
                        k ? caveG.lineTo(px, py) : caveG.moveTo(px, py);
                    }
                    caveG.closePath();
                    caveG.endFill();
                    caveG.lineStyle(0);
                    for (let k = 0; k < 4; k++) {
                        const a = now * 0.0008 * (k % 2 ? 1 : -1) + k * 1.6;
                        caveG.beginFill(0x4a4458, 0.9);
                        caveG.drawCircle(d.x + Math.cos(a) * (235 + k * 14), my + Math.sin(a) * (130 + k * 8), 6 + k * 2);
                        caveG.endFill();
                    }
                }
                caveG.lineStyle(0);
                caveG.beginFill(0x010609);
                caveG.drawEllipse(d.x, my, 62, 56);
                caveG.endFill();
                const pulse = 0.55 + 0.35 * Math.sin(now * 0.003 + d.id);
                caveG.lineStyle(4, done ? 0xffe28a : d.accent, pulse);
                caveG.drawEllipse(d.x, my, 66, 60);
                if (d.legend) {
                    caveG.lineStyle(2, 0xffd36a, 0.35 + 0.3 * Math.sin(now * 0.004 + d.id));
                    caveG.drawEllipse(d.x, my, 78, 72);
                }
                lab.text = (done ? '★ ' : '') + (d.legend ? '✦ ' : '') + d.id + '. ' + d.name;
                lab.style.fill = d.legend ? 0xffd36a : 0xdff6ff;
                lab.x = d.x;
                lab.y = my - (fl ? 138 : 175);
            });
        }
        // the swim into a cave: you spiral down the mouth, the dark closes in, then opens on the maze
        const DIVE_IN = 55, DIVE_OUT = 35;
        let diving = null;
        const iris = document.createElement('div');
        iris.id = 'cave-iris';
        document.body.appendChild(iris);
        function stopDive() { diving = null; iris.style.display = 'none'; ctx.playerG.scale.set(1); }
        function stepDive(dt) {
            const v = diving;
            v.t += dt;
            const far = Math.hypot(app.screen.width, app.screen.height) / 2;
            let hole;
            if (!v.done) {
                const k = Math.min(1, v.t / DIVE_IN), pull = (1 - k) * (1 - k), turn = k * k * 14;
                const dx = v.x - v.d.x, dy = v.y - mouthY(v.d), r = Math.hypot(dx, dy) * pull + 46 * Math.sin(k * Math.PI);
                const a = Math.atan2(dy, dx) + turn;
                player.x = v.d.x + Math.cos(a) * r;
                player.y = mouthY(v.d) + Math.sin(a) * r;
                player.angle = player.displayAngle = a + Math.PI / 2;
                player.vx = player.vy = 0;
                ctx.playerG.scale.set(1 - 0.75 * k * k);
                if (Math.random() < 0.25 * dt)
                    burstBubbles(player.x, player.y, 2);
                hole = far * (1 - k * k);
                if (k >= 1) {
                    v.done = true;
                    v.t = 0;
                    ctx.playerG.scale.set(1);
                    enterDungeon(v.d);
                }
            }
            else {
                const k = Math.min(1, v.t / DIVE_OUT);
                hole = far * k * k;
                if (k >= 1) {
                    stopDive();
                    return;
                }
            }
            iris.style.display = 'block';
            iris.style.background = `radial-gradient(circle at 50% 50%, transparent ${hole}px, rgba(1,6,10,1) ${hole + 60}px)`;
        }
        const seaCleared = () => save.cleared.filter(n => n <= SEA_CAVES).length;
        // the sky caves open one after another, and only once the whole sea is beaten
        const locked = (d) => d.id > SEA_CAVES && !save.cleared.includes(d.id) && (seaCleared() < SEA_CAVES || (d.id > SEA_CAVES + 1 && !save.cleared.includes(d.id - 1)));
        let lockNag = 0;
        function checkEnter() {
            if (enterCd > 0 || !isStarted())
                return; // sky caves are far above y=0 and still need to be enterable
            for (const d of DUNGEONS) {
                const dx = player.x - d.x, dy = player.y - mouthY(d);
                if (dx * dx + dy * dy < 55 * 55 && locked(d)) {
                    if (performance.now() > lockNag) {
                        lockNag = performance.now() + 3000;
                        popText(`Locked: clear cave ${d.id - 1} first`, 'warn');
                    }
                    return;
                }
                if (dx * dx + dy * dy < 55 * 55) {
                    diving = { d, t: 0, x: player.x, y: player.y, done: false };
                    playBlip();
                    return;
                }
            }
        }
        let active = false;
        let M = null; // only read while inside a cave
        const ROLES = {
            eel: 'dasher', shark: 'dasher', serpent: 'dasher', dragon: 'dasher', leviathan: 'dasher', ray: 'dasher',
            crab: 'tank', turtle: 'tank', kraken: 'tank', ghostship: 'tank', charybdis: 'tank',
            puffer: 'bomber', urchin: 'bomber'
        };
        function sees(a, b) {
            const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 25);
            for (let i = 1; i < n; i++)
                if (isWall(Math.floor((a.x + (b.x - a.x) * i / n) / T), Math.floor((a.y + (b.y - a.y) * i / n) / T)))
                    return false;
            return true;
        }
        // after a lunge, head back to the middle of the nearest cell and carry on patrolling
        function anchor(e) {
            const cx = clamp(Math.round((e.x / T - 1.5) / 2), 0, M.d.mw - 1), cy = clamp(Math.round((e.y / T - 1.5) / 2), 0, M.d.mh - 1);
            const p = cellPos(cx, cy);
            e.cx = e.ncx = cx;
            e.cy = e.ncy = cy;
            e.tx = p.x;
            e.ty = p.y;
            e.vx = e.vy = 0;
        }
        // true while the guard is busy winding up or lunging
        function lunge(e, dt, blind) {
            if (e.lunge && e.lunge > 0) {
                e.lunge -= dt;
                const nx = e.x + e.lx * dt, ny = e.y + e.ly * dt;
                if (isWall(Math.floor(nx / T), Math.floor(ny / T)))
                    e.lunge = 0;
                else {
                    e.x = nx;
                    e.y = ny;
                    e.vx = e.lx;
                    e.vy = e.ly;
                }
                if (e.lunge <= 0) {
                    e.rest = rand(130, 220) * dif().rest;
                    anchor(e);
                }
                return true;
            }
            if (e.wind && e.wind > 0) {
                e.wind -= dt;
                if (e.wind <= 0)
                    e.lunge = 24;
                return true;
            }
            e.rest = (e.rest || 0) - dt;
            if (e.rest > 0 || blind || Math.hypot(player.x - e.x, player.y - e.y) > 300 || !sees(e, player))
                return false;
            // the aim is fixed here, so moving out of the way works
            const a = Math.atan2(player.y - e.y, player.x - e.x), sp = 10 * dif().speed;
            e.lx = Math.cos(a) * sp;
            e.ly = Math.sin(a) * sp;
            e.wind = 38;
            return true;
        }
        function genMaze(mw, mh, big, id) {
            const W0 = mw * 2 + 1, H0 = mh * 2 + 1;
            const g0 = Array.from({ length: H0 }, () => new Array(W0).fill(1));
            const open = Array.from({ length: mh }, () => Array.from({ length: mw }, () => []));
            const vis = Array.from({ length: mh }, () => new Array(mw).fill(false));
            const st = [[0, 0]];
            vis[0][0] = true;
            g0[1][1] = 0;
            while (st.length) {
                const [cx, cy] = st[st.length - 1];
                const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => [cx + d[0], cy + d[1]])
                    .filter(([x, y]) => x >= 0 && y >= 0 && x < mw && y < mh && !vis[y][x]);
                if (!nb.length) {
                    st.pop();
                    continue;
                }
                const [nx, ny] = nb[randi(0, nb.length - 1)];
                vis[ny][nx] = true;
                g0[ny * 2 + 1][nx * 2 + 1] = 0;
                g0[cy + ny + 1][cx + nx + 1] = 0;
                open[cy][cx].push([nx, ny]);
                open[ny][nx].push([cx, cy]);
                st.push([nx, ny]);
            }
            const link = (ax, ay, bx, by) => {
                if (open[ay][ax].some(([x, y]) => x === bx && y === by))
                    return;
                g0[ay + by + 1][ax + bx + 1] = 0;
                open[ay][ax].push([bx, by]);
                open[by][bx].push([ax, ay]);
            };
            // loop some dead ends back round so there is less retracing your steps
            for (let y = 0; y < mh; y++)
                for (let x = 0; x < mw; x++) {
                    if (open[y][x].length !== 1 || (x === 0 && y === 0) || Math.random() > 0.4)
                        continue;
                    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => [x + d[0], y + d[1]])
                        .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < mw && ny < mh && !open[y][x].some(([ox, oy]) => ox === nx && oy === ny));
                    if (nb.length) {
                        const [nx, ny] = nb[randi(0, nb.length - 1)];
                        link(x, y, nx, ny);
                    }
                }
            // a few open chambers with room to fight
            const rooms = [];
            const wanted = Math.min(4, 1 + Math.floor(mw * mh / 40));
            for (let tries = 0; tries < 60 && rooms.length < wanted; tries++) {
                const x = randi(0, mw - 2), y = randi(0, mh - 2);
                const at = { x: (x * 2 + 2.5) * T, y: (y * 2 + 2.5) * T };
                if ((x < 2 && y < 2) || rooms.some(r => Math.hypot(r.x - at.x, r.y - at.y) < T * 5))
                    continue;
                link(x, y, x + 1, y);
                link(x, y + 1, x + 1, y + 1);
                link(x, y, x, y + 1);
                link(x + 1, y, x + 1, y + 1);
                g0[y * 2 + 2][x * 2 + 2] = 0;
                rooms.push(at);
            }
            const dist = Array.from({ length: mh }, () => new Array(mw).fill(-1));
            const q = [[0, 0]];
            dist[0][0] = 0;
            for (let i = 0; i < q.length; i++) {
                const [x, y] = q[i];
                for (const [nx, ny] of open[y][x])
                    if (dist[ny][nx] < 0) {
                        dist[ny][nx] = dist[y][x] + 1;
                        q.push([nx, ny]);
                    }
            }
            let best = [mw - 1, 0];
            for (let y = 0; y < mh; y++)
                if (dist[y][mw - 1] > dist[best[1]][best[0]])
                    best = [mw - 1, y];
            const AW = (big ? 12 : 9) + Math.floor(id / 5), AH = (big ? 9 : 7) + Math.floor(id / 8), W = W0 + AW + 1, H = Math.max(H0, AH + 2);
            const g = Array.from({ length: H }, () => new Array(W).fill(1));
            for (let y = 0; y < H0; y++)
                for (let x = 0; x < W0; x++)
                    g[y][x] = g0[y][x];
            const doorY = best[1] * 2 + 1, top = clamp(doorY - (AH >> 1), 1, H - AH - 1);
            for (let y = top; y < top + AH; y++)
                for (let x = W0; x < W0 + AW; x++)
                    g[y][x] = 0;
            g[doorY][W0 - 1] = 0;
            return { W, H, g, open, dist, rooms, orbCell: best, door: { x: W0 - 1, y: doorY }, arena: { x0: W0, y0: top, w: AW, h: AH } };
        }
        const cellPos = (cx, cy) => ({ x: (cx * 2 + 1.5) * T, y: (cy * 2 + 1.5) * T });
        /* caves 36-40: an endless sky lying on still water, everything doubled in the mirror */
        const hash = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
        // a soft cloud; up = -1 draws its reflection
        function cumulus(g, x, y, s, al, up = 1) {
            g.lineStyle(0);
            g.beginFill(0xffffff, al);
            for (const [u, v, r] of [[-62, 12, 22], [-32, 26, 34], [6, 40, 44], [44, 24, 32], [70, 10, 20]])
                g.drawCircle(x + u * s, y - v * s * up, r * s);
            g.drawEllipse(x, y - 8 * s * up, 104 * s, 12 * s);
            g.endFill();
        }
        // a small soft light, drifting
        function mote(g, x, y, r, al) {
            g.lineStyle(0);
            for (const [k, a] of [[4, 0.1], [2.2, 0.22], [1, 1]]) {
                g.beginFill(0xffffff, a * al);
                g.drawCircle(x, y, r * k);
                g.endFill();
            }
        }
        function drawMirrorSky(d, my, now) {
            const g = caveG, x = d.x, line = my + 66;
            g.lineStyle(0);
            for (let k = 6; k > 0; k--) {
                g.beginFill(0xeaf6ff, 0.09);
                g.drawEllipse(x, line, 90 + k * 55, 40 + k * 30);
                g.endFill();
            }
            // the still water
            g.beginFill(0x9cc6ec, 0.55);
            g.drawEllipse(x, line + 62, 330, 62);
            g.endFill();
            for (const [u, h, s] of [[-190, 30, 1.1], [185, 55, 0.85], [60, 110, 0.55]]) {
                const cx = x + u + Math.sin(now * 0.00015 + u) * 25;
                cumulus(g, cx, line - h, s, 0.85);
                cumulus(g, cx, line + h * 0.55, s, 0.28, -1);
            }
            // the way in: a round window of deeper sky, and its reflection
            for (let k = 0; k < 6; k++) {
                g.lineStyle(0);
                g.beginFill(BIO.mixHex(0xd9efff, 0x3566ad, k / 5));
                g.drawCircle(x, my, 60 - k * 8);
                g.endFill();
            }
            g.beginFill(0x5f8fcb, 0.35);
            g.drawEllipse(x, line + 48, 56, 30);
            g.endFill();
            g.lineStyle(3, 0xffffff, 0.95);
            g.moveTo(x - 330, line);
            g.lineTo(x + 330, line);
            for (let k = 0; k < 3; k++) {
                const q = (now * 0.00022 + k / 3) % 1;
                g.lineStyle(2, 0xffffff, (1 - q) * 0.7);
                g.drawEllipse(x, line + 30, 20 + q * 190, 4 + q * 30);
            }
            // slivers of glass hanging in the air, each with its twin below
            for (let i = 0; i < 5; i++) {
                const u = x + (i - 2) * 95 + (i === 2 ? 130 : 0), h = 95 + hash(i, d.id) * 80 + Math.sin(now * 0.001 + i) * 7, r = 9 + hash(d.id, i) * 9;
                for (const [up, al] of [[1, 0.7], [-0.5, 0.25]]) {
                    const y = line - h * up;
                    g.lineStyle(1.5, 0xffffff, al);
                    g.beginFill(0xbfe2ff, al * 0.6);
                    g.drawPolygon([u, y - r * 2, u + r * 0.7, y, u, y + r * 2, u - r * 0.7, y]);
                    g.endFill();
                }
            }
            for (let i = 0; i < 14; i++) {
                const q = (now * 0.00006 + hash(i, d.id)) % 1;
                mote(g, x + (hash(d.id, i) - 0.5) * 560 + Math.sin(q * 8 + i) * 16, line - q * 230, 2 + hash(i, 7) * 2, Math.sin(q * Math.PI));
            }
        }
        function buildSkyMaze(d, m) {
            const g = mazeG;
            const wall = (x, y) => y < 0 || x < 0 || y >= m.H || x >= m.W || m.g[y][x] === 1;
            g.lineStyle(0);
            for (let y = 0; y < m.H; y++) {
                g.beginFill(BIO.mixHex(0x7fb2e6, 0xd5ecfb, 1 - Math.abs(y / (m.H - 1) - 0.5) * 2));
                g.drawRect(0, y * T, m.W * T, T + 1);
                g.endFill();
            }
            for (let y = 1; y < m.H; y++)
                for (let x = 1; x < m.W; x++) {
                    if (wall(x, y))
                        continue;
                    const h = hash(x + d.id, y), px = (x + 0.5) * T, py = (y + 0.5) * T;
                    if (h < 0.07) {
                        const s = 0.35 + hash(y, x) * 0.3;
                        cumulus(g, px, py, s, 0.55);
                        cumulus(g, px, py + 6, s, 0.2, -1);
                    }
                    else if (h > 0.95)
                        mote(g, px, py, 2.5, 0.9);
                    else if (h > 0.9) {
                        g.lineStyle(1.5, 0xffffff, 0.45);
                        g.drawEllipse(px, py, 22, 5);
                        g.drawEllipse(px, py, 36, 9);
                        g.lineStyle(0);
                    }
                }
            for (let y = 0; y < m.H; y++)
                for (let x = 0; x < m.W; x++) {
                    if (!wall(x, y))
                        continue;
                    g.lineStyle(0);
                    g.beginFill(0x3d639e);
                    g.drawRect(x * T, y * T, T, T);
                    g.endFill();
                    if (hash(x, y) < 0.18) {
                        g.beginFill(0x5b86c2, 0.6);
                        g.drawEllipse((x + 0.5) * T, (y + 0.5) * T, T * 0.45, T * 0.08);
                        g.endFill();
                    }
                }
            for (let y = 0; y < m.H; y++)
                for (let x = 0; x < m.W; x++) {
                    if (!wall(x, y))
                        continue;
                    const L = x * T, U = y * T;
                    // a bright waterline wherever rock meets sky, with a fading reflection inside it
                    for (const [ox, oy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                        if (wall(x + ox, y + oy))
                            continue;
                        for (const [inset, w, al] of [[0, 3, 1], [7, 2, 0.45], [14, 1.5, 0.2]]) {
                            g.lineStyle(w, 0xffffff, al);
                            if (oy) {
                                const py = U + (oy > 0 ? T - inset : inset);
                                g.moveTo(L, py);
                                g.lineTo(L + T, py);
                            }
                            else {
                                const px = L + (ox > 0 ? T - inset : inset);
                                g.moveTo(px, U);
                                g.lineTo(px, U + T);
                            }
                        }
                    }
                }
            if (m.vaultRoom) {
                const r = m.vaultRoom;
                g.lineStyle(4, 0xffffff, 0.8);
                g.drawRect(r.left * T + 5, r.top * T + 5, (r.right - r.left + 1) * T - 10, (r.bottom - r.top + 1) * T - 10);
            }
            g.lineStyle(0);
        }
        function buildMazeGraphics(d, m) {
            mazeG.clear();
            if (d.id > SEA_CAVES) {
                buildSkyMaze(d, m);
                return;
            }
            mazeG.beginFill(d.floor);
            mazeG.drawRect(0, 0, m.W * T, m.H * T);
            mazeG.endFill();
            const wall = (x, y) => y < 0 || x < 0 || y >= m.H || x >= m.W || m.g[y][x] === 1;
            for (let y = 0; y < m.H; y++)
                for (let x = 0; x < m.W; x++) {
                    if (m.g[y][x] === 1) {
                        mazeG.beginFill(d.wall);
                        mazeG.drawRect(x * T, y * T, T, T);
                        mazeG.endFill();
                    }
                    else if ((x + y) % 2 === 0) {
                        mazeG.beginFill(0xffffff, 0.03);
                        mazeG.drawRect(x * T, y * T, T, T);
                        mazeG.endFill();
                    }
                }
            if (d.skyTheme) {
                for (let y = 1; y < m.H - 1; y++)
                    for (let x = 1; x < m.W - 1; x++) {
                        if (m.g[y][x] !== 0)
                            continue;
                        const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + d.id * 37.719));
                        const px = (x + 0.5) * T, py = (y + 0.5) * T;
                        if ((x * 3 + y * 5 + d.id) % 11 === 0) {
                            mazeG.lineStyle(2, d.skyTheme.hazardColor, 0.14 + 0.08 * Math.sin(x + y));
                            if (d.id % 4 === 1) {
                                mazeG.drawCircle(px, py, 12 + h * 9);
                                mazeG.drawCircle(px, py, 22 + h * 10);
                            }
                            else if (d.id % 4 === 2) {
                                mazeG.moveTo(px - 15, py + 10);
                                mazeG.lineTo(px, py - 15);
                                mazeG.lineTo(px + 15, py + 10);
                            }
                            else if (d.id % 4 === 3) {
                                mazeG.moveTo(px - 17, py);
                                mazeG.lineTo(px + 17, py);
                                mazeG.moveTo(px, py - 17);
                                mazeG.lineTo(px, py + 17);
                            }
                            else {
                                mazeG.moveTo(px - 15, py - 10);
                                mazeG.lineTo(px + 15, py + 10);
                                mazeG.moveTo(px + 15, py - 10);
                                mazeG.lineTo(px - 15, py + 10);
                            }
                        }
                        if ((x * 7 + y * 2 + d.id) % 17 === 0) {
                            mazeG.lineStyle(0);
                            mazeG.beginFill(d.skyTheme.hazardColor, 0.13);
                            mazeG.drawCircle(px, py, 4 + h * 4);
                            mazeG.endFill();
                        }
                    }
            }
            mazeG.lineStyle(3, d.accent, 0.4);
            for (let y = 0; y < m.H; y++)
                for (let x = 0; x < m.W; x++) {
                    if (m.g[y][x] !== 1)
                        continue;
                    if (!wall(x, y - 1)) {
                        mazeG.moveTo(x * T, y * T);
                        mazeG.lineTo((x + 1) * T, y * T);
                    }
                    if (!wall(x, y + 1)) {
                        mazeG.moveTo(x * T, (y + 1) * T);
                        mazeG.lineTo((x + 1) * T, (y + 1) * T);
                    }
                    if (!wall(x - 1, y)) {
                        mazeG.moveTo(x * T, y * T);
                        mazeG.lineTo(x * T, (y + 1) * T);
                    }
                    if (!wall(x + 1, y)) {
                        mazeG.moveTo((x + 1) * T, y * T);
                        mazeG.lineTo((x + 1) * T, (y + 1) * T);
                    }
                }
            if (d.skyTheme && m.vaultRoom) {
                const r = m.vaultRoom;
                mazeG.lineStyle(3, d.skyTheme.hazardColor, 0.75);
                mazeG.drawRect(r.left * T + 5, r.top * T + 5, (r.right - r.left + 1) * T - 10, (r.bottom - r.top + 1) * T - 10);
                mazeG.lineStyle(0);
                mazeG.beginFill(d.skyTheme.hazardColor, 0.08);
                mazeG.drawRect((r.left + 1) * T, (r.top + 1) * T, (r.right - r.left - 1) * T, (r.bottom - r.top - 1) * T);
                mazeG.endFill();
                mazeG.lineStyle(4, d.skyTheme.hazardColor, 0.65);
                mazeG.moveTo((r.left + 1) * T, r.bottom * T);
                mazeG.lineTo((r.left + 2) * T, r.bottom * T);
                mazeG.lineTo((r.left + 3) * T, r.bottom * T);
            }
        }
        function setDoor(closed) { M.m.g[M.m.door.y][M.m.door.x] = closed ? 1 : 0; buildMazeGraphics(M.d, M.m); }
        // party members build the same maze from the same seed
        function enterDungeon(d) {
            const random = Math.random;
            if (partySeed) {
                let n = partySeed * 41 + d.id;
                Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
            }
            try {
                buildRun(d);
            }
            finally {
                Math.random = random;
            }
            let uid = 0;
            for (const e of M.guards)
                e.uid = uid++;
            // some runs come with a twist; a party rolls the same one
            const seeded = partySeed ? ((partySeed * 7919 + d.id * 104729) % 1000) / 1000 : -1;
            const roll = seeded >= 0 ? seeded : Math.random();
            const twist = d.id >= 3 && !d.finalBoss && roll < 0.45 ? GIMMICKS[Math.floor(roll / 0.45 * GIMMICKS.length)] : null;
            M.twist = twist?.id;
            M.twistAlive = new Set(M.guards);
            gimmickTag.textContent = twist ? twist.text : '';
            if (twist?.id === 'armor')
                for (const e of M.guards)
                    e.hp *= 2.5;
            // now and then a strong enemy is carrying a piece of Tide Majic you lack
            const missing = majicIds().filter(id => !save.majic?.includes(id));
            if (missing.length && M.guards.length && d.id >= 5 && Math.random() < 0.45) {
                const e = M.guards[Math.floor(Math.random() * M.guards.length)];
                e.majic = missing[Math.floor(Math.random() * missing.length)];
                e.hp *= 8;
                popText('A Tide Majic user lurks here \u2014 bite it with your lamprey', 'warn');
            }
            M.uids = uid;
        }
        function coState() {
            if (!active || !inParty || !M || M.dev)
                return null;
            const alive = M.guards.filter(e => e.uid !== undefined), ids = alive.map(e => e.uid);
            return { c: M.d.id, b: M.boss.dead ? 0 : Math.round(M.boss.hp / M.boss.max * 1000) / 1000,
                d: Array.from({ length: M.uids }, (_, i) => i).filter(i => !ids.includes(i)),
                g: alive.map(e => [e.uid, Math.round(e.hp * 10) / 10]) };
        }
        // take whatever damage a teammate has done that we haven't
        function coApply(s) {
            if (!active || !inParty || !M || s.c !== M.d.id)
                return;
            for (let k = M.guards.length - 1; k >= 0; k--) {
                const e = M.guards[k];
                if (e.uid === undefined)
                    continue;
                if (s.d.includes(e.uid)) {
                    M.guards.splice(k, 1);
                    burstBubbles(e.x, e.y, 8);
                    continue;
                }
                const row = s.g.find(r => r[0] === e.uid);
                if (row && row[1] < e.hp)
                    e.hp = row[1];
            }
            const b = M.boss, hp = s.b * b.max;
            if (!b.dead && hp < b.hp - b.max * 0.002) {
                b.hp = hp;
                b.hit = 6;
                if (hp <= 0)
                    killBoss();
            }
        }
        const coId = () => active && M ? M.d.id : 0;
        function buildRun(d) {
            clearEffects();
            const m = genMaze(d.mw, d.mh, d.legend, d.id);
            buildMazeGraphics(d, m);
            let treasure = null;
            if (d.skyTheme) {
                const A = m.arena, left = A.x0 + A.w - 6, right = A.x0 + A.w - 1, top = A.y0 + 1, bottom = A.y0 + 5;
                for (let x = left; x <= right; x++) {
                    m.g[top][x] = 1;
                    m.g[bottom][x] = 1;
                }
                for (let y = top; y <= bottom; y++) {
                    m.g[y][left] = 1;
                    m.g[y][right] = 1;
                }
                m.g[bottom][left + 2] = 0;
                for (let y = top + 1; y < bottom; y++)
                    for (let x = left + 1; x < right; x++)
                        m.g[y][x] = 0;
                m.vaultRoom = { left, top, right, bottom };
                treasure = { x: (left + 2.5) * T, y: (top + 2.5) * T, got: false, active: false, room: m.vaultRoom };
                buildMazeGraphics(d, m);
            }
            const pearls = [], cells = [];
            for (let cy = 0; cy < d.mh; cy++)
                for (let cx = 0; cx < d.mw; cx++) {
                    cells.push([cx, cy]);
                    const isStart = cx === 0 && cy === 0, isEnd = cx === m.orbCell[0] && cy === m.orbCell[1];
                    if (m.open[cy][cx].length === 1 && !isStart && !isEnd) {
                        const p = cellPos(cx, cy);
                        pearls.push({ x: p.x, y: p.y, got: false });
                    }
                }
            const minDist = Math.min(6, Math.floor(m.dist[m.orbCell[1]][m.orbCell[0]] * 0.6));
            let far = cells.filter(([x, y]) => m.dist[y][x] >= minDist);
            if (!far.length)
                far = cells;
            const guards = [], df = dif();
            const guardCount = Math.max(2, Math.round(d.guards * df.guards));
            for (let i = 0; i < guardCount; i++) {
                const [cx, cy] = far[randi(0, far.length - 1)];
                const p = cellPos(cx, cy);
                const kind = d.enemies[randi(0, d.enemies.length - 1)];
                const role = ROLES[kind], tank = role === 'tank';
                guards.push({ kind, role, rest: rand(60, 200), hp: (2 + Math.floor(d.id / 4)) * (tank ? 2 : 1), dir: 0,
                    cx, cy, x: p.x, y: p.y, tx: p.x, ty: p.y, ncx: cx, ncy: cy,
                    speed: (0.85 + d.id * 0.075 + rand(0, 0.25)) * df.speed * (tank ? 0.75 : 1), r: tank ? 30 : 22, ph: rand(0, 6), vx: 0, vy: 0,
                    shooter: d.id >= 5 && Math.random() < Math.min(0.75, 0.06 * (d.id - 3)) * df.shooter,
                    cd: rand(60, 160) });
            }
            const A = m.arena, ac = { x: (A.x0 + A.w / 2) * T, y: (A.y0 + A.h / 2) * T };
            const startPos = cellPos(0, 0);
            const hazards = [];
            if (d.skyTheme) {
                const candidates = [];
                for (let cy = 1; cy < d.mh; cy++)
                    for (let cx = 1; cx < d.mw; cx++) {
                        const cell = cellPos(cx, cy);
                        if (Math.hypot(cell.x - startPos.x, cell.y - startPos.y) < T * 3)
                            continue;
                        if (m.open[cy][cx].length > 0 && !(cx === m.orbCell[0] && cy === m.orbCell[1]))
                            candidates.push(cell);
                    }
                const count = Math.min(5 + Math.floor(d.id / 4), candidates.length);
                for (let i = 0; i < count; i++) {
                    const j = randi(0, candidates.length - 1), pos = candidates.splice(j, 1)[0];
                    hazards.push({ x: pos.x, y: pos.y, r: 26 + (d.id % 3) * 3, phase: (i * 83 + d.id * 29) % 240, tick: (i * 83 + d.id * 29) % 240, hitCd: 0, kind: d.id % 5 });
                }
            }
            const hp = Math.max(5, Math.round(d.bossHp * df.bossHp)), elite = d.id >= 10, tier = Math.max(0, d.id - 9);
            const boss = Object.assign({ hp, max: hp, x: ac.x + 200, y: ac.y, vx: 0, vy: 0, ang: Math.PI, state: 'idle',
                t: 0, hit: 0, active: false, dead: false, atk: 'charge', tx: ac.x, ty: ac.y,
                elite, tier, armor: elite ? Math.min(0.25, 0.025 * tier) : 0,
                phase: 1, shieldT: 0, lastAtk: '', orb: rand(0, 6.28), orbDir: Math.random() < 0.5 ? 1 : -1,
                lkx: player.x, lky: player.y }, d.boss);
            const start = startPos;
            const seen = Array.from({ length: m.H }, () => new Array(m.W).fill(false));
            // one heart waits in each chamber
            const hearts = m.rooms.map(r => ({ x: r.x, y: r.y, got: false }));
            // long mazes get a checkpoint half way along the shortest route to the boss
            let mid = null;
            const steps = m.dist[m.orbCell[1]][m.orbCell[0]], midDist = Math.floor(steps / 2);
            if (steps >= 10) {
                let [x, y] = m.orbCell;
                while (m.dist[y][x] > midDist)
                    [x, y] = m.open[y][x].find(([nx, ny]) => m.dist[ny][nx] === m.dist[y][x] - 1);
                mid = cellPos(x, y);
            }
            M = { d, m, pearls, hearts, guards, hazards, treasure, start, mid, midDist, checkpoint: null, orb: ac, ac, orbOn: false, seen, armed: false, done: false, frame: 0,
                boss, shots: [], bubs: [], php: maxHp(), fireCd: 0, sealed: false, fx: [], vortex: null, ink: null, sonarT: 0, toys: [] };
            const cell = Math.max(4, Math.floor(Math.min(230 / m.W, 170 / m.H)));
            mapEl.width = m.W * cell;
            mapEl.height = m.H * cell;
            M.cell = cell;
            caveHud._key = null;
            active = true;
            player.flipping = false;
            player.inAir = false;
            player.x = start.x;
            player.y = start.y;
            player.vx = player.vy = 0;
            invuln = 60;
            hideWhenInside(true);
            hideHoverLabel();
            waterBgEl.style.display = 'none';
            dungeonC.visible = true;
            darkS.visible = true;
            mapEl.style.display = 'block';
            showBanner('Entering', d.name);
            playBlip();
        }
        function exitDungeon() {
            if (!active)
                return;
            const d = M.d;
            cutCard.hidden = true;
            document.body.classList.remove('cutting');
            active = false;
            if (window.MoceanFinalMusicStop)
                window.MoceanFinalMusicStop();
            dungeonC.visible = false;
            darkS.visible = false;
            mapEl.style.display = 'none';
            caveHud.style.display = 'none';
            if (caveHover) {
                hideHoverLabel(caveHover);
                caveHover = null;
            }
            hideWhenInside(false);
            waterBgEl.style.display = '';
            const p = d.returnPos || exitPos(d, 230);
            player.x = p.x;
            player.y = p.y;
            player.vx = player.vy = 0;
            enterCd = 180;
            if (devRoom) {
                devRoom = false;
                dummies = [];
                save.form = before.form;
                save.glow = before.glow;
                persist();
                clearTimers();
            }
            M = null;
        }
        const isWall = (tx, ty) => !M || ty < 0 || tx < 0 || ty >= M.m.H || tx >= M.m.W || M.m.g[ty][tx] === 1;
        function collide(r) {
            const tx0 = Math.floor((player.x - r) / T), tx1 = Math.floor((player.x + r) / T);
            const ty0 = Math.floor((player.y - r) / T), ty1 = Math.floor((player.y + r) / T);
            for (let ty = ty0; ty <= ty1; ty++)
                for (let tx = tx0; tx <= tx1; tx++) {
                    if (!isWall(tx, ty))
                        continue;
                    const nx = clamp(player.x, tx * T, tx * T + T), ny = clamp(player.y, ty * T, ty * T + T);
                    const dx = player.x - nx, dy = player.y - ny, d2 = dx * dx + dy * dy;
                    if (d2 >= r * r || d2 < 1e-6)
                        continue;
                    const d = Math.sqrt(d2), push = (r - d) / d;
                    player.x += dx * push;
                    player.y += dy * push;
                    const ux = dx / d, uy = dy / d, vn = player.vx * ux + player.vy * uy;
                    if (vn < 0) {
                        player.vx -= vn * ux * 1.2;
                        player.vy -= vn * uy * 1.2;
                    }
                }
        }
        function updatePlayer(dt) {
            if (cutNow() || (scene && scene.id !== 'dash')) {
                player.vx = player.vy = 0;
                return 0;
            }
            if (player.jumpCd > 0)
                player.jumpCd -= dt;
            player.chomp *= Math.pow(0.85, dt);
            const sm = speedMul(), acc = player.accel * sm;
            let ax = 0, ay = 0;
            if (keys.left)
                ax -= acc;
            if (keys.right)
                ax += acc;
            if (keys.up)
                ay -= acc;
            if (keys.down)
                ay += acc;
            if (ax !== 0 && ay !== 0) {
                ax *= 0.78;
                ay *= 0.78;
            }
            player.vx += ax * dt;
            player.vy += ay * dt;
            const dr = Math.pow(player.drag, dt);
            player.vx *= dr;
            player.vy *= dr;
            const maxS = player.maxSpeed * sm, raw = Math.hypot(player.vx, player.vy);
            if (raw > maxS) {
                const k = maxS / raw;
                player.vx *= k;
                player.vy *= k;
            }
            const r = player.size * look().size * 0.75;
            const steps = Math.max(1, Math.ceil(raw * dt / 18));
            for (let i = 0; i < steps; i++) {
                player.x += player.vx * dt / steps;
                player.y += player.vy * dt / steps;
                if (TM.ghost <= 0 && !player.noclip)
                    collide(r);
                else {
                    player.x = clamp(player.x, r, M.m.W * T - r);
                    player.y = clamp(player.y, r, M.m.H * T - r);
                }
            }
            const speed = Math.hypot(player.vx, player.vy);
            if (speed > 0.08)
                player.angle = Math.atan2(player.vy, player.vx);
            player.displayAngle = lerpAngle(player.displayAngle, player.angle, 0.12 * dt);
            const diff = ((player.angle - player.displayAngle + Math.PI) % (Math.PI * 2)) - Math.PI;
            player.bank = clamp(diff * 1.8, -1, 1);
            player.tailPhase += 0.155 * dt * (0.5 + Math.min(speed / player.maxSpeed, 1) * 1.85) * 2.2;
            player.bob = Math.sin(performance.now() * 0.0025) * 1.6;
            player.inAir = false;
            return speed;
        }
        // don't leave the player stuck in rock when Ghost Current ends
        function unstick() {
            if (!M || player.noclip)
                return;
            if (!isWall(Math.floor(player.x / T), Math.floor(player.y / T)))
                return;
            const tx = Math.floor(player.x / T), ty = Math.floor(player.y / T);
            let best = null, bd = Infinity;
            for (let dy = -8; dy <= 8; dy++)
                for (let dx = -8; dx <= 8; dx++) {
                    if (isWall(tx + dx, ty + dy))
                        continue;
                    const d = dx * dx + dy * dy;
                    if (d < bd) {
                        bd = d;
                        best = [tx + dx, ty + dy];
                    }
                }
            if (best) {
                player.x = (best[0] + 0.5) * T;
                player.y = (best[1] + 0.5) * T;
                player.vx = player.vy = 0;
                burstBubbles(player.x, player.y, 10);
            }
        }
        function defeat() {
            M.fx.length = 0;
            M.vortex = null;
            M.ink = null;
            TM.ghost = 0;
            M.php = maxHp();
            M.shots.length = 0;
            M.bubs.length = 0;
            M.armed = false;
            const cp = M.checkpoint || M.start;
            player.x = cp.x;
            player.y = cp.y;
            player.vx = player.vy = 0;
            invuln = 120;
            const b = M.boss;
            mimic.reset();
            jammed = 0;
            bossG.alpha = 1;
            if (!b.dead) {
                b.hp = b.max;
                b.active = false;
                b.state = 'idle';
                b.x = M.ac.x + 200;
                b.y = M.ac.y;
                b.phase = 1;
                b.shieldT = 0;
                b.lastAtk = '';
                if (M.sealed) {
                    M.sealed = false;
                    setDoor(false);
                }
            }
            popText(M.checkpoint ? 'Checkpoint restored!' : 'Swept back to the start!', 'warn');
        }
        function damagePlayer(fx, fy, n) {
            n = n || 1;
            M.php = devRoom ? Math.max(1, M.php - n) : M.php - n;
            invuln = dif().inv;
            const a = Math.atan2(player.y - fy, player.x - fx);
            player.vx += Math.cos(a) * 9;
            player.vy += Math.sin(a) * 9;
            burstBubbles(player.x, player.y, 10);
            playBlip();
            if (M.php <= 0)
                defeat();
            else
                popText(`-${n} ♥`, 'warn');
        }
        function fire() {
            if (!active || !M || cutNow() || M.fireCd > 0 || ctx.armed())
                return;
            M.fireCd = 11 / (TM.rapid > 0 ? 2.6 : 1) / rateMul();
            ctx.attack(TM.octa > 0 ? 'octa' : TM.quad > 0 ? 'quad' : TM.triple > 0 ? 'triple' : 'shoot');
            const a = player.displayAngle, pierce = TM.pierce > 0;
            const spread = TM.octa > 0 ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Math.PI / 4)
                : TM.quad > 0 ? [-0.36, -0.12, 0.12, 0.36]
                    : TM.triple > 0 ? [-0.3, 0, 0.3] : [0];
            const shark = save.form === 'shark';
            for (const o of spread) {
                const aa = a + o, reach = shark ? 30 : 20;
                const b = { x: player.x + Math.cos(aa) * reach, y: player.y + Math.sin(aa) * reach,
                    vx: Math.cos(aa) * (shark ? 14 : 13) + player.vx * 0.3, vy: Math.sin(aa) * (shark ? 14 : 13) + player.vy * 0.3, life: shark ? 90 : 80,
                    dmg: (pierce ? 2 : 1) * (shark ? 2 : 1), pierce, hits: [] };
                if (shark) {
                    b.r = 13;
                    b.big = true;
                }
                M.bubs.push(b);
            }
        }
        function stepGuard(e, dt, blind, lure) {
            const aim = lure || player;
            const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
            if (d >= 16) {
                const ease = 1 - Math.pow(0.9, dt);
                e.vx += (dx / d * e.speed - e.vx) * ease;
                e.vy += (dy / d * e.speed - e.vy) * ease;
                e.x += e.vx * dt;
                e.y += e.vy * dt;
                return;
            }
            const from = [e.cx, e.cy];
            e.cx = e.ncx;
            e.cy = e.ncy;
            let opts = M.m.open[e.cy][e.cx];
            const fwd = opts.filter(([x, y]) => !(x === from[0] && y === from[1]));
            if (fwd.length)
                opts = fwd;
            let pick;
            if (!blind && Math.hypot(aim.x - e.x, aim.y - e.y) < (lure ? 600 : 330) && Math.random() < (lure ? 1 : 0.8)) {
                pick = opts.reduce((best, c) => {
                    const p = cellPos(c[0], c[1]);
                    const dd = Math.hypot(p.x - aim.x, p.y - aim.y);
                    return (!best || dd < best.dd) ? { c, dd } : best;
                }, null).c;
            }
            else
                pick = opts[randi(0, opts.length - 1)];
            const p = cellPos(pick[0], pick[1]);
            e.ncx = pick[0];
            e.ncy = pick[1];
            e.tx = p.x;
            e.ty = p.y;
        }
        function completeDungeon() {
            if (M.done)
                return;
            M.done = true;
            const d = M.d, first = !save.cleared.includes(d.id);
            burstBubbles(player.x, player.y, 24);
            playBlip();
            if (inParty && (first || save.temp.includes(d.id))) {
                if (!save.temp.includes(d.id))
                    save.temp.push(d.id);
                if (!save.won.includes(d.id))
                    save.won.push(d.id);
            }
            if (first) {
                save.cleared.push(d.id);
                persist();
                ctx.onClear();
                const ab = ABILITIES[d.ability];
                if (ab)
                    showBanner('Ability unlocked', ab.name, isTouch.matches ? '' : 'press ' + ab.key);
                else
                    showBanner(d.id === 40 ? 'You beat You' : 'Sky cave cleared', d.name);
                gain(120 * d.id, 'Cave cleared!');
            }
            else {
                showBanner('Cave cleared', d.name);
                gain(25 * d.id, 'Relic');
            }
            setTimeout(() => { if (active && M && M.d === d)
                exitDungeon(); }, 3200);
        }
        const BOSS_ATK = {
            crab: ['charge', 'ring'], eel: ['charge', 'fan'], angler: ['fan', 'charge'], shark: ['charge', 'fan', 'fan', 'ring'],
            puffer: ['ring', 'charge', 'ring'], jelly: ['ring', 'fan', 'spiral'], ray: ['charge', 'fan', 'charge'],
            kraken: ['fan', 'ring', 'spiral'],
            siren: ['spiral', 'fan', 'ring'], ghostship: ['charge', 'fan', 'spiral', 'ring'], dragon: ['fan', 'charge', 'spiral', 'ring'],
            turtle: ['ring', 'charge', 'spiral'], serpent: ['charge', 'fan', 'spiral', 'charge'],
            hydra: ['fan', 'fan', 'spiral', 'ring'], charybdis: ['spiral', 'ring', 'spiral', 'fan'],
            leviathan: ['charge', 'spiral', 'fan', 'ring', 'spiral', 'sweep', 'barrage', 'homing'],
            sky_crown: ['ring', 'blink', 'homing', 'spiral', 'barrage'], sky_archivist: ['aimed', 'spiral', 'homing', 'ring'],
            sky_seraph: ['fan', 'sweep', 'ring', 'blink'], sky_solar: ['charge', 'barrage', 'ring', 'sweep'],
            sky_frost: ['ring', 'aimed', 'sweep', 'homing'], sky_wraith: ['blink', 'spiral', 'homing', 'fan'],
            sky_titan: ['charge', 'sweep', 'barrage', 'ring'], sky_moon: ['ring', 'blink', 'aimed', 'spiral'],
            sky_reaper: ['homing', 'barrage', 'blink', 'ring'], sky_maelstrom: ['spiral', 'sweep', 'ring', 'homing'],
            sky_tempest: ['barrage', 'charge', 'sweep', 'aimed'], sky_prism: ['ring', 'fan', 'blink', 'homing'],
            sky_null: ['homing', 'spiral', 'barrage', 'blink'], sky_horizon: ['sweep', 'charge', 'ring', 'homing'],
            sky_lotan: ['charge', 'spiral', 'fan', 'ring', 'sweep', 'barrage', 'homing', 'blink']
        };
        const ELITE_EXTRA = [['aimed', 1], ['homing', 2], ['sweep', 4], ['blink', 6], ['barrage', 8]];
        function atkList(b) {
            const base = BOSS_ATK[b.kind];
            if (!b.elite)
                return base;
            const extra = ELITE_EXTRA.filter(([, t]) => b.tier >= t).map(([a]) => a);
            return base.concat(extra, extra);
        }
        function shoot(x, y, a, sp, extra) { sp *= dif().shot; M.shots.push(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 240 }, extra)); }
        function leadAngle(b, sp, k) {
            const dx = player.x - b.x, dy = player.y - b.y, t = Math.hypot(dx, dy) / sp * (k === undefined ? 0.85 : k);
            return Math.atan2(dy + player.vy * t, dx + player.vx * t);
        }
        function updateBoss(dt) {
            const b = M.boss, A = M.m.arena;
            if (b.dead)
                return;
            if (b.hit > 0)
                b.hit -= dt;
            if (b.shieldT > 0) {
                b.shieldT -= dt;
                if (b.shieldT <= 0)
                    shatter(b);
            }
            if (!b.active) {
                if (player.x > (A.x0 + 1) * T) {
                    b.active = true;
                    M.sealed = true;
                    setDoor(true);
                    b.state = 'rest';
                    b.t = 70;
                    startCut(b);
                    if (M.d.id === 40 && window.MoceanFinalMusicStart)
                        window.MoceanFinalMusicStart();
                    M.checkpoint = { x: (A.x0 + 1.5) * T, y: (A.y0 + A.h / 2) * T };
                    popText('BOSS CHECKPOINT SET', 'good');
                    showBanner(M.d.id === 40 ? 'TRUE FINAL BOSS' : (b.legend ? 'Mythical Sea Legend' : (b.elite ? 'Elite Boss' : 'Boss')), b.name);
                }
                return;
            }
            const frac = b.hp / b.max, tier = b.tier, camo = TM.camo > 0;
            let rage;
            if (b.elite)
                rage = 1 + (1 - frac) * (0.35 + 0.025 * tier) + (b.legend ? 0.08 : 0);
            if (M.d.finalBoss)
                rage *= 1.65 + (1 - frac) * 0.8;
            else
                rage = b.legend ? 1 + (1 - frac) * 0.5 : (frac < 0.5 ? 1.15 : 1);
            const rt = (b.elite ? 0.72 : 1) * dif().rest;
            const x0 = A.x0 * T + b.r, x1 = (A.x0 + A.w) * T - b.r, y0 = A.y0 * T + b.r, y1 = (A.y0 + A.h) * T - b.r;
            if (b.kind === 'you') {
                mimic.step(b, { x0, y0, x1, y1 }, dt);
                return;
            }
            if (!camo) {
                b.lkx = player.x;
                b.lky = player.y;
            } // Camouflage: it can't find you... kinda. look I HAVE TO FIX THESE 🥀
            const toP = camo ? b.ang : Math.atan2(player.y - b.y, player.x - b.x);
            const aimAt = (sp, k) => camo ? b.ang : leadAngle(b, sp, k);
            if (b.elite) {
                const ph = frac < 0.34 ? 3 : frac < 0.67 ? 2 : 1;
                if (ph > b.phase) {
                    b.phase = ph;
                    b.shieldT = 150 + tier * 6;
                    b.state = 'rest';
                    b.t = 100;
                    M.fx.push({ type: 'ring', x: b.x, y: b.y, r1: b.r * 3.2, col: 0x9be8ff, life: 36, max: 36 });
                    const n = 4 + ph * 2 + (b.legend ? 2 : 0);
                    for (let i = 0; i < n; i++)
                        shoot(b.x, b.y, i / n * Math.PI * 2 + b.ang, 2.1, { home: true, life: 420 });
                    popText(ph === 3 ? 'ENRAGED! Shield up!' : 'Shield up! Pop the orbs!', 'warn');
                }
            }
            b.t -= dt;
            if (b.state === 'rest') {
                if (b.elite) {
                    b.orb += 0.011 * dt * rage * b.orbDir;
                    if (Math.random() < 0.002 * dt)
                        b.orbDir = -b.orbDir;
                    const dd = 250 + 50 * Math.sin(b.orb * 2.3);
                    b.tx = clamp(b.lkx + Math.cos(b.orb) * dd, x0, x1);
                    b.ty = clamp(b.lky + Math.sin(b.orb) * dd, y0, y1);
                }
                else if (Math.hypot(b.tx - b.x, b.ty - b.y) < 24) {
                    b.tx = rand(x0, x1);
                    b.ty = rand(y0, y1);
                }
                const a = Math.atan2(b.ty - b.y, b.tx - b.x), ease = 1 - Math.pow(0.96, dt), sp = (b.elite ? 2.1 : 1.5) * rage;
                b.vx += (Math.cos(a) * sp - b.vx) * ease;
                b.vy += (Math.sin(a) * sp - b.vy) * ease;
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                if (b.elite) {
                    b.x = clamp(b.x, x0, x1);
                    b.y = clamp(b.y, y0, y1);
                }
                b.ang = lerpAngle(b.ang, toP, 0.05 * dt);
                if (b.t <= 0) {
                    const l = atkList(b);
                    let pick = l[randi(0, l.length - 1)];
                    if (b.elite)
                        for (let k = 0; k < 5 && pick === b.lastAtk; k++)
                            pick = l[randi(0, l.length - 1)];
                    b.lastAtk = b.atk = pick;
                    b.state = 'wind';
                    const base = b.atk === 'charge' ? 62 : 45;
                    b.t = b.elite ? Math.max(26, base - tier * 2.5) : base;
                }
            }
            else if (b.state === 'wind') {
                b.ang = lerpAngle(b.ang, toP, 0.2 * dt);
                b.vx *= Math.pow(0.9, dt);
                b.vy *= Math.pow(0.9, dt);
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                if (b.t <= 0) {
                    if (b.atk === 'charge') {
                        const sp = (b.elite ? 7.5 : 6.5) * rage, a = b.elite ? aimAt(sp, 0.55) : toP;
                        b.state = 'charge';
                        b.t = 34;
                        b.vx = Math.cos(a) * sp;
                        b.vy = Math.sin(a) * sp;
                        b.ang = a;
                    }
                    else if (b.atk === 'spiral') {
                        b.state = 'spiral';
                        b.t = b.elite ? 130 : 110;
                        b.cd = 0;
                        b.spA = b.ang;
                    }
                    else if (b.atk === 'sweep') {
                        b.state = 'sweep';
                        b.t = 100;
                        b.cd = 0;
                        b.swDir = Math.random() < 0.5 ? 1 : -1;
                        b.spA = toP - b.swDir * 0.95;
                    }
                    else if (b.atk === 'barrage') {
                        b.state = 'barrage';
                        b.t = 96;
                        b.cd = 0;
                    }
                    else if (b.atk === 'blink') {
                        let spot = null;
                        for (let k = 0; k < 12 && !spot; k++) {
                            const a = rand(0, Math.PI * 2), d = rand(240, 380);
                            const nx = clamp(player.x + Math.cos(a) * d, x0, x1), ny = clamp(player.y + Math.sin(a) * d, y0, y1);
                            if (Math.hypot(nx - player.x, ny - player.y) > 210)
                                spot = { x: nx, y: ny };
                        }
                        burstBubbles(b.x, b.y, 10);
                        if (spot) {
                            b.x = spot.x;
                            b.y = spot.y;
                            b.vx = b.vy = 0;
                        }
                        burstBubbles(b.x, b.y, 10);
                        M.fx.push({ type: 'ring', x: b.x, y: b.y, r1: 130, col: 0xd59bff, life: 22, max: 22 });
                        const a = aimAt(4.4 * rage), n = tier >= 8 ? 7 : 5;
                        for (let i = 0; i < n; i++)
                            shoot(b.x, b.y, a + (i - (n - 1) / 2) * 0.2, 4.4 * rage);
                        b.state = 'rest';
                        b.t = 70 / rage;
                    }
                    else {
                        if (b.atk === 'ring') {
                            const n = M.d.finalBoss ? 28 : (b.elite ? Math.min(20, 10 + tier) : (b.legend ? 12 : 8));
                            for (let i = 0; i < n; i++)
                                shoot(b.x, b.y, i / n * Math.PI * 2 + b.ang, 2.4 * rage);
                            if (b.elite && tier >= 6)
                                for (let i = 0; i < n; i++)
                                    shoot(b.x, b.y, (i + 0.5) / n * Math.PI * 2 + b.ang, 1.6 * rage);
                        }
                        else if (b.atk === 'aimed') {
                            const sp = 4.4 * rage, a = aimAt(sp), n = 3 + (tier >= 5 ? 2 : 0);
                            for (let i = 0; i < n; i++)
                                shoot(b.x, b.y, a + (i - (n - 1) / 2) * 0.12, sp);
                        }
                        else if (b.atk === 'homing') {
                            const n = 2 + Math.floor(tier / 4);
                            for (let i = 0; i < n; i++)
                                shoot(b.x, b.y, toP + (i - (n - 1) / 2) * 0.7, 2.0, { home: true, life: 420 });
                        }
                        else {
                            const n = b.elite ? 5 + (tier >= 6 ? 2 : 0) + (tier >= 10 ? 2 : 0) : (rage > 1 ? 5 : 3);
                            const a = b.elite ? aimAt(3.4 * rage, 0.6) : toP;
                            for (let i = 0; i < n; i++)
                                shoot(b.x, b.y, a + (i - (n - 1) / 2) * (b.elite ? 0.26 : 0.3), 3.4 * rage);
                        }
                        b.state = 'rest';
                        b.t = rand(M.d.finalBoss ? 38 : 110, M.d.finalBoss ? 68 : 170) / rage * rt;
                    }
                }
            }
            else if (b.state === 'charge') {
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                const cx = clamp(b.x, x0, x1), cy = clamp(b.y, y0, y1);
                if (cx !== b.x || cy !== b.y) {
                    b.x = cx;
                    b.y = cy;
                    b.t = 0;
                    burstBubbles(b.x, b.y, 6);
                    if (b.elite) {
                        const n = 8 + Math.floor(tier / 2);
                        for (let i = 0; i < n; i++)
                            shoot(b.x, b.y, i / n * Math.PI * 2 + b.ang, 2.7 * rage);
                    }
                }
                if (b.t <= 0) {
                    b.state = 'rest';
                    b.t = 100 / rage * rt;
                }
            }
            else if (b.state === 'spiral') {
                b.vx *= Math.pow(0.9, dt);
                b.vy *= Math.pow(0.9, dt);
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.spA += 0.16 * dt * rage;
                b.ang = b.spA;
                b.cd -= dt;
                const arms = b.elite && tier >= 5 ? 4 : 3;
                if (b.cd <= 0) {
                    b.cd = 6 / rage;
                    for (let k = 0; k < arms; k++)
                        shoot(b.x, b.y, b.spA + k * Math.PI * 2 / arms, 2.6 * rage);
                }
                if (b.t <= 0) {
                    b.state = 'rest';
                    b.t = 100 / rage * rt;
                }
            }
            else if (b.state === 'sweep') {
                b.vx *= Math.pow(0.9, dt);
                b.vy *= Math.pow(0.9, dt);
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.spA += b.swDir * 0.019 * dt * rage;
                b.ang = b.spA;
                b.cd -= dt;
                if (b.cd <= 0) {
                    b.cd = 3.5 / rage;
                    shoot(b.x, b.y, b.spA, 3.3 * rage);
                    if (tier >= 7)
                        shoot(b.x, b.y, b.spA + Math.PI, 3.3 * rage);
                }
                if (b.t <= 0) {
                    b.state = 'rest';
                    b.t = 90 / rage * rt;
                }
            }
            else if (b.state === 'barrage') {
                b.vx *= Math.pow(0.9, dt);
                b.vy *= Math.pow(0.9, dt);
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.ang = lerpAngle(b.ang, toP, 0.25 * dt);
                b.cd -= dt;
                if (b.cd <= 0) {
                    b.cd = 26 / rage;
                    const sp = 4.8 * rage, a = aimAt(sp);
                    for (let i = -1; i <= 1; i++)
                        shoot(b.x, b.y, a + i * 0.1, sp);
                }
                if (b.t <= 0) {
                    b.state = 'rest';
                    b.t = 90 / rage * rt;
                }
            }
        }
        // fight any boss straight away. a dev run: nothing is saved, no XP, no clear
        function enterBossRoom(n) {
            const real = DUNGEONS.find(x => x.id === n);
            if (!real)
                return;
            if (active)
                exitDungeon();
            clearEffects();
            before = { form: save.form, glow: save.glow };
            devRoom = true;
            enterDungeon(Object.assign({}, real, { returnPos: { x: player.x, y: player.y } }));
            const A = M.m.arena;
            M.dev = true;
            M.twist = undefined;
            gimmickTag.textContent = '';
            M.guards.length = 0;
            M.hazards.length = 0;
            for (const row of M.seen)
                row.fill(true);
            M.checkpoint = { x: (A.x0 + 1.5) * T, y: (A.y0 + A.h / 2) * T };
            player.x = M.checkpoint.x;
            player.y = M.checkpoint.y;
            showBanner('Boss Test', real.boss.name);
        }
        const picker = document.createElement('div');
        picker.id = 'boss-picker';
        picker.hidden = true;
        document.body.appendChild(picker);
        function bossRoom(n) {
            if (n) {
                picker.hidden = true;
                enterBossRoom(n);
                return;
            }
            picker.textContent = '';
            const add = (text, run) => {
                const b = document.createElement('button');
                b.textContent = text;
                b.onclick = () => { picker.hidden = true; b.blur(); run(); };
                picker.appendChild(b);
            };
            add('Close', () => { });
            if (active)
                add('Leave this room', () => exitDungeon());
            for (const x of DUNGEONS)
                add(x.id + '. ' + x.boss.name, () => enterBossRoom(x.id));
            picker.hidden = false;
        }
        function killBoss() {
            const b = M.boss, d = M.d;
            b.dead = true;
            M.shots.length = 0;
            mimic.reset();
            jammed = 0;
            glass = [];
            cracks = null;
            // the relic appears once the show is over
            dying = { b: Object.assign({}, b), style: DEATHS[b.kind] || 'implode', t: 0, life: d.finalBoss ? 300 : b.legend ? 190 : 140, orb: !M.dev };
            if (M.sealed) {
                M.sealed = false;
                setDoor(false);
            }
            for (let i = 0; i < 4; i++)
                burstBubbles(b.x + rand(-40, 40), b.y + rand(-40, 40), 12);
            if (!M.dev)
                gain((d.legend ? 100 : 60) * d.id, d.legend ? 'Sea Legend slain!' : 'Boss defeated!');
            showBanner(d.legend ? 'Sea Legend defeated' : 'Boss defeated', b.name);
        }
        function updateDungeon(dt, now) {
            const cut = cutNow();
            if (cut) { // the fight waits while the boss makes its entrance
                darkS.visible = false;
                drawEntities(now);
                if (now - cut.start >= cut.len)
                    endCut();
                return;
            }
            M.frame++;
            if (M.php > maxHp()) {
                M.php = maxHp();
                caveHud._key = null;
            }
            const pr = player.size * look().size * 0.75;
            const ptx = Math.floor(player.x / T), pty = Math.floor(player.y / T);
            for (let dy = -3; dy <= 3; dy++)
                for (let dx = -3; dx <= 3; dx++) {
                    const x = ptx + dx, y = pty + dy;
                    if (dx * dx + dy * dy <= 10 && y >= 0 && x >= 0 && y < M.m.H && x < M.m.W)
                        M.seen[y][x] = true;
                }
            const safe = () => shieldT > 0 || invuln > 0 || M.done;
            if (scene)
                invuln = Math.max(invuln, 30);
            const eDt = scene ? 0 : dt * (TM.ripple > 0 ? 0.4 : 1);
            const b = M.boss;
            if (M.fireCd > 0)
                M.fireCd -= dt;
            if (keys.space)
                fire();
            for (let i = M.bubs.length - 1; i >= 0; i--) {
                const p = M.bubs[i];
                if (!p)
                    continue;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;
                const rad = p.r || 7;
                let dead = p.life <= 0 || isWall(Math.floor(p.x / T), Math.floor(p.y / T));
                if (!dead && b.active && !b.dead && Math.hypot(p.x - b.x, p.y - b.y) < b.r + rad + 5) {
                    if (p.flame)
                        b.burn = 240;
                    if (!p.pierce) {
                        dead = true;
                        damageBoss(p.dmg || 1);
                    }
                    else if (!p.hitBoss) {
                        p.hitBoss = true;
                        damageBoss(p.dmg || 1);
                    }
                }
                if (!dead && b.shieldT > 0 && b.active && !b.dead && Math.hypot(p.x - b.x, p.y - b.y) < b.r + rad + 26)
                    dead = true;
                if (!dead)
                    for (let k = M.shots.length - 1; k >= 0; k--) {
                        const sh = M.shots[k];
                        if (sh.home && Math.hypot(p.x - sh.x, p.y - sh.y) < rad + 13) {
                            M.shots.splice(k, 1);
                            burstBubbles(sh.x, sh.y, 3);
                            if (!p.pierce)
                                dead = true;
                            break;
                        }
                    }
                if (!dead)
                    for (let k = M.guards.length - 1; k >= 0; k--) {
                        const e = M.guards[k];
                        if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + rad + 1) {
                            if (p.pierce) {
                                if (p.hits.includes(e))
                                    continue;
                                p.hits.push(e);
                                hurtGuard(k, p.dmg || 1);
                            }
                            else {
                                dead = true;
                                if (p.flame)
                                    e.burn = 240;
                                hurtGuard(k, p.dmg || 1);
                                break;
                            }
                        }
                    }
                if (dead)
                    M.bubs.splice(i, 1);
            }
            const V = M.vortex, I = M.ink;
            for (const e of M.guards) {
                if (e.stun && e.stun > 0) {
                    e.stun -= dt;
                    continue;
                }
                let gdt = eDt, blind = TM.camo > 0;
                const decoy = M.toys.find(o => o.kind === 'decoy' && Math.hypot(e.x - o.x, e.y - o.y) < 600) || null;
                if (I && Math.hypot(e.x - I.x, e.y - I.y) < I.r) {
                    gdt *= 0.35;
                    blind = true;
                }
                if (V) {
                    const vx = V.x - e.x, vy = V.y - e.y, vd = Math.hypot(vx, vy);
                    if (vd < 380 && vd > 8) {
                        const pull = (1.1 + (380 - vd) / 380 * 2.2) * dt;
                        e.x += vx / vd * pull;
                        e.y += vy / vd * pull;
                    }
                }
                if (e.post)
                    stepDummy(e, gdt, decoy);
                else if (!(e.role === 'dasher' && !decoy && lunge(e, gdt, blind)))
                    stepGuard(e, gdt, blind, decoy);
                if (e.shooter) {
                    e.cd -= gdt;
                    if (e.cd <= 0 && !blind) {
                        const aim = decoy || player;
                        const dd = Math.hypot(aim.x - e.x, aim.y - e.y);
                        if (dd < (e.post ? 1200 : 480)) {
                            e.cd = Math.max(70, rand(120, 190) - M.d.id * 3);
                            shoot(e.x, e.y, Math.atan2(aim.y - e.y, aim.x - e.x), 2.6 + M.d.id * 0.04);
                        }
                        else
                            e.cd = 20;
                    }
                }
                if (!safe() && Math.hypot(player.x - e.x, player.y - e.y) < e.r * (e.shrunk && e.shrunk > 0 ? 0.5 : 1) + pr * 0.8) {
                    damagePlayer(e.x, e.y);
                    break;
                }
            }
            if (V) {
                V.life -= dt;
                V.tick -= dt;
                if (V.tick <= 0) {
                    V.tick = 28;
                    for (let k = M.guards.length - 1; k >= 0; k--)
                        if (Math.hypot(M.guards[k].x - V.x, M.guards[k].y - V.y) < 140)
                            hurtGuard(k, 1);
                    if (b.active && !b.dead && Math.hypot(b.x - V.x, b.y - V.y) < b.r + 150)
                        damageBoss(1);
                }
                if (V.life <= 0)
                    M.vortex = null;
            }
            if (I) {
                I.life -= dt;
                if (I.life <= 0)
                    M.ink = null;
            }
            for (const h of M.hazards) {
                h.tick = (h.tick + eDt) % 240;
                if (h.hitCd > 0)
                    h.hitCd -= eDt;
                const activeHazard = h.tick > 95 && h.tick < 155;
                if (activeHazard && h.hitCd <= 0 && !safe() && Math.hypot(player.x - h.x, player.y - h.y) < h.r + pr) {
                    h.hitCd = 70;
                    damagePlayer(h.x, h.y, 1);
                }
            }
            updateToys(dt);
            if (M.dev && M.d.id === 0)
                tendDevRoom(dt);
            else if (b.stun && b.stun > 0) {
                b.stun -= dt;
                if (b.kind === 'you' && b.active && !b.dead)
                    mimic.step(b, { x0: (M.m.arena.x0 + 0.5) * T, y0: (M.m.arena.y0 + 0.5) * T, x1: (M.m.arena.x0 + M.m.arena.w - 0.5) * T, y1: (M.m.arena.y0 + M.m.arena.h - 0.5) * T }, dt, true);
            }
            else
                updateBoss(eDt);
            if (M.dev && M.d.id === 0 && b.stun && b.stun > 0)
                b.stun -= dt;
            if (b.active && !b.dead && !(b.stun && b.stun > 0) && !safe() && Math.hypot(player.x - b.x, player.y - b.y) < b.r + pr * 0.7)
                damagePlayer(b.x, b.y, (b.elite && b.tier >= 6 && b.state === 'charge') ? 2 : 1);
            for (let i = M.shots.length - 1; i >= 0; i--) {
                const p = M.shots[i];
                if (!p)
                    continue;
                if (p.home && TM.camo <= 0) {
                    const sp = Math.hypot(p.vx, p.vy), na = lerpAngle(Math.atan2(p.vy, p.vx), Math.atan2(player.y - p.y, player.x - p.x), 0.035 * eDt);
                    p.vx = Math.cos(na) * sp;
                    p.vy = Math.sin(na) * sp;
                }
                p.x += p.vx * eDt;
                p.y += p.vy * eDt;
                p.life -= eDt;
                let dead = p.life <= 0 || isWall(Math.floor(p.x / T), Math.floor(p.y / T));
                if (!dead && M.ink && Math.hypot(p.x - M.ink.x, p.y - M.ink.y) < M.ink.r)
                    dead = true;
                if (!dead && !safe() && Math.hypot(p.x - player.x, p.y - player.y) < 11 + pr * 0.7) {
                    dead = true;
                    damagePlayer(p.x, p.y);
                }
                if (dead)
                    M.shots.splice(i, 1);
            }
            const mag = TM.magnet > 0;
            for (const p of M.pearls) {
                if (p.got)
                    continue;
                if (mag) {
                    const dx = player.x - p.x, dy = player.y - p.y, dd = Math.hypot(dx, dy);
                    if (dd < 520 && dd > 1) {
                        const st = Math.min(dd, 7) * dt;
                        p.x += dx / dd * st;
                        p.y += dy / dd * st;
                    }
                }
                if (Math.hypot(player.x - p.x, player.y - p.y) < 42 + pr) {
                    p.got = true;
                    gain(5 + 3 * M.d.id, 'Pearl');
                    burstBubbles(p.x, p.y, 6);
                    playBlip();
                }
            }
            if (M.mid && !M.checkpoint) {
                // touching the flag counts, and so does getting well past it by another route
                const cx = clamp(Math.round((player.x / T - 1.5) / 2), 0, M.d.mw - 1), cy = clamp(Math.round((player.y / T - 1.5) / 2), 0, M.d.mh - 1);
                if (Math.hypot(player.x - M.mid.x, player.y - M.mid.y) < 70 || (player.x < M.m.arena.x0 * T && M.m.dist[cy][cx] >= M.midDist + 2)) {
                    M.checkpoint = M.mid;
                    popText('CHECKPOINT', 'good');
                    burstBubbles(M.mid.x, M.mid.y, 12);
                    playBlip();
                }
            }
            for (const p of M.hearts) {
                if (p.got || M.php >= maxHp() || Math.hypot(player.x - p.x, player.y - p.y) > 34 + pr)
                    continue;
                p.got = true;
                M.php++;
                caveHud._key = null;
                popText('+1 \u2665', 'good');
                burstBubbles(p.x, p.y, 8);
                playBlip();
            }
            for (let i = M.fx.length - 1; i >= 0; i--) {
                M.fx[i].life -= dt;
                if (M.fx[i].life <= 0)
                    M.fx.splice(i, 1);
            }
            if (M.sonarT > 0)
                M.sonarT -= dt;
            if (M.treasure && M.boss.dead && !M.treasure.got) {
                M.treasure.active = true;
                if (Math.hypot(player.x - M.treasure.x, player.y - M.treasure.y) < 42 + pr) {
                    M.treasure.got = true;
                    M.php = Math.min(maxHp(), M.php + 2);
                    gain(180 * M.d.id, 'Secret Sky Vault!');
                    burstBubbles(M.treasure.x, M.treasure.y, 22);
                    playBlip();
                    popText('VAULT LOOTED · +2 HEARTS', 'good');
                }
            }
            if (M.orbOn && !M.done && Math.hypot(player.x - M.orb.x, player.y - M.orb.y) < 46 + pr)
                completeDungeon();
            const pd = Math.hypot(player.x - M.start.x, player.y - M.start.y);
            if (pd > 180)
                M.armed = true;
            if (M.armed && pd < 34 && !M.done && !M.sealed && !M.dev) {
                exitDungeon();
                return;
            }
            const target = TM.beam > 0 ? 900 : save.glow && has('glow') ? 620 : 330;
            lightR += (target - lightR) * 0.06 * dt;
            darkS.x = app.screen.width / 2 + view.ox;
            darkS.y = app.screen.height / 2 + player.bob + view.oy;
            darkS.width = darkS.height = lightR / 0.085;
            darkS.visible = !M.dev;
            drawEntities(now);
            drawGlass(dt);
            stepDeath(dt, now);
            updateCaveHover();
            if (M.frame % 6 === 0)
                drawMap();
            updateCaveHud();
        }
        function updateCaveHud() {
            const b = M.boss, showBoss = b.active && !b.dead;
            const shielded = showBoss && b.shieldT > 0;
            const key = M.php + '|' + maxHp() + '|' + (showBoss ? Math.ceil(b.hp) : -1) + '|' + shielded;
            if (key === caveHud._key)
                return;
            caveHud._key = key;
            caveHud.style.display = 'block';
            const cls = (b.legend ? ' legend' : '') + (b.elite ? ' elite' : '') + (M.d.finalBoss ? ' final-boss' : '') + (shielded ? ' shielded' : '');
            const tag = b.elite ? `<span class="boss-tag">ELITE · ARMOR ${Math.round(b.armor * 100)}%${shielded ? ' · SHIELDED' : ''}</span>` : '';
            caveHud.innerHTML = '<div class="hearts">' + '♥'.repeat(Math.max(0, M.php)) + '<span>' + '♥'.repeat(Math.max(0, maxHp() - Math.max(0, M.php))) + '</span></div>' +
                (showBoss ? `<div class="boss-name${cls}">${b.legend ? '✦ ' : ''}${b.name}${tag}</div><div class="boss-bar${cls}"><div style="width:${Math.max(0, b.hp / b.max * 100)}%"></div></div>` : '');
        }
        const SPECIES = { crab: 'Crab', urchin: 'Sea Urchin', eel: 'Moray Eel', puffer: 'Pufferfish', jelly: 'Jellyfish', angler: 'Anglerfish',
            kraken: 'Kraken', ray: 'Manta Ray', siren: 'Siren', ghostship: 'Ghost Ship', dragon: 'Sea Dragon', turtle: 'Giant Sea Turtle',
            serpent: 'Sea Serpent', leviathan: 'Leviathan', hydra: 'Hydra', charybdis: 'Maw', shark: 'Shark' };
        let caveHover = null;
        function updateCaveHover() {
            let label = null;
            if (mouseScreen && !menuOpen) {
                const r = app.view.getBoundingClientRect();
                if (mouseScreen.x >= r.left && mouseScreen.x <= r.right && mouseScreen.y >= r.top && mouseScreen.y <= r.bottom) {
                    const wx = (mouseScreen.x - r.left) * app.screen.width / r.width - world.x;
                    const wy = (mouseScreen.y - r.top) * app.screen.height / r.height - world.y;
                    const seen = (o) => Math.hypot(o.x - player.x, o.y - player.y) < lightR * 1.05;
                    let bestD = Infinity;
                    for (const e of M.guards) {
                        const d = Math.hypot(wx - e.x, wy - e.y) - (e.r + 12);
                        if (d < 0 && d < bestD && seen(e)) {
                            bestD = d;
                            label = (SPECIES[e.kind] || e.kind) + (e.shooter ? ' · spits shots' : '');
                        }
                    }
                    const b = M.boss;
                    if (b.active && !b.dead) {
                        const d = Math.hypot(wx - b.x, wy - b.y) - (b.r + 12);
                        if (d < 0 && d < bestD && seen(b))
                            label = `${b.name} · ${SPECIES[b.kind] || b.kind} ${b.legend ? 'Legend' : 'Boss'}${b.elite ? ' (Elite)' : ''}`;
                    }
                }
            }
            if (label !== caveHover) {
                if (caveHover)
                    hideHoverLabel(caveHover);
                if (label)
                    showHoverLabel(label);
                caveHover = label;
            }
        }
        const PAL = {
            crab: [0xff8a5c, 0xffd0a8], urchin: [0xb07aff, 0xff9bd2], eel: [0x6fe0a0, 0xd5ff9b], puffer: [0xffd45e, 0xfff0bd],
            jelly: [0xd59bff, 0xffc8ff], angler: [0x8fa8d8, 0x88ff44], kraken: [0xd07ad8, 0xffc8ff],
            ray: [0x6fa8ff, 0xdff6ff], siren: [0x6fe0d0, 0xffc8ff], ghostship: [0x8fe8d8, 0xe0fff8], dragon: [0xff5a4a, 0xffd36a],
            turtle: [0x6fbf8a, 0xe8e0a8], serpent: [0x6fd0a0, 0xd5ff9b], leviathan: [0x7a7aff, 0xffd36a], hydra: [0x5fd08a, 0xff9bd2],
            charybdis: [0x5a6aff, 0xcfd8ff], shark: [0xa8c4d8, 0xffffff]
        };
        const BOSS_SCALE = { crab: 0.8, eel: 1.05, angler: 0.95, kraken: 0.95, puffer: 0.8, jelly: 0.9, ray: 0.7, siren: 0.8, ghostship: 0.6,
            dragon: 0.72, turtle: 0.8, serpent: 0.85, leviathan: 0.85, hydra: 0.8, charybdis: 0.9 };
        function drawCreature(g, kind, x, y, ang, S, t, flash, palOv) {
            const c = Math.cos(ang), sn = Math.sin(ang), pal = palOv || PAL[kind];
            const body = flash ? 0xffffff : pal[0], acc = flash ? 0xffffff : pal[1];
            const P = (u, v) => [x + (u * c - v * sn) * S, y + (u * sn + v * c) * S];
            const W = Math.max(1.7, S * 0.085);
            const line = (w, col, al) => g.lineStyle({ width: w, color: col, alpha: al === undefined ? 1 : al, ...ROUND });
            const path = (pts) => pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
            const loop = (pts) => { path(pts); g.lineTo(pts[0][0], pts[0][1]); };
            const oval = (u0, v0, rx, ry, n) => {
                const pts = [];
                n = n || 22;
                for (let i = 0; i < n; i++) {
                    const a = i / n * Math.PI * 2;
                    pts.push(P(u0 + Math.cos(a) * rx, v0 + Math.sin(a) * ry));
                }
                loop(pts);
            };
            const quad = (a, b) => g.quadraticCurveTo(a[0], a[1], b[0], b[1]);
            const dot = (u, v, r, col, al) => { const p = P(u, v); g.lineStyle(0); g.beginFill(col, al === undefined ? 1 : al); g.drawCircle(p[0], p[1], r); g.endFill(); };
            const eye = (u, v, r) => { const p = P(u, v); line(Math.max(1.2, W * 0.55), acc); g.drawCircle(p[0], p[1], r); dot(u + 0.03, v, Math.max(1.2, r * 0.45), acc); };
            const SKY_BOSS_KINDS = ['sky_crown', 'sky_archivist', 'sky_seraph', 'sky_solar', 'sky_frost', 'sky_wraith', 'sky_titan', 'sky_moon', 'sky_reaper', 'sky_maelstrom', 'sky_tempest', 'sky_prism', 'sky_null', 'sky_horizon', 'sky_lotan'];
            if (SKY_BOSS_KINDS.includes(kind)) {
                const ix = SKY_BOSS_KINDS.indexOf(kind), pulse = 0.82 + 0.18 * Math.sin(t * 2.4), rot = t * (0.35 + ix * 0.025);
                line(W, body, 0.95);
                oval(0, 0, ix === 14 ? 1.15 : 0.86, ix === 14 ? 0.88 : 0.7, 28);
                line(W * 0.7, acc, 0.9);
                if (ix % 3 === 0) {
                    for (let k = 0; k < 8; k++) {
                        const a = rot + k * Math.PI / 4, r = 1.0 + (k % 2) * 0.55;
                        path([P(Math.cos(a) * 0.68, Math.sin(a) * 0.55), P(Math.cos(a) * r, Math.sin(a) * r)]);
                        dot(Math.cos(a) * r, Math.sin(a) * r, Math.max(1.8, S * 0.045), acc, 0.9);
                    }
                    oval(0, 0, 1.25 * pulse, 1.25 * pulse, 32);
                }
                else if (ix % 3 === 1) {
                    for (let k = 0; k < 5; k++) {
                        const u = -0.85 + k * 0.42, bend = Math.sin(t * 2 + k) * 0.18;
                        path([P(u, -0.4), P(u + bend, -0.9), P(u + bend * 1.5, -1.35), P(u + 0.15, -1.65)]);
                        path([P(u, 0.4), P(u - bend, 0.9), P(u - bend * 1.5, 1.35), P(u - 0.15, 1.65)]);
                    }
                    for (let k = 0; k < 3; k++)
                        dot(0.15 + k * 0.18, -0.12, Math.max(2, S * 0.055), acc, 0.95);
                }
                else {
                    for (let k = 0; k < 4; k++) {
                        const a = rot + k * Math.PI / 2, r = 1.15 + 0.12 * Math.sin(t * 3 + k);
                        path([P(Math.cos(a) * 0.45, Math.sin(a) * 0.45), P(Math.cos(a) * r, Math.sin(a) * r)]);
                    }
                    const pts = [];
                    for (let k = 0; k < 10; k++) {
                        const a = rot + k * Math.PI / 5, r = k % 2 ? 0.72 : 1.18;
                        pts.push(P(Math.cos(a) * r, Math.sin(a) * r));
                    }
                    loop(pts);
                }
                line(W * 0.8, acc, 0.95);
                eye(0.35, -0.12, Math.max(2.4, S * 0.075));
                eye(0.58, 0.12, Math.max(1.8, S * 0.05));
                if (ix === 14) {
                    for (let k = 0; k < 6; k++) {
                        const a = rot + k * Math.PI / 3;
                        path([P(-0.25, 0), P(-0.7 + Math.cos(a) * 0.15, Math.sin(a) * 1.25), P(-1.0, Math.sin(a) * 1.45)]);
                    }
                    oval(0, 0, 1.55 * pulse, 1.28 * pulse, 36);
                }
                g.lineStyle(0);
                return;
            }
            switch (kind) {
                case 'crab': {
                    line(W, body);
                    oval(0, 0, 0.9, 0.6);
                    line(W * 0.7, body);
                    for (let i = 0; i < 3; i++)
                        for (const sd of [-1, 1]) {
                            const sw = Math.sin(t * 3 + i * 1.3 + (sd > 0 ? 0 : Math.PI)) * 0.16, u = -0.5 + i * 0.4;
                            path([P(u, sd * 0.55), P(u + sw - 0.1, sd * 1.0), P(u + sw * 1.6 - 0.2, sd * 1.38)]);
                        }
                    for (const sd of [-1, 1]) {
                        const open = 0.22 + (Math.sin(t * 2 + (sd > 0 ? 0 : 1.6)) + 1) * 0.12;
                        line(W * 0.9, body);
                        path([P(0.7, sd * 0.42), P(1.15, sd * 0.78)]);
                        line(W, acc);
                        path([P(1.15, sd * 0.78), P(1.6, sd * (0.78 - open)), P(1.9, sd * (0.62 - open * 0.5))]);
                        path([P(1.15, sd * 0.78), P(1.5, sd * (0.78 + open)), P(1.82, sd * (0.95 + open * 0.4))]);
                        line(W * 0.6, body);
                        path([P(0.78, sd * 0.2), P(0.92, sd * 0.32)]);
                        dot(0.95, sd * 0.34, Math.max(1.5, S * 0.07), acc);
                    }
                    break;
                }
                case 'urchin': {
                    const rot = t * 0.15;
                    line(W, body);
                    oval(0, 0, 0.5, 0.5, 16);
                    for (let i = 0; i < 14; i++) {
                        const a = rot + i / 14 * Math.PI * 2, l2 = (i % 2 ? 0.85 : 1.2) + Math.sin(t * 2 + i) * 0.05;
                        line(W * 0.6, i % 2 ? acc : body);
                        path([P(Math.cos(a) * 0.5, Math.sin(a) * 0.5), P(Math.cos(a) * l2, Math.sin(a) * l2)]);
                    }
                    dot(0, 0, Math.max(2, S * 0.11), acc, 0.9);
                    break;
                }
                case 'eel': {
                    const N = S > 30 ? 16 : 10, seg = S > 30 ? 0.26 : 0.3, top = [], bot = [], fin = [];
                    for (let i = 0; i <= N; i++) {
                        const f = i / N, u = 0.55 - i * seg, v = Math.sin(t * 2 - i * 0.55) * 0.2 * (0.3 + f), w = 0.28 * (1 - f * 0.85) + 0.02;
                        top.push(P(u, v - w));
                        bot.push(P(u, v + w));
                        fin.push(P(u - 0.06, v - w - 0.16));
                    }
                    line(W, body);
                    path(top);
                    path(bot);
                    g.moveTo(top[0][0], top[0][1]);
                    quad(P(1.1, 0), bot[0]);
                    line(W * 0.55, acc, 0.8);
                    for (let i = 1; i < N; i += 2)
                        path([top[i], fin[i]]);
                    line(W * 0.6, acc);
                    path([P(0.55, -0.1), P(0.95, -0.03)]);
                    path([P(0.55, 0.1), P(0.95, 0.03)]);
                    eye(0.3, -0.12, Math.max(1.8, S * 0.075));
                    break;
                }
                case 'puffer': {
                    line(W, body);
                    oval(0, 0, 0.95, 0.8, 20);
                    for (let i = 0; i < 10; i++) {
                        const a = i / 10 * Math.PI * 2 + 0.15;
                        line(W * 0.55, acc);
                        path([P(Math.cos(a) * 0.95, Math.sin(a) * 0.8), P(Math.cos(a) * 1.3, Math.sin(a) * 1.1)]);
                    }
                    const wag = Math.sin(t * 4) * 0.2;
                    line(W, body);
                    path([P(-0.95, 0), P(-1.5, -0.4 + wag), P(-1.28, wag * 0.5), P(-1.5, 0.4 + wag), P(-0.95, 0)]);
                    line(W * 0.7, acc);
                    path([P(0.1, 0.5), P(-0.2, 0.95 + Math.sin(t * 5) * 0.1), P(-0.32, 0.45)]);
                    path([P(0.95, 0.12), P(0.78, 0.14)]);
                    eye(0.5, -0.25, Math.max(2, S * 0.15));
                    break;
                }
                case 'jelly': {
                    const p = 1 + Math.sin(t * 2.5) * 0.15;
                    line(W, body, 0.95);
                    g.moveTo(...P(0, -p));
                    quad(P(1.0, -0.8 * p), P(1.0, 0));
                    quad(P(1.0, 0.8 * p), P(0, p));
                    quad(P(0.2, 0), P(0, -p));
                    line(W * 0.5, acc, 0.5);
                    g.moveTo(...P(0.1, -0.55 * p));
                    quad(P(0.55, 0), P(0.1, 0.55 * p));
                    for (let i = 0; i < 5; i++) {
                        const v0 = -0.7 + i * 0.35;
                        line(W * 0.7, body, 0.65);
                        g.moveTo(...P(0.05, v0));
                        for (let j = 1; j <= 4; j++)
                            g.lineTo(...P(0.05 - j * 0.5, v0 + Math.sin(t * 3 + i + j) * 0.12 * j));
                    }
                    line(W * 1.0, acc, 0.6);
                    for (const sd of [-1, 1]) {
                        g.moveTo(...P(0, sd * 0.18));
                        for (let j = 1; j <= 3; j++)
                            g.lineTo(...P(-j * 0.5, sd * 0.18 + Math.sin(t * 2.4 + j + sd) * 0.14 * j));
                    }
                    break;
                }
                case 'angler': {
                    line(W, body);
                    g.moveTo(...P(1.0, 0.15));
                    quad(P(0.9, -0.9), P(-0.2, -0.85));
                    quad(P(-1, -0.6), P(-1, 0));
                    quad(P(-1, 0.6), P(-0.1, 0.8));
                    quad(P(0.65, 0.8), P(0.95, 0.4));
                    const wag = Math.sin(t * 3) * 0.18;
                    path([P(-1, 0), P(-1.6, -0.45 + wag), P(-1.38, wag * 0.4), P(-1.6, 0.45 + wag), P(-1, 0)]);
                    line(W * 0.7, acc);
                    path([P(1.0, 0.15), P(0.3, 0.3)]);
                    for (let k = 0; k < 5; k++)
                        path([P(0.95 - k * 0.14, 0.16 + k * 0.017), P(0.9 - k * 0.14, 0.33 + k * 0.017)]);
                    line(W * 0.6, body);
                    g.moveTo(...P(0.35, -0.75));
                    quad(P(0.7, -1.5 + Math.sin(t * 2) * 0.1), P(1.2, -1.1));
                    const lp = P(1.2, -1.1), halo = Math.max(3, S * 0.2) + Math.sin(t * 3) * S * 0.03;
                    line(1.3, 0x88ff44, 0.5);
                    g.drawCircle(lp[0], lp[1], halo);
                    dot(1.2, -1.1, Math.max(2.2, S * 0.1), 0x88ff44, 0.95);
                    eye(0.5, -0.3, Math.max(2, S * 0.16));
                    break;
                }
                case 'kraken': {
                    line(W, body);
                    oval(0.05, 0, 1, 0.85, 26);
                    for (const sd of [-1, 1]) {
                        path([P(-0.6, sd * 0.7), P(-1.1, sd * 1.15), P(-0.95, sd * 0.4)]);
                    }
                    line(W * 0.5, acc, 0.6);
                    g.moveTo(...P(0.7, -0.55));
                    quad(P(-0.2, 0), P(0.7, 0.55));
                    for (let k = 0; k < 8; k++) {
                        const v0 = (k - 3.5) * 0.2;
                        line(W * (k % 3 === 0 ? 0.95 : 0.65), k % 2 ? body : acc, 0.9);
                        g.moveTo(...P(-0.9, v0));
                        for (let j = 1; j <= 8; j++)
                            g.lineTo(...P(-0.9 - j * 0.34, v0 * (1 + j * 0.2) + Math.sin(t * 2 + j * 0.7 + k) * 0.16));
                    }
                    for (const sd of [-1, 1]) {
                        eye(0.5, sd * 0.42, Math.max(2.5, S * 0.2));
                    }
                    break;
                }
                case 'ray': {
                    const fl = Math.sin(t * 2.4) * 0.28;
                    line(W, body);
                    g.moveTo(...P(1.25, 0));
                    quad(P(0.5, -0.9 - fl * 0.4), P(-0.3, -1.9 - fl));
                    quad(P(-0.7, -0.7), P(-1.0, 0));
                    quad(P(-0.7, 0.7), P(-0.3, 1.9 + fl));
                    quad(P(0.5, 0.9 + fl * 0.4), P(1.25, 0));
                    line(W * 0.6, acc, 0.7);
                    g.moveTo(...P(0.9, 0));
                    quad(P(0.1, -0.5 - fl * 0.3), P(-0.5, -1.15 - fl * 0.6));
                    g.moveTo(...P(0.9, 0));
                    quad(P(0.1, 0.5 + fl * 0.3), P(-0.5, 1.15 + fl * 0.6));
                    line(W * 0.8, body);
                    path([P(-1.0, 0), P(-1.8, Math.sin(t * 3) * 0.2), P(-2.6, Math.sin(t * 3 + 1) * 0.35)]);
                    line(W * 0.7, acc);
                    path([P(1.2, -0.12), P(1.55, -0.3)]);
                    path([P(1.2, 0.12), P(1.55, 0.3)]);
                    eye(0.75, -0.25, Math.max(1.8, S * 0.07));
                    eye(0.75, 0.25, Math.max(1.8, S * 0.07));
                    break;
                }
                case 'siren': {
                    const N = 9, top = [], bot = [];
                    for (let i = 0; i <= N; i++) {
                        const f = i / N, u = -0.35 - i * 0.2, v = Math.sin(t * 2.2 - i * 0.55) * 0.28 * (0.25 + f), w = 0.3 * (1 - f * 0.9) + 0.03;
                        top.push(P(u, v - w));
                        bot.push(P(u, v + w));
                    }
                    line(W, body);
                    path(top);
                    path(bot);
                    const eu = -0.35 - N * 0.2, ev = Math.sin(t * 2.2 - N * 0.55) * 0.28 * 1.25;
                    line(W * 0.9, acc);
                    path([P(eu, ev), P(eu - 0.45, ev - 0.5), P(eu - 0.2, ev), P(eu - 0.45, ev + 0.5), P(eu, ev)]);
                    line(W * 0.5, acc, 0.5);
                    for (let i = 1; i < N; i += 2)
                        path([top[i], bot[i]]);
                    line(W, body);
                    loop([P(0.6, -0.3), P(0.0, -0.42), P(-0.35, -0.2), P(-0.35, 0.2), P(0.0, 0.42), P(0.6, 0.3)]);
                    oval(0.95, 0, 0.27, 0.27, 14);
                    const arm = Math.sin(t * 2) * 0.12;
                    line(W * 0.8, body);
                    path([P(0.35, -0.36), P(0.75, -0.85 + arm), P(1.25, -0.75 + arm)]);
                    path([P(0.35, 0.36), P(0.75, 0.85 - arm), P(1.25, 0.75 - arm)]);
                    line(W * 0.6, acc, 0.85);
                    for (let k = 0; k < 5; k++) {
                        const v0 = (-0.2 + k * 0.1) * 1.3;
                        g.moveTo(...P(0.9, v0));
                        for (let j = 1; j <= 4; j++)
                            g.lineTo(...P(0.9 - j * 0.35, v0 + (k - 2) * 0.1 * j + Math.sin(t * 2.6 + j + k) * 0.12 * j));
                    }
                    const ph = (t * 0.5) % 1, hp = P(0.95, 0);
                    g.lineStyle({ width: Math.max(1.2, W * 0.5), color: acc, alpha: 0.5 * (1 - ph), ...ROUND });
                    g.drawCircle(hp[0], hp[1], S * (0.4 + ph * 1.4));
                    eye(1.02, -0.09, Math.max(1.4, S * 0.045));
                    break;
                }
                case 'ghostship': {
                    const dir = Math.cos(ang) >= 0 ? 1 : -1;
                    const bob = Math.sin(t * 1.3) * S * 0.06;
                    const Q = (u, v) => [x + u * dir * S, y + v * S + bob];
                    const ql = (u, v) => g.lineTo(...Q(u, v)), qm = (u, v) => g.moveTo(...Q(u, v));
                    line(W, body, 0.85);
                    qm(1.7, -0.15);
                    ql(1.2, 0.5);
                    ql(-1.3, 0.5);
                    ql(-1.7, -0.25);
                    ql(-1.3, -0.1);
                    ql(1.0, -0.1);
                    ql(1.7, -0.15);
                    line(W * 0.8, body, 0.85);
                    qm(0.55, -0.1);
                    ql(0.55, -1.9);
                    qm(-0.7, -0.1);
                    ql(-0.7, -1.65);
                    const sw = Math.sin(t * 2) * 0.12, sw2 = Math.sin(t * 2 + 1.3) * 0.1;
                    line(W * 0.7, acc, 0.75);
                    qm(0.55, -1.75);
                    ql(1.25 + sw, -1.45);
                    ql(1.15 + sw2, -0.95);
                    ql(1.3 + sw, -0.45);
                    ql(0.55, -0.3);
                    qm(-0.7, -1.55);
                    ql(-1.3 + sw2, -1.25);
                    ql(-1.2 + sw, -0.8);
                    ql(-1.35 + sw2, -0.35);
                    ql(-0.7, -0.25);
                    qm(0.55, -1.9);
                    ql(1.0 + sw, -1.8);
                    ql(0.55, -1.7);
                    line(W * 0.5, acc, 0.35);
                    for (let k = 0; k < 3; k++) {
                        qm(-1.7, -0.1 + k * 0.2);
                        for (let j = 1; j <= 4; j++)
                            ql(-1.7 - j * 0.35, -0.1 + k * 0.2 + Math.sin(t * 3 + j + k) * 0.1 * j);
                    }
                    const lp = Q(-1.45, -0.45);
                    g.lineStyle(0);
                    g.beginFill(acc, 0.85);
                    g.drawCircle(lp[0], lp[1], Math.max(2.2, S * 0.07));
                    g.endFill();
                    g.beginFill(acc, 0.14);
                    g.drawCircle(lp[0], lp[1], S * 0.28);
                    g.endFill();
                    break;
                }
                case 'dragon': {
                    const N = 15, seg = 0.36, top = [], bot = [], pts = [];
                    for (let i = 0; i <= N; i++) {
                        const f = i / N, u = 0.35 - i * seg, v = Math.sin(t * 2 - i * 0.5) * 0.34 * (0.3 + f), w = 0.3 * (1 - f * 0.82) + 0.035;
                        top.push(P(u, v - w));
                        bot.push(P(u, v + w));
                        pts.push([u, v, w]);
                    }
                    line(W, body);
                    path(top);
                    path(bot);
                    line(W * 0.5, acc, 0.45);
                    for (let i = 1; i < N; i += 2)
                        path([top[i], bot[i]]);
                    line(W * 0.6, acc, 0.9);
                    for (let i = 0; i < N; i++) {
                        const [u, v, w] = pts[i];
                        path([P(u + 0.1, v - w), P(u - 0.02, v - w - 0.22 - (i % 2) * 0.1 + Math.sin(t * 4 + i) * 0.04), P(u - 0.12, v - w)]);
                    }
                    line(W * 0.8, body);
                    for (const i of [3, 8]) {
                        const [u, v, w] = pts[i];
                        path([P(u, v + w), P(u + 0.05, v + w + 0.28), P(u + 0.22, v + w + 0.38)]);
                        path([P(u, v - w), P(u + 0.05, v - w - 0.28), P(u + 0.22, v - w - 0.38)]);
                    }
                    line(W, body);
                    g.moveTo(...top[0]);
                    g.lineTo(...P(0.9, -0.28));
                    g.lineTo(...P(1.35, -0.14));
                    g.lineTo(...P(1.4, 0));
                    g.lineTo(...P(1.1, 0.12));
                    g.lineTo(...P(0.9, 0.3));
                    g.lineTo(...bot[0]);
                    line(W * 0.6, acc);
                    const wh = Math.sin(t * 2.4) * 0.2;
                    for (const sd of [-1, 1]) {
                        g.moveTo(...P(1.3, sd * 0.05));
                        quad(P(1.9, sd * 0.5 + wh * sd), P(2.5, sd * 0.2 + wh));
                    }
                    path([P(0.55, -0.3), P(0.25, -0.8), P(0.05, -0.74)]);
                    path([P(0.55, 0.3), P(0.25, 0.8), P(0.05, 0.74)]);
                    eye(0.7, -0.14, Math.max(2, S * 0.07));
                    const pp = P(2.3, 0.9 + wh), glow = 0.5 + 0.5 * Math.sin(t * 3);
                    g.lineStyle(0);
                    g.beginFill(0xffffff, 0.95);
                    g.drawCircle(pp[0], pp[1], Math.max(3, S * 0.12));
                    g.endFill();
                    g.beginFill(acc, 0.12 + 0.1 * glow);
                    g.drawCircle(pp[0], pp[1], S * 0.4);
                    g.endFill();
                    break;
                }
                case 'shark': {
                    const sw = Math.sin(t * 3) * 0.12;
                    line(W, body);
                    path([P(1.3, 0), P(0.6, -0.5), P(-0.3, -0.45), P(-1.1 + sw, -0.1), P(-1.5 + sw, -0.6)]);
                    path([P(1.3, 0), P(0.6, 0.5), P(-0.3, 0.45), P(-1.1 + sw, 0.1), P(-1.5 + sw, 0.6)]);
                    path([P(-1.1 + sw, 0), P(-1.5 + sw, 0.6)]);
                    path([P(-1.1 + sw, 0), P(-1.5 + sw, -0.6)]);
                    line(W * 0.7, acc, 0.9);
                    path([P(0.1, -0.42), P(-0.2, -0.95), P(-0.5, -0.42)]);
                    path([P(0.2, 0.42), P(-0.1, 0.8), P(-0.4, 0.42)]);
                    eye(0.75, -0.18, Math.max(1.8, S * 0.07));
                    break;
                }
                case 'turtle': {
                    const fl = Math.sin(t * 1.6) * 0.25;
                    line(W, body);
                    oval(0, 0, 1.15, 0.9, 26);
                    line(W * 0.6, acc, 0.6);
                    oval(0, 0, 0.72, 0.55, 18);
                    for (let k = 0; k < 6; k++) {
                        const a = k / 6 * Math.PI * 2 + 0.3;
                        path([P(Math.cos(a) * 0.72, Math.sin(a) * 0.55), P(Math.cos(a) * 1.15, Math.sin(a) * 0.9)]);
                    }
                    line(W * 0.9, body);
                    g.moveTo(...P(1.1, -0.2));
                    quad(P(1.5, -0.25), P(1.7, 0));
                    quad(P(1.5, 0.25), P(1.1, 0.2));
                    eye(1.5, -0.1, Math.max(1.6, S * 0.05));
                    for (const sd of [-1, 1]) {
                        line(W * 0.9, body);
                        path([P(0.55, sd * 0.8), P(0.9, sd * (1.5 + fl)), P(0.25, sd * (2.0 + fl))]);
                        path([P(-0.7, sd * 0.7), P(-0.95, sd * (1.2 - fl * 0.5)), P(-0.55, sd * 1.4)]);
                    }
                    line(W * 0.7, body);
                    path([P(-1.15, 0), P(-1.6, Math.sin(t * 2) * 0.12)]);
                    line(W * 0.7, 0x6fd08a);
                    path([P(0.0, 0.05), P(-0.45, 0.05)]);
                    path([P(-0.45, 0.05), P(-0.6, 0.3)]);
                    path([P(-0.45, 0.05), P(-0.6, -0.2)]);
                    path([P(-0.45, 0.05), P(-0.72, 0.05)]);
                    break;
                }
                case 'serpent':
                case 'leviathan': {
                    const lev = kind === 'leviathan';
                    const N = lev ? 20 : 18, seg = 0.42, top = [], bot = [], pts = [];
                    for (let i = 0; i <= N; i++) {
                        const f = i / N, u = 0.2 - i * seg, v = Math.sin(t * 1.8 - i * 0.45) * 0.42 * (0.35 + f), w = 0.42 * (1 - f * 0.88) + 0.04;
                        top.push(P(u, v - w));
                        bot.push(P(u, v + w));
                        pts.push([u, v, w]);
                    }
                    line(W, body);
                    path(top);
                    path(bot);
                    line(W * 0.45, acc, 0.4);
                    for (let i = 1; i <= N; i++)
                        path([top[i], bot[i]]);
                    line(W * 0.7, acc, 0.9);
                    for (let i = 1; i < N; i++) {
                        const [u, v, w] = pts[i], l = (i % 2 ? 0.28 : 0.4) * (lev ? 1.3 : 1) * (1 - i / N * 0.6);
                        path([P(u + 0.12, v - w), P(u - 0.04, v - w - l), P(u - 0.2, v - w)]);
                    }
                    const open = 0.08 + (Math.sin(t * 2.2) + 1) * 0.1;
                    line(W, body);
                    g.moveTo(...top[0]);
                    g.lineTo(...P(0.55, -0.42));
                    g.lineTo(...P(1.2, -0.28));
                    g.lineTo(...P(1.65, -0.08));
                    g.lineTo(...P(1.55, 0));
                    g.moveTo(...bot[0]);
                    g.lineTo(...P(0.5, 0.42 + open));
                    g.lineTo(...P(1.1, 0.3 + open));
                    g.lineTo(...P(1.5, 0.08 + open * 1.4));
                    line(W * 0.7, acc);
                    for (let k = 0; k < 4; k++)
                        path([P(1.5 - k * 0.2, -0.05 - k * 0.01), P(1.46 - k * 0.2, 0.1 + open * 0.4)]);
                    path([P(1.5, 0.08 + open * 1.4), P(1.7, 0.12 + open * 1.6), P(1.9, 0.02 + open * 0.8)]);
                    eye(0.75, -0.2, Math.max(2, S * 0.07));
                    if (lev) {
                        for (let k = 0; k < 3; k++)
                            path([P(0.5 - k * 0.16, -0.4), P(0.35 - k * 0.2, -0.95 - k * 0.1), P(0.2 - k * 0.2, -0.42)]);
                    }
                    else
                        path([P(0.55, -0.4), P(0.2, -0.8), P(0.05, -0.62)]);
                    break;
                }
                case 'hydra': {
                    line(W, body);
                    oval(-0.8, 0, 0.95, 0.7, 22);
                    line(W * 0.6, acc, 0.5);
                    for (let k = 0; k < 4; k++)
                        path([P(-1.1 + k * 0.2, -0.45), P(-1.0 + k * 0.2, -0.75)]);
                    line(W * 0.8, body);
                    g.moveTo(...P(-1.7, 0));
                    for (let j = 1; j <= 6; j++)
                        g.lineTo(...P(-1.7 - j * 0.3, Math.sin(t * 2 + j * 0.7) * 0.15 * j));
                    for (let k = 0; k < 3; k++) {
                        const v0 = (k - 1) * 0.36, ph = k * 2.1, neck = [];
                        for (let j = 0; j <= 8; j++) {
                            const f = j / 8;
                            neck.push([f * 1.9, v0 * (1 + f * 2.1) + Math.sin(t * 2.2 + ph + f * 3) * 0.2 * f]);
                        }
                        line(W * 1.7, k === 1 ? body : acc, 0.9);
                        path(neck.map(p => P(p[0], p[1])));
                        const hu = neck[8][0], hv = neck[8][1], dr = Math.atan2(hv - neck[7][1], hu - neck[7][0]), cd = Math.cos(dr), sd = Math.sin(dr);
                        const R = (a, b) => P(hu + a * cd - b * sd, hv + a * sd + b * cd), op = 0.05 + (Math.sin(t * 3 + ph) + 1) * 0.07;
                        line(W, body);
                        path([R(-0.05, -0.2), R(0.4, -0.15), R(0.62, -0.02)]);
                        path([R(-0.05, 0.2), R(0.35, 0.15 + op), R(0.6, 0.04 + op)]);
                        const ep = R(0.18, -0.09);
                        g.lineStyle(0);
                        g.beginFill(acc);
                        g.drawCircle(ep[0], ep[1], Math.max(1.6, S * 0.045));
                        g.endFill();
                    }
                    break;
                }
                case 'charybdis': {
                    const rot = t * 0.5;
                    for (let k = 0; k < 4; k++) {
                        line(W * 0.8, k % 2 ? body : acc, 0.7);
                        for (let j = 0; j <= 26; j++) {
                            const a = rot * 1.6 + k * Math.PI / 2 + j * 0.24, r = 1.55 - j * 0.05;
                            if (j)
                                g.lineTo(...P(Math.cos(a) * r, Math.sin(a) * r));
                            else
                                g.moveTo(...P(Math.cos(a) * r, Math.sin(a) * r));
                        }
                    }
                    const ring = (r0, wob, n) => { const pts = []; for (let i = 0; i < n; i++) {
                        const a = i / n * Math.PI * 2, r = r0 + Math.sin(a * 5 + t * 2) * wob;
                        pts.push(P(Math.cos(a) * r, Math.sin(a) * r));
                    } loop(pts); };
                    line(W, body);
                    ring(1.05, 0.05, 36);
                    line(W * 0.7, acc);
                    ring(0.62, 0.04, 28);
                    line(W * 0.9, acc);
                    for (let i = 0; i < 14; i++) {
                        const a = rot * 0.25 + i / 14 * Math.PI * 2;
                        path([P(Math.cos(a - 0.1) * 1.02, Math.sin(a - 0.1) * 1.02), P(Math.cos(a) * 0.6, Math.sin(a) * 0.6), P(Math.cos(a + 0.1) * 1.02, Math.sin(a + 0.1) * 1.02)]);
                    }
                    dot(0, 0, S * 0.38, 0x000000, 0.85);
                    break;
                }
            }
            g.lineStyle(0);
        }
        function drawEnemy(e, now) {
            const t = now * 0.004 + e.ph;
            const small = !!(e.shrunk && e.shrunk > 0), big = e.role === 'tank';
            if (big) {
                entG.lineStyle(3, 0xcfd8e0, 0.45);
                entG.drawCircle(e.x, e.y, small ? 19 : 34);
                entG.lineStyle(0);
            }
            if (e.wind && e.wind > 0) {
                // show where the lunge is going
                entG.lineStyle(3, 0xff4a4a, 0.35 + 0.35 * Math.sin(now * 0.03));
                entG.drawCircle(e.x, e.y, 30);
                entG.moveTo(e.x, e.y);
                entG.lineTo(e.x + e.lx * 22, e.y + e.ly * 22);
                entG.lineStyle(0);
            }
            const pal = e.shooter ? [0xff5a5a, 0xffd0d0] : undefined;
            if (e.kind === 'jelly') {
                drawCreature(entG, 'jelly', e.x, e.y + Math.sin(t * 1.5) * 3, -Math.PI / 2 + Math.sin(t) * 0.12, e.shrunk && e.shrunk > 0 ? 12 : 22, t, false, pal);
                return;
            }
            const sp = Math.hypot(e.vx, e.vy);
            if (sp > 0.05)
                e.dir = (e.dirSet ? lerpAngle(e.dir, Math.atan2(e.vy, e.vx), 0.15) : Math.atan2(e.vy, e.vx));
            e.dirSet = true;
            drawCreature(entG, e.kind, e.x, e.y + Math.sin(t * 1.5) * 2, e.dir || 0, (big ? 28 : 20) * (small ? 0.55 : 1), t, false, pal);
        }
        const BEASTS = ['sky_seraph', 'sky_solar', 'sky_tempest', 'sky_prism'];
        function drawBeast(b, t, flash) {
            const g = entG, r = b.r * (b.shrunk && b.shrunk > 0 ? 0.6 : 1), pal = b.pal;
            const main = flash ? 0xffffff : pal[0], alt = flash ? 0xffffff : pal[1];
            const flip = Math.cos(b.ang) < 0 ? -1 : 1, c = Math.cos(b.ang), s = Math.sin(b.ang);
            const P = (u, v) => [b.x + (c * u - s * v * flip) * r, b.y + (s * u + c * v * flip) * r];
            const poly = (uv, color, fill = 0.25, w = 4) => {
                g.lineStyle(w, color, 1);
                g.beginFill(color, fill);
                g.drawPolygon(uv.flatMap((_, i) => i % 2 ? [] : P(uv[i], uv[i + 1])));
                g.endFill();
            };
            const eye = (u, v) => { g.lineStyle(3, 0xff4a4a, 1); g.beginFill(0x14060a); g.drawCircle(...P(u, v), r * 0.1); g.endFill(); };
            const w = Math.sin(t * 3) * 0.12;
            if (b.kind === 'sky_seraph') { // gulper eel: all mouth, whip tail
                g.lineStyle(10, main, 0.9);
                g.moveTo(...P(-0.3, 0));
                g.bezierCurveTo(...P(-0.9, w * 4), ...P(-1.3, -w * 5), ...P(-1.9, w * 3));
                poly([1.2, -0.55, 0.2, -0.6, -0.4, 0, 0, 0.25, 0.3, -0.1], main);
                poly([0.3, -0.1, 0, 0.25, 0.1, 0.9 + w, 1.15, 0.6 + w, 0.6, 0.4], alt);
                for (let i = 0; i < 5; i++)
                    poly([0.45 + i * 0.14, -0.2 - i * 0.07, 0.5 + i * 0.14, 0.03, 0.57 + i * 0.14, -0.24 - i * 0.07], 0xffffff, 0.8, 1);
                eye(0.45, -0.4);
            }
            else if (b.kind === 'sky_solar') { // ember angler with a lure
                poly([0.9, -0.15, 0.4, -0.75, -0.4, -0.65, -0.8, -0.1, -1.35, -0.45 + w, -1.2, 0, -1.35, 0.45 + w, -0.8, 0.15, -0.2, 0.75, 0.6, 0.65, 1.0, 0.4, 0.2, 0.15], main);
                for (let i = 0; i < 5; i++)
                    poly([0.3 + i * 0.14, 0.12 + i * 0.03, 0.37 + i * 0.14, -0.1, 0.44 + i * 0.14, 0.15 + i * 0.03], 0xffffff, 0.9, 1);
                g.lineStyle(4, alt, 1);
                g.moveTo(...P(0.2, -0.75));
                g.quadraticCurveTo(...P(0.9, -1.4), ...P(1.35, -0.8 + w));
                g.beginFill(alt, 0.9);
                g.drawCircle(...P(1.35, -0.8 + w), r * 0.13);
                g.endFill();
                eye(0.3, -0.35);
            }
            else if (b.kind === 'sky_tempest') { // storm hammerhead
                poly([0.8, -0.2, 0.2, -0.35, -0.1, -0.85, -0.3, -0.33, -1.0, -0.15, -1.45, -0.6 + w, -1.25, w, -1.45, 0.45 + w, -1.0, 0.12, -0.2, 0.35, 0.8, 0.2], alt);
                poly([0.75, -0.75, 1.05, -0.7, 1.1, 0, 1.05, 0.7, 0.75, 0.75, 0.82, 0], main, 0.35);
                eye(0.92, -0.6);
                eye(0.92, 0.6);
                for (let k = 0; k < 3; k++) {
                    g.lineStyle(3, main, 0.9);
                    g.moveTo(...P(-0.9 + k * 0.6, 0));
                    for (let i = 1; i < 5; i++)
                        g.lineTo(...P(-0.9 + k * 0.6 + (Math.random() - 0.5) * 0.3, (k % 2 ? 1 : -1) * i * 0.22));
                }
            }
            else { // crystal crab
                for (const side of [-1, 1]) {
                    for (let i = 0; i < 3; i++) {
                        g.lineStyle(7, alt, 0.9);
                        g.moveTo(...P(-0.1 - i * 0.25, side * 0.45));
                        g.lineTo(...P(-0.2 - i * 0.35, side * (0.95 + Math.sin(t * 5 + i) * 0.08)));
                        g.lineTo(...P(-0.35 - i * 0.4, side * 1.25));
                    }
                    poly([0.5, side * 0.4, 0.9, side * 0.9, 1.45, side * (1.0 + w), 1.05, side * 0.75, 1.35, side * (0.4 + w), 0.8, side * 0.5], main, 0.35);
                    g.lineStyle(4, main, 1);
                    g.moveTo(...P(0.55, side * 0.18));
                    g.lineTo(...P(0.85, side * 0.22));
                    eye(0.9, side * 0.22);
                }
                poly([0.65, -0.35, 0.3, -0.65, -0.45, -0.55, -0.75, 0, -0.45, 0.55, 0.3, 0.65, 0.65, 0.35], main);
                for (const [u, v] of [[0, -0.25], [-0.3, 0.15], [0.2, 0.2]])
                    poly([u - 0.12, v, u, v - 0.3, u + 0.12, v, u, v + 0.15], alt, 0.6, 2);
            }
            g.lineStyle(0);
        }
        function drawBoss(b, now) {
            bossG.scale.set(1);
            const t = now * 0.004, flash = b.hit > 0;
            if (b.state === 'wind') {
                entG.lineStyle(3, b.atk === 'blink' ? 0xd59bff : 0xff4a4a, 0.35 + 0.35 * Math.sin(now * 0.03));
                entG.drawCircle(b.x, b.y, b.r + 16);
                entG.lineStyle(0);
            }
            if (b.elite && b.phase === 3) {
                entG.lineStyle(2, 0xff3a3a, 0.2 + 0.15 * Math.sin(now * 0.01));
                entG.drawCircle(b.x, b.y, b.r + 8 + Math.sin(now * 0.01) * 4);
                entG.lineStyle(0);
            }
            if (b.shieldT > 0) {
                const k = clamp(b.shieldT / 30, 0, 1), fl = 0.5 + 0.5 * Math.sin(now * 0.02);
                entG.lineStyle(4, 0x9be8ff, (0.45 + 0.25 * fl) * k);
                entG.drawCircle(b.x, b.y, b.r + 28);
                entG.lineStyle(2, 0xffffff, 0.3 * k);
                entG.drawCircle(b.x, b.y, b.r + 38 + fl * 3);
                entG.lineStyle(0);
                entG.beginFill(0x9be8ff, 0.06 * k);
                entG.drawCircle(b.x, b.y, b.r + 28);
                entG.endFill();
            }
            if (b.kind === 'you') {
                // your own reflection, wearing whatever you are wearing
                bossG.visible = true;
                bossG.x = b.x;
                bossG.y = b.y;
                bossG.rotation = b.ang;
                const me = look(), speed = Math.min(1, Math.hypot(player.vx, player.vy) / 8);
                b.r = player.size * me.size * (mimic.big ? 1.6 : 1) * (b.shrunk && b.shrunk > 0 ? 0.6 : 1);
                bossG.scale.y = Math.cos(b.ang) < 0 ? -1 : 1; // never upside down
                entG.lineStyle(1.5, 0xff5a6a, 0.8);
                entG.drawCircle(b.x, b.y, b.r * 2.4);
                entG.lineStyle(0);
                drawFishShape(bossG, b.r, flash ? { body: 0xffffff, fin: 0xffffff } : me.colors, t * (3 + speed * 5), Math.max(0.45, speed), 0);
                return;
            }
            if (b.kind === 'shark') {
                bossG.visible = true;
                bossG.x = b.x;
                bossG.y = b.y;
                bossG.rotation = b.ang;
                const cols = flash ? { body: 0xffffff, fin: 0xffffff } : (b.cols || SHARK_COLORS);
                drawFishShape(bossG, b.r * (b.shrunk && b.shrunk > 0 ? 0.55 : 0.9), cols, t * 3.2, b.state === 'charge' ? 1 : 0.45, Math.sin(t) * 0.2);
                return;
            }
            bossG.visible = false;
            if (BEASTS.includes(b.kind)) {
                drawBeast(b, t, flash);
                return;
            }
            const S = (BOSS_SCALE[b.kind] || 0.9) * b.r * (b.shrunk && b.shrunk > 0 ? 0.6 : 1);
            let ang = b.ang;
            if (b.kind === 'ghostship') {
                if (Math.abs(b.vx) > 0.25)
                    b.face = b.vx > 0 ? 1 : -1;
                else if (!b.face)
                    b.face = -1;
                ang = b.face > 0 ? 0 : Math.PI;
            }
            else if (b.kind === 'jelly')
                ang = -Math.PI / 2 + Math.sin(t) * 0.12;
            drawCreature(entG, b.kind, b.x, b.y, ang, S, t, flash, b.pal);
        }
        /* boss openings. each boss has its own pairing of entrance and effect, and its own line.
           entrance: d drop, r rise, c charge in, g grow, s loom then settle, p spiral, f flicker, z zigzag
           effect:   o shockwaves, b bubbles, l lightning, e embers, x shards, i ink, v whirlpool, n snow */
        const CUTS = ('do:Kneel before the Baron’s claws.|gb:He has swallowed enough. Now he swallows you.|fe:One light. No way back.|ri:The kelp has been listening.|'
            + 'rv:Every current in the Sargasso bows to her.|pb:Stay. Let her sing you to sleep.|cx:Armour forged in a hundred shipwrecks.|fi:A ship that never found port.|'
            + 'co:Older than the tides, and still hungry.|de:The sea boils where its wings pass.|pv:The Dragon King rises from his palace.|zl:You heard the thunder too late.|'
            + 'cn:The water freezes before the teeth arrive.|rx:That was never an island.|pi:It circles the world. Now it circles you.|so:Cut one head. Count again.|'
            + 'fb:Do not follow the pretty lights.|ge:Eight arms. No mercy.|sv:The sea has opened its mouth.|zx:The king of serpents remembers your name.|'
            + 'fv:A crown with nothing under it.|dx:The sky has a set of jaws.|db:A star collapses, and looks at you.|sn:The last cold thing at the end of everything.|'
            + 'gi:Even light does not leave.|fo:You have been dreaming its dream.|dl:Something bright is falling. It is aiming.|zi:The Wyrm eats distance.|'
            + 'pe:All things end in its coils.|rl:The storm was only its breathing.|cl:Engines of the tempest, awake.|pn:The colours go out, one by one.|'
            + 'di:The throne was built from fallen stars.|gv:The void has been waiting patiently.|gx:The first serpent. The last warning.|'
            + 'dv:It opens wide, and there is no bottom.|dn:A small lure. A very large fire.|ro:Run. The hammer has found you.|px:Every facet shows you losing.|'
            + 'rb:You know every move. So does it.').split('|').map(s => { const [k, line] = s.split(':'); return { enter: k[0], fx: k[1], line }; });
        const cutCard = document.createElement('div');
        cutCard.id = 'boss-cut';
        cutCard.hidden = true;
        cutCard.innerHTML = '<div class="words"><b></b><p></p><small>Tap or press Enter to skip</small></div>';
        document.body.appendChild(cutCard);
        const cutNow = () => active && M ? M.cut || null : null;
        function endCut() { cutCard.hidden = true; document.body.classList.remove('cutting'); if (M)
            M.cut = null; invuln = Math.max(invuln, 60); }
        function skipCut() { const c = cutNow(); if (c && performance.now() - c.start > 500)
            endCut(); }
        cutCard.addEventListener('pointerdown', skipCut);
        window.addEventListener('keydown', e => { if (cutNow() && (e.key === 'Enter' || e.key === 'Escape'))
            skipCut(); });
        function startCut(b) {
            if (M.cutSeen)
                return; // once per run, not on every retry
            M.cutSeen = true;
            const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            M.cut = { start: performance.now(), len: still ? 1800 : 3800, still };
            cutCard.querySelector('b').textContent = b.name;
            cutCard.querySelector('p').textContent = CUTS[M.d.id - 1]?.line || '';
            cutCard.hidden = false;
            document.body.classList.add('cutting');
            player.vx = player.vy = 0;
            playBlip();
        }
        // where the camera looks: over to the boss, then home again
        function focus() {
            const c = cutNow();
            if (!c)
                return null;
            const t = Math.min(1, (performance.now() - c.start) / c.len);
            const k = Math.max(0, Math.min(1, t / 0.2, (1 - t) / 0.15)), e = k * k * (3 - 2 * k);
            return { x: player.x + (M.boss.x - player.x) * e, y: player.y + (M.boss.y - player.y) * e };
        }
        // draws the boss making its entrance
        function drawEntrance(c, now) {
            const b = M.boss, home = { x: b.x, y: b.y, r: b.r }, set = CUTS[M.d.id - 1] || CUTS[0];
            const t = Math.min(1, (now - c.start) / c.len), u = c.still ? 1 : Math.max(0, Math.min(1, (t - 0.15) / 0.5)), left = 1 - u, out = left * left * left;
            let alpha = 1;
            if (set.enter === 'd')
                b.y -= out * 620;
            else if (set.enter === 'r')
                b.y += out * 620;
            else if (set.enter === 'c')
                b.x += out * 800;
            else if (set.enter === 'g')
                b.r *= 0.1 + 0.9 * u;
            else if (set.enter === 's')
                b.r *= 1 + out * 2.5;
            else if (set.enter === 'p') {
                b.x += Math.cos(u * 11) * out * 360;
                b.y += Math.sin(u * 11) * out * 360;
            }
            else if (set.enter === 'f')
                alpha = u >= 1 || Math.sin(t * 90) > 1 - u * 2 ? 1 : 0.08;
            else {
                b.x += out * 600;
                b.y += Math.sin(u * 16) * left * 170;
            }
            bossG.alpha = alpha;
            drawBoss(b, now);
            const col = b.pal?.[0] ?? M.d.accent, k = t * c.len / 1000, R = home.r, x = home.x, y = home.y;
            for (let i = 0; i < 26 && !c.still; i++) {
                const q = (k * 0.6 + i / 26) % 1, a = i * 2.4, al = Math.min(1, (1 - t) * 4);
                entG.lineStyle(0);
                if (set.fx === 'o') {
                    if (i < 4) {
                        entG.lineStyle(6 * (1 - q), col, (1 - q) * al);
                        entG.drawCircle(x, y, R + q * 320);
                    }
                }
                else if (set.fx === 'b') {
                    entG.lineStyle(2, 0xcfe8ff, (1 - q) * al);
                    entG.drawCircle(x + Math.sin(a * 3) * R * 2.5, y + R * 2 - q * R * 5, 4 + (i % 4) * 4);
                }
                else if (set.fx === 'l') {
                    if (i < 7 && Math.sin(k * 23 + i * 5) > 0.3) {
                        entG.lineStyle(3, i % 2 ? 0xffffff : col, al);
                        entG.moveTo(x, y);
                        for (let n = 1; n < 6; n++)
                            entG.lineTo(x + Math.cos(a) * n * R * 0.5 + rand(-18, 18), y + Math.sin(a) * n * R * 0.5 + rand(-18, 18));
                    }
                }
                else if (set.fx === 'e') {
                    entG.beginFill(i % 3 ? 0xff7a35 : 0xffd36a, (1 - q) * al);
                    entG.drawCircle(x + Math.cos(a) * R * (1 + q) + Math.sin(k * 4 + i) * 14, y + R - q * R * 4, 6 * (1 - q) + 2);
                    entG.endFill();
                }
                else if (set.fx === 'x') {
                    const d = R * 3.5 * (1 - q), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
                    entG.beginFill(col, q * al);
                    entG.drawPolygon([px, py, px + Math.cos(a) * 34 - 7, py + Math.sin(a) * 34, px + Math.cos(a) * 34 + 7, py + Math.sin(a) * 34]);
                    entG.endFill();
                }
                else if (set.fx === 'i') {
                    entG.beginFill(0x0a0616, 0.5 * (1 - q) * al);
                    entG.drawCircle(x + Math.cos(a) * q * R * 3, y + Math.sin(a) * q * R * 3, 18 + q * 46);
                    entG.endFill();
                }
                else if (set.fx === 'v') {
                    const d = R * 3.4 * (1 - q), s = a + q * 8;
                    entG.lineStyle(4, col, q * al);
                    entG.moveTo(x + Math.cos(s) * d, y + Math.sin(s) * d);
                    entG.lineTo(x + Math.cos(s + 0.35) * d * 0.9, y + Math.sin(s + 0.35) * d * 0.9);
                }
                else {
                    entG.beginFill(0xffffff, al * 0.9);
                    entG.drawCircle(x + Math.sin(a * 7) * R * 3 + Math.sin(k * 2 + i) * 20, y - R * 3 + q * R * 6, 2 + i % 3);
                    entG.endFill();
                }
            }
            entG.lineStyle(0);
            Object.assign(b, home);
        }
        function drawEntities(now) {
            const d = M.d;
            entG.clear();
            for (const e of M.guards)
                if (e.majic) {
                    for (let i = 0; i < 3; i++) {
                        entG.lineStyle(3 - i * 0.7, 0xc9a6ff, 0.9 - i * 0.25);
                        entG.drawCircle(e.x, e.y, e.r + 8 + i * 7 + Math.sin(now * 0.006 + i) * 3);
                    }
                    entG.lineStyle(0);
                }
            const s = M.start;
            entG.lineStyle(3, 0x9be8ff, 0.6);
            for (let i = 0; i < 3; i++)
                entG.drawCircle(s.x, s.y, 14 + i * 7 + Math.sin(now * 0.004 + i) * 2);
            entG.lineStyle(0);
            if (M.mid) {
                const p = M.mid, on = !!M.checkpoint;
                entG.beginFill(on ? 0x7dff9e : 0xdff6ff, on ? 0.18 : 0.08);
                entG.drawCircle(p.x, p.y, 34 + Math.sin(now * 0.004) * 3);
                entG.endFill();
                entG.lineStyle(4, 0xdff6ff, 0.85);
                entG.moveTo(p.x - 8, p.y + 20);
                entG.lineTo(p.x - 8, p.y - 22);
                entG.lineStyle(0);
                entG.beginFill(on ? 0x7dff9e : 0x8a9aa8);
                entG.drawPolygon([p.x - 8, p.y - 22, p.x + 18, p.y - 13, p.x - 8, p.y - 4]);
                entG.endFill();
            }
            for (const p of M.hearts) {
                if (p.got)
                    continue;
                const y = p.y + Math.sin(now * 0.004 + p.x) * 4;
                entG.beginFill(0xff6b7a, 0.2);
                entG.drawCircle(p.x, y, 22);
                entG.endFill();
                entG.beginFill(0xff6b7a);
                entG.drawCircle(p.x - 5, y - 3, 6);
                entG.drawCircle(p.x + 5, y - 3, 6);
                entG.drawPolygon([p.x - 11, y - 1, p.x + 11, y - 1, p.x, y + 12]);
                entG.endFill();
            }
            for (const p of M.pearls) {
                if (p.got)
                    continue;
                entG.beginFill(0xffffff, 0.9);
                entG.drawCircle(p.x, p.y, 6);
                entG.endFill();
                entG.beginFill(d.accent, 0.25);
                entG.drawCircle(p.x, p.y, 16 + Math.sin(now * 0.005 + p.x) * 3);
                entG.endFill();
            }
            if (M.orbOn) {
                const o = M.orb, pu = 0.5 + 0.5 * Math.sin(now * 0.004);
                for (let i = 3; i >= 1; i--) {
                    entG.beginFill(d.accent, 0.08 * i);
                    entG.drawCircle(o.x, o.y, 22 + i * 14 + pu * 8);
                    entG.endFill();
                }
                entG.beginFill(0xffffff);
                entG.drawCircle(o.x, o.y, 12);
                entG.endFill();
                entG.lineStyle(3, d.accent, 0.9);
                entG.drawCircle(o.x, o.y, 26);
                entG.lineStyle(0);
            }
            if (M.ink) {
                const I = M.ink, k = clamp(I.life / 60, 0, 1);
                for (let i = 0; i < 14; i++) {
                    const a = i * 2.4 + now * 0.0005 * (i % 2 ? 1 : -1), rr = I.r * 0.75 * Math.sqrt(i / 14), breathe = 1 + Math.sin(now * 0.003 + i) * 0.14;
                    entG.beginFill(i % 3 ? 0x140a24 : 0x2a1650, 0.3 * k);
                    entG.drawCircle(I.x + Math.cos(a) * rr, I.y + Math.sin(a) * rr, I.r * 0.36 * breathe);
                    entG.endFill();
                }
                for (let i = 0; i < 8; i++) {
                    const a = i * Math.PI / 4 + now * 0.0009;
                    entG.lineStyle(7, 0x3a2270, 0.4 * k);
                    entG.moveTo(I.x + Math.cos(a) * I.r * 0.4, I.y + Math.sin(a) * I.r * 0.4);
                    entG.quadraticCurveTo(I.x + Math.cos(a + 0.5) * I.r * 0.9, I.y + Math.sin(a + 0.5) * I.r * 0.9, I.x + Math.cos(a + 0.2) * I.r * 1.05, I.y + Math.sin(a + 0.2) * I.r * 1.05);
                }
                entG.lineStyle(0);
                entG.beginFill(0xb59aff, 0.6 * k);
                for (let i = 0; i < 18; i++) {
                    const a = i * 1.7 - now * 0.001, rr = I.r * ((i * 0.37 + now * 0.0002) % 1);
                    entG.drawCircle(I.x + Math.cos(a) * rr, I.y + Math.sin(a) * rr, 2.5);
                }
                entG.endFill();
            }
            if (M.vortex) {
                const V = M.vortex, k = clamp(V.life / 40, 0, 1);
                entG.lineStyle(0);
                for (let i = 5; i >= 1; i--) {
                    entG.beginFill(0x1a6a9a, 0.09 * k);
                    entG.drawCircle(V.x, V.y, i * 32);
                    entG.endFill();
                }
                for (let j = 0; j < 6; j++) {
                    entG.lineStyle(6 - (j % 2) * 3, j % 2 ? 0xffffff : 0x55cbff, 0.7 * k);
                    for (let i = 0; i <= 22; i++) {
                        const a = now * 0.011 + j * Math.PI / 3 + i * 0.2, r = 6 + i * 7.5, px = V.x + Math.cos(a) * r, py = V.y + Math.sin(a) * r * 0.82;
                        if (i)
                            entG.lineTo(px, py);
                        else
                            entG.moveTo(px, py);
                    }
                }
                entG.lineStyle(0);
                entG.beginFill(0xdff6ff, 0.85 * k);
                for (let i = 0; i < 16; i++) {
                    const t = (now * 0.0009 + i / 16) % 1, r = 170 * (1 - t), a = i * 2.1 + t * 7 + now * 0.006;
                    entG.drawCircle(V.x + Math.cos(a) * r, V.y + Math.sin(a) * r * 0.82, 3 * (1 - t) + 1);
                }
                entG.endFill();
                entG.beginFill(0x04121c, 0.9 * k);
                entG.drawCircle(V.x, V.y, 13 + Math.sin(now * 0.02) * 2);
                entG.endFill();
            }
            for (const h of M.hazards) {
                const phase = (h.tick || 0), activeHazard = phase > 95 && phase < 155, warning = phase > 60 && phase <= 95;
                const pulse = 0.55 + 0.35 * Math.sin(now * 0.009 + h.phase);
                const hc = d.skyTheme ? d.skyTheme.hazardColor : d.accent, hr = h.r + (activeHazard ? Math.sin(now * 0.02) * 5 : 0);
                entG.lineStyle(activeHazard ? 4 : 2, hc, activeHazard ? 0.95 : (warning ? 0.7 : 0.24));
                if (h.kind === 0) {
                    entG.drawCircle(h.x, h.y, hr);
                    entG.drawCircle(h.x, h.y, hr * 0.58);
                }
                else if (h.kind === 1) {
                    entG.moveTo(h.x, h.y - hr);
                    entG.lineTo(h.x + hr, h.y);
                    entG.lineTo(h.x, h.y + hr);
                    entG.lineTo(h.x - hr, h.y);
                    entG.lineTo(h.x, h.y - hr);
                }
                else if (h.kind === 2) {
                    entG.moveTo(h.x - hr, h.y);
                    entG.lineTo(h.x + hr, h.y);
                    entG.moveTo(h.x, h.y - hr);
                    entG.lineTo(h.x, h.y + hr);
                    entG.drawCircle(h.x, h.y, hr * 0.55);
                }
                else if (h.kind === 3) {
                    entG.drawCircle(h.x, h.y, hr);
                    entG.drawCircle(h.x + hr * 0.25, h.y - hr * 0.18, hr * 0.52);
                }
                else {
                    for (let k = 0; k < 8; k++) {
                        const a = k * Math.PI / 4 + now * 0.001;
                        entG.moveTo(h.x + Math.cos(a) * hr * 0.35, h.y + Math.sin(a) * hr * 0.35);
                        entG.lineTo(h.x + Math.cos(a) * hr, h.y + Math.sin(a) * hr);
                    }
                }
                entG.lineStyle(0);
                if (activeHazard) {
                    entG.beginFill(d.skyTheme.hazardColor, 0.12);
                    entG.drawCircle(h.x, h.y, h.r);
                    entG.endFill();
                }
                else if (warning) {
                    entG.beginFill(d.skyTheme.hazardColor, 0.06 * pulse);
                    entG.drawCircle(h.x, h.y, h.r);
                    entG.endFill();
                }
            }
            if (M.treasure) {
                const tr = M.treasure, r = tr.room;
                if (tr.active && !tr.got) {
                    const pulse = 0.65 + 0.35 * Math.sin(now * 0.006);
                    entG.lineStyle(3, d.skyTheme.hazardColor, 0.8);
                    entG.drawCircle(tr.x, tr.y, 22 + pulse * 5);
                    entG.lineStyle(0);
                    entG.beginFill(0xffd36a, 0.95);
                    entG.drawRoundedRect(tr.x - 14, tr.y - 10, 28, 22, 4);
                    entG.endFill();
                    entG.lineStyle(3, 0xffffff, 0.9);
                    entG.moveTo(tr.x - 14, tr.y - 2);
                    entG.lineTo(tr.x + 14, tr.y - 2);
                    entG.moveTo(tr.x, tr.y - 10);
                    entG.lineTo(tr.x, tr.y + 12);
                    entG.lineStyle(0);
                }
                else if (!tr.got) {
                    entG.lineStyle(2, d.skyTheme.hazardColor, 0.25 + 0.15 * Math.sin(now * 0.003));
                    entG.drawCircle(tr.x, tr.y, 9);
                    entG.lineStyle(0);
                }
            }
            for (const e of M.guards)
                drawEnemy(e, now);
            bossG.alpha = M.boss.kind === 'you' && mimic.hidden ? 0.12 : 1;
            if (M.boss.dead)
                bossG.visible = false;
            else if (cutNow())
                drawEntrance(cutNow(), now);
            else
                drawBoss(M.boss, now);
            if (M.boss.kind === 'you' && !M.boss.dead && M.boss.active)
                mimic.draw(entG);
            for (const p of M.shots) {
                entG.lineStyle({ width: 2.5, color: p.home ? 0xff7ad9 : 0xff6b6b, alpha: 0.95, ...ROUND });
                entG.drawCircle(p.x, p.y, p.home ? 12 : 10);
                entG.lineStyle(0);
                entG.beginFill(p.home ? 0xffd0f2 : 0xffb3b3, 0.9);
                entG.drawCircle(p.x, p.y, 3.5);
                entG.endFill();
            }
            for (const p of M.bubs) {
                if (p.flame) {
                    const a = Math.atan2(p.vy, p.vx), c = Math.cos(a), s = Math.sin(a);
                    const bolt = [28, -2, 4, -13, 7, -3, -26, -9, -4, 4, -8, 11, 28, -2];
                    const pts = [];
                    for (let i = 0; i < bolt.length; i += 2)
                        pts.push(p.x + bolt[i] * c - bolt[i + 1] * s, p.y + bolt[i] * s + bolt[i + 1] * c);
                    entG.lineStyle(3, 0xff8a2a, 0.95);
                    entG.beginFill(0xfff06a);
                    entG.drawPolygon(pts);
                    entG.endFill();
                    continue;
                }
                entG.lineStyle(p.big ? 4 : 2, p.pierce ? 0xffd36a : 0xcff6ff, 0.9);
                entG.drawCircle(p.x, p.y, p.r || 7);
            }
            drawToys(now);
            for (const f of M.fx) {
                const k = 1 - f.life / f.max;
                if (f.type === 'ring') {
                    entG.lineStyle(4 * (1 - k) + 1, f.col, 0.8 * (1 - k));
                    entG.drawCircle(f.x, f.y, f.r1 * k);
                }
                else if (f.type === 'wave') {
                    entG.lineStyle(10 * (1 - k) + 2, 0x9be8ff, 0.7 * (1 - k));
                    entG.drawCircle(f.x, f.y, f.r1 * k);
                    entG.lineStyle(4, 0xffffff, 0.5 * (1 - k));
                    entG.drawCircle(f.x, f.y, f.r1 * k * 0.92);
                }
                else if (f.type === 'bolt') {
                    const n = 9, dx = f.x1 - f.x0, dy = f.y1 - f.y0, len = Math.hypot(dx, dy) || 1, pts = [];
                    for (let i = 0; i <= n; i++) {
                        const j = i && i < n ? (Math.random() - 0.5) * 44 : 0;
                        pts.push({ x: f.x0 + dx * i / n - dy / len * j, y: f.y0 + dy * i / n + dx / len * j });
                    }
                    for (const [w, col, al] of [[16, 0xffe14d, 0.25], [7, 0xfff36a, 0.8], [2.5, 0xffffff, 1]]) {
                        entG.lineStyle(w, col, al * (1 - k));
                        entG.moveTo(f.x0, f.y0);
                        for (const p of pts)
                            entG.lineTo(p.x, p.y);
                    }
                    for (const i of [3, 6]) {
                        entG.lineStyle(2.5, 0xfff36a, 1 - k);
                        entG.moveTo(pts[i].x, pts[i].y);
                        const s = i === 3 ? 1 : -1;
                        entG.lineTo(pts[i].x + dx / len * 24 - dy / len * 30 * s, pts[i].y + dy / len * 24 + dx / len * 30 * s);
                    }
                    entG.lineStyle(3, 0xffffff, 1 - k);
                    for (let i = 0; i < 6; i++) {
                        const a = i * Math.PI / 3 + k * 3;
                        entG.moveTo(f.x1 + Math.cos(a) * 10, f.y1 + Math.sin(a) * 10);
                        entG.lineTo(f.x1 + Math.cos(a) * (22 + 20 * k), f.y1 + Math.sin(a) * (22 + 20 * k));
                    }
                }
            }
            entG.lineStyle(0);
        }
        function drawMap() {
            const c = M.cell, m = M.m, d = M.d, x = mapCtx;
            x.clearRect(0, 0, mapEl.width, mapEl.height);
            for (let ty = 0; ty < m.H; ty++)
                for (let tx = 0; tx < m.W; tx++) {
                    if (!M.seen[ty][tx])
                        continue;
                    x.fillStyle = m.g[ty][tx] === 1 ? '#' + d.wall.toString(16).padStart(6, '0') : 'rgba(223,246,255,0.22)';
                    x.fillRect(tx * c, ty * c, c, c);
                }
            const dot = (wx, wy, col, rr) => {
                const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
                if (!M.seen[ty] || !M.seen[ty][tx])
                    return;
                x.fillStyle = col;
                x.beginPath();
                x.arc(wx / T * c, wy / T * c, rr, 0, Math.PI * 2);
                x.fill();
            };
            dot(M.start.x, M.start.y, '#9be8ff', c * 0.5);
            if (M.orbOn)
                dot(M.orb.x, M.orb.y, '#ffffff', c * 0.6);
            if (M.mid)
                dot(M.mid.x, M.mid.y, '#7dff9e', c * 0.5);
            for (const p of M.hearts)
                if (!p.got)
                    dot(p.x, p.y, '#ff9bd2', c * 0.45);
            if (M.treasure && M.treasure.active && !M.treasure.got)
                dot(M.treasure.x, M.treasure.y, '#ffd36a', c * 0.65);
            if (M.boss.active && !M.boss.dead)
                dot(M.boss.x, M.boss.y, '#ff9d00', c * 0.9);
            for (const e of M.guards)
                dot(e.x, e.y, '#ff4a4a', c * 0.45);
            x.fillStyle = '#ffb36b';
            x.beginPath();
            x.arc(player.x / T * c, player.y / T * c, c * 0.55, 0, Math.PI * 2);
            x.fill();
        }
        let seenLevel = getLevel();
        function announcePowers() {
            const level = getLevel();
            const gated = Object.values(ABILITIES).filter(ab => ab.need);
            for (const ab of gated) {
                const open = level >= ab.level && save.cleared.includes(ab.need);
                if (open && ab.open === false)
                    showBanner('New power', ab.name, isTouch.matches ? '' : 'press ' + ab.key);
                ab.open = open;
            }
            if (level <= seenLevel) {
                seenLevel = level;
                return;
            }
            for (const ab of Object.values(ABILITIES))
                if (ab.level && !ab.need && ab.level > seenLevel && ab.level <= level)
                    showBanner(ab.majic ? 'Tide Majic' : 'New power', ab.name, isTouch.matches ? '' : 'press ' + ab.key);
            seenLevel = level;
        }
        // what the level-up powers need to know about the cave you are in
        const cave = {
            hit(x, y, r, dmg, already) {
                if (!M)
                    return false;
                let struck = false;
                for (const t of targets())
                    if (!already.has(t) && Math.hypot(t.x - x, t.y - y) < t.r + r) {
                        already.add(t);
                        strike(t, dmg);
                        struck = true;
                    }
                return struck;
            },
            nearest: (x, y, range) => M ? nearest(range, { x, y }) : null,
            wall: (x, y) => isWall(Math.floor(x / T), Math.floor(y / T)),
            shielded: () => shieldT > 0,
            power: () => strMul(),
            // nothing nearby can attack for a while. a stunned boss or guardian just sits there
            disarm(x, y, range, frames) {
                if (!M)
                    return;
                M.shots.length = 0;
                for (const e of M.guards)
                    if (Math.hypot(e.x - x, e.y - y) < range)
                        e.stun = Math.max(e.stun || 0, frames);
                for (const h of M.hazards)
                    if (Math.hypot(h.x - x, h.y - y) < range)
                        h.hitCd = Math.max(h.hitCd, frames);
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - x, b.y - y) < range + b.r) {
                    b.stun = Math.max(b.stun || 0, frames);
                    b.state = 'rest';
                    b.t = 60;
                }
            },
            // who is seeing stars right now
            dizzy: () => !M ? [] : [...M.guards, ...(M.boss.active && !M.boss.dead ? [M.boss] : [])].filter(e => e.stun > 0).map(e => ({ x: e.x, y: e.y - e.r - 14 })),
            cleared: (id) => save.cleared.includes(id),
            owns: (id) => ownCaves().includes(id),
            seaCleared,
            // wipes guards and shots nearby, and takes a third off a boss
            protect(frames) { invuln = Math.max(invuln, frames); },
            stun(x, y, r, frames) {
                if (M)
                    for (const e of M.guards)
                        if (Math.hypot(e.x - x, e.y - y) < r)
                            e.stun = frames;
            },
            ultima(x, y, range, part, heal) {
                if (!M)
                    return;
                M.shots.length = 0;
                if (heal) {
                    M.php = maxHp();
                    caveHud._key = null;
                }
                for (let k = M.guards.length - 1; k >= 0; k--)
                    if (Math.hypot(M.guards[k].x - x, M.guards[k].y - y) < range)
                        hurtGuard(k, 5000);
                for (const e of M.guards)
                    e.stun = 240;
                const b = M.boss;
                if (b.active && !b.dead && Math.hypot(b.x - x, b.y - y) < range) {
                    breakShield(b, x, y);
                    b.hp -= b.max * Math.min(part, M.d.finalBoss ? 0.12 : b.legend || b.elite ? 0.2 : part);
                    b.hit = 12;
                    if (b.hp <= 0)
                        killBoss();
                }
            },
            // the laser goes through walls, armour and boss shields
            laser(x, y, a, len, dmg) {
                if (!M)
                    return;
                const ux = Math.cos(a), uy = Math.sin(a);
                const inBeam = (p, r) => { const dx = p.x - x, dy = p.y - y, along = dx * ux + dy * uy; return along > 0 && along < len && Math.abs(dx * uy - dy * ux) < r + 80; };
                M.shots = M.shots.filter(s => !inBeam(s, 8));
                for (let k = M.guards.length - 1; k >= 0; k--)
                    if (inBeam(M.guards[k], M.guards[k].r))
                        hurtGuard(k, dmg);
                const b = M.boss;
                if (b.active && !b.dead && inBeam(b, b.r)) {
                    breakShield(b, x, y);
                    b.hp -= dmg * strMul();
                    b.hit = 6;
                    if (b.hp <= 0)
                        killBoss();
                }
            }
        };
        let owned = null;
        const waiting = [];
        const preview = (id) => showOff(id && ABILITIES[id] ? id : 'shield');
        const majicIds = () => Object.keys(ABILITIES).filter(id => ABILITIES[id].majic);
        function carriers() {
            if (!active || !M)
                return;
            const now = performance.now();
            for (const e of M.guards) {
                if (!e.majic || Math.hypot(e.x - player.x, e.y - player.y) > 520)
                    continue;
                if (!e.castAt) {
                    e.castAt = now + 1500;
                    continue;
                }
                if (now < e.castAt || (e.stun || 0) > 0)
                    continue;
                e.castAt = now + 2400;
                const a = Math.atan2(player.y - e.y, player.x - e.x), id = e.majic;
                const cast = (angle, speed, home) => shoot(e.x, e.y, angle, speed, home ? { home: true, life: 220 } : undefined);
                if (id === 'missiles')
                    for (let i = -2; i <= 2; i++)
                        cast(a + i * 0.5, 2.8, true);
                else if (id === 'breath' || id === 'sword')
                    for (let i = -3; i <= 3; i++)
                        cast(a + i * 0.09, id === 'sword' ? 6 : 4.4);
                else
                    for (let i = 0; i < 12; i++)
                        cast(i * Math.PI / 6, 3.2);
                popText('It used ' + ABILITIES[id].name, 'flip');
            }
        }
        const GIMMICKS = [
            { id: 'current', text: 'Rushing Current: the water drags you around' },
            { id: 'dark', text: 'Lights Out: you can only see what is close' },
            { id: 'volatile', text: 'Volatile: enemies burst into shots when beaten' },
            { id: 'armor', text: 'Armoured: enemies are much tougher' },
        ];
        const gimmickTag = document.createElement('div'), shade = document.createElement('div');
        gimmickTag.id = 'gimmick-tag';
        shade.id = 'gimmick-dark';
        document.body.append(shade, gimmickTag);
        function gimmick() {
            const run = active && M ? M : null;
            gimmickTag.hidden = !run?.twist;
            shade.hidden = run?.twist !== 'dark';
            if (run?.twist === 'current') {
                const a = Math.floor(performance.now() / 4000) * 2.4;
                player.vx += Math.cos(a) * 0.2;
                player.vy += Math.sin(a) * 0.2;
            }
            if (run?.twist === 'volatile') {
                const alive = new Set(M.guards);
                for (const e of run.twistAlive)
                    if (!alive.has(e))
                        for (let i = 0; i < 6; i++)
                            shoot(e.x, e.y, i * Math.PI / 3, 2.6);
                run.twistAlive = alive;
            }
        }
        function watchAbilities() {
            if (devRoom)
                return; // borrowed powers, not new ones
            const now = Object.keys(ABILITIES).filter(id => !ABILITIES[id].pvp && has(id)); // Bubble Shot comes and goes, it is never "new"
            const fresh = owned ? now.filter(id => !owned.has(id)) : [];
            owned = new Set(now);
            // a cave often hands out two or three at once: each gets its turn
            if (fresh.length > 5)
                celebrate(fresh.map(id => ABILITIES[id]));
            else
                waiting.push(...fresh);
            if (!scene && waiting.length && isStarted())
                showOff(waiting.shift());
        }
        // one new ability: black bars, a tilted close-up, and you trying it out
        const sceneEl = document.createElement('div');
        sceneEl.id = 'ability-scene';
        sceneEl.hidden = true;
        sceneEl.innerHTML = '<div class="words"><small>New ability</small><b></b><button type="button">Continue</button></div>';
        const goOn = sceneEl.querySelector('button');
        document.body.appendChild(sceneEl);
        function endScene() {
            if (!scene)
                return;
            scene.timers.forEach(t => clearTimeout(t));
            // trying it out mustn't leave you transformed
            save.form = scene.form;
            save.glow = scene.glow;
            persist();
            scene = null;
            sceneEl.hidden = true;
            document.body.classList.remove('cutting', 'closeup');
        }
        function tryOut(id) {
            if (!scene)
                return;
            invuln = Math.max(invuln, 240);
            CD[id] = 0;
            jammed = 0;
            if (id === 'dash')
                dashCd = 0;
            if (id === 'shield')
                shieldCd = shieldT = 0;
            // cave powers get a show in open water too
            if (ABILITIES[id].caveOnly && !(active && M)) {
                burstBubbles(player.x, player.y, 40);
                playBlip();
            }
            else
                activate(id);
        }
        function showOff(id) {
            endScene();
            scene = { timers: [], form: save.form, glow: save.glow, id };
            sceneEl.querySelector('b').textContent = ABILITIES[id].name;
            sceneEl.hidden = false;
            document.body.classList.add('cutting', 'closeup');
            invuln = Math.max(invuln, 300);
            // keeps showing it off until you press Continue
            const once = id === 'shapeshift' || id === 'glow' || id === 'warp';
            scene.timers.push(window.setTimeout(() => tryOut(id), 800));
            if (!once)
                scene.timers.push(window.setInterval(() => tryOut(id), 1300));
            goOn.hidden = true; // a short beat, so a shot already being pressed doesn't skip it
            scene.timers.push(window.setTimeout(() => { goOn.hidden = false; }, 1200));
        }
        function carryOn() {
            if (!scene || goOn.hidden)
                return;
            endScene();
            const next = waiting.shift();
            if (next)
                showOff(next);
        }
        goOn.addEventListener('click', carryOn);
        window.addEventListener('keydown', e => { if (scene && e.key === 'Enter' && !e.repeat) {
            e.preventDefault();
            carryOn();
        } });
        function celebrate(list) {
            document.getElementById('unlock-fx')?.remove();
            const el = document.createElement('div');
            el.id = 'unlock-fx';
            const many = list.length > 1;
            el.innerHTML = '<i class="rays"></i><i class="wave"></i><i class="wave two"></i><div class="card"><small></small><b></b><span></span></div>';
            el.querySelector('small').textContent = many ? 'New abilities' : 'New ability';
            el.querySelector('b').textContent = many ? list.length + ' unlocked' : list[0].name;
            el.querySelector('span').textContent = many ? list.slice(0, 4).map(a => a.name).join(' \u00B7 ') + (list.length > 4 ? '\u2026' : '') : 'Press ' + list[0].key.toUpperCase();
            for (let n = 0; n < 26; n++) {
                const dot = document.createElement('em'), a = n * Math.PI * 2 / 26, d = 120 + (n % 4) * 55, size = 6 + (n % 3) * 6;
                dot.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;width:${size}px;height:${size}px;animation-delay:${(n % 5) * 0.06}s`;
                el.appendChild(dot);
            }
            document.body.appendChild(el);
            playBlip();
            setTimeout(() => el.remove(), 3000);
        }
        function update(dt) {
            watchAbilities();
            carriers();
            gimmick();
            const now = performance.now();
            announcePowers();
            if (dashT > 0)
                dashT -= dt;
            if (jammed > 0)
                jammed -= dt;
            if (dashCd > 0)
                dashCd -= dt;
            if (shieldT > 0)
                shieldT -= dt;
            if (shieldCd > 0)
                shieldCd -= dt;
            if (formCd > 0)
                formCd -= dt;
            if (invuln > 0)
                invuln -= dt;
            if (enterCd > 0)
                enterCd -= dt;
            const wasGhost = TM.ghost > 0;
            for (const id of TIMED) {
                if (TM[id] > 0)
                    TM[id] -= dt;
                if (CD[id] > 0)
                    CD[id] -= dt;
            }
            if (wasGhost && TM.ghost <= 0 && active && M)
                unstick();
            updateUpgradeOffer(dt);
            refreshBar();
            drawAura(now);
            updateCompass();
            if (!isStarted() && !active) {
                caveG.clear();
                return;
            }
            if (active)
                updateDungeon(dt, now);
            else {
                drawEntrances(now);
                if (!diving)
                    checkEnter();
            }
            if (diving)
                stepDive(dt);
            if (!active && TM.beam > 0) {
                const a = ctx.aim(player.displayAngle);
                drawBeam(caveG, a, now);
                if (Math.floor(TM.beam / 10) !== Math.floor((TM.beam + dt) / 10))
                    ctx.seaBeam(a, BEAM_LEN, 5);
            }
        }
        function speedMul() { return look().speed * (TM.surge > 0 ? 2.6 : dashT > 0 ? 2.4 : 1); }
        function gravityMul() { return (has('wings') && keys.space) ? 0.2 : 1; }
        function levelBonus() { return look().level; }
        function eatMul() { return TM.magnet > 0 ? 1.7 : 1; }
        function depth() { return M && !M.dev ? Math.round(baseY(M.d) / 8) : 0; }
        function command(args) {
            const sub = (args[0] || 'list').toLowerCase();
            if (diving && sub !== 'list')
                stopDive();
            if (sub === 'devroom') {
                if (devRoom) {
                    exitDungeon();
                    return [['Left the developer room.', 'ok']];
                }
                enterDevRoom();
                return [['Welcome to the developer room.', 'ok']];
            }
            if (sub === 'exit') {
                if (!active)
                    return [['Not inside a cave.', 'err']];
                exitDungeon();
                return [['Left the cave.', 'ok']];
            }
            if (sub === 'reset') {
                save.cleared = [];
                save.majic = [];
                save.temp = [];
                save.won = [];
                save.form = 'fish';
                save.glow = false;
                persist();
                TIMED.forEach(id => { TM[id] = 0; CD[id] = 0; });
                return [['Cave progress and abilities reset.', 'ok']];
            }
            if (sub === 'unlock') {
                save.temp = [];
                save.won = [];
                save.cleared = DUNGEONS.map(d => d.id).filter(n => n <= SEA_CAVES);
                persist();
                return [['All abilities unlocked.', 'ok']];
            }
            if (sub === 'unlockall') {
                save.majic = majicIds();
                save.temp = [];
                save.won = [];
                save.cleared = DUNGEONS.map(d => d.id);
                persist();
                return [];
            }
            if (sub === 'unstick') {
                unstick();
                return [];
            }
            if (sub === 'upgrades') {
                return [[`Upgrades: ${save.up.hearts}/${UP_CAP.hearts} hearts (${maxHp()} total), ${save.up.rate}/${UP_CAP.rate} bubble rate (${Math.round(rateMul() * 100)}%), ${save.up.str}/${UP_CAP.str} strength (${Math.round(strMul() * 100)}%). ${upOwed()} pick(s) waiting. One pick every 3 levels.`, 'info']];
            }
            if (sub === 'ready') {
                TIMED.forEach(id => { CD[id] = 0; });
                dashCd = shieldCd = 0;
                return [['All ability cooldowns refreshed.', 'ok']];
            }
            const n = parseInt(sub, 10);
            if (n >= 1 && n <= DUNGEONS.length) {
                if (active)
                    exitDungeon();
                const d = DUNGEONS[n - 1];
                const p = exitPos(d, 260);
                player.x = p.x;
                player.y = p.y;
                player.vx = player.vy = 0;
                enterCd = 120;
                return [[`Teleported beside ${d.name}.`, 'ok']];
            }
            const lines = [['Caves in order (/dungeon <1-35> teleports, exit, reset, unlock, ready, upgrades):', 'info']];
            for (const d of DUNGEONS) {
                const ab = ABILITIES[d.ability], dx = d.x - player.x;
                const dir = Math.abs(dx) < 100 ? 'right here' : (dx > 0 ? 'east ' : 'west ') + Math.round(Math.abs(dx) / 8) + ' m';
                const where = placeOf(d);
                lines.push([`${d.id}. ${d.legend ? '✦ ' : ''}${d.name} [${regionOf(d)}]: ${dir}, ${where}. Boss: ${d.boss.name}. ${save.cleared.includes(d.id) ? '[cleared] ' : ''}${ab ? `-> ${ab.name} (${ab.key})` : ''}`, 'info']);
            }
            return lines;
        }
        return {
            get active() { return active; },
            get _state() { return M; },
            get menuOpen() { return menuOpen; },
            resetUpgrades,
            cave, activate, update, updatePlayer, handleKey, fire, look, speedMul, gravityMul, levelBonus, eatMul, depth, command, DUNGEONS, party, ownCaves, hearts: () => active && M ? [M.php, maxHp()] : [maxHp(), maxHp()], get showing() { return !!scene; }, focus, bossRoom, preview, coState, coApply, coId
        };
    };
})(window);
