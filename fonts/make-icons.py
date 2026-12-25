#!/usr/bin/env python3
"""Makes fonts/icons.woff2: the site's own little icons, drawn wherever the code has one of the emoji below.
You only need this to add or change an icon:
  1. pip install fonttools brotli
  2. get the Phosphor icons (MIT license):  npm pack @phosphor-icons/core  and unpack it
  3. in this folder:  python3 make-icons.py path/to/package/assets icons.woff2
Then put the new emoji in look.css too (the unicode-range of "Site Icons"); this prints the line to paste.
"""
import os, re, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.colorLib.builder import buildCOLR, buildCPAL

# emoji: icon name (from Phosphor's "fill" set; "b:" = the "bold" set; "own:" = drawn below)
ICONS = '''
⚙ gear-six|🌙 moon|☀ sun|🌓 circle-half|🌗 circle-half|🔎 b:magnifying-glass|🔍 b:magnifying-glass|🏠 house|📱 device-mobile|📲 own:install
🔊 speaker-high|🔇 speaker-x|🔗 b:link|📤 share-fat|📥 b:tray-arrow-down|⬇ b:download-simple|⬆ b:upload-simple|🗑 trash|✏ pencil-simple|📋 clipboard-text
➕ b:plus|➖ b:minus|✖ b:x|➗ b:divide|✕ b:x|✗ b:x|✓ b:check|✅ check-circle|❌ x-circle|🛑 hand-palm|✋ hand-palm
↺ b:arrow-counter-clockwise|↻ b:arrow-clockwise|🔄 b:arrows-clockwise|🔁 b:repeat|↶ b:arrow-u-up-left|↩ b:arrow-u-up-left|⇄ b:arrows-left-right|⇅ b:arrows-down-up|⇋ b:arrows-left-right|↔ b:arrows-left-right
← b:arrow-left|→ b:arrow-right|↑ b:arrow-up|↓ b:arrow-down|↗ b:arrow-up-right|↘ b:arrow-down-right|↙ b:arrow-down-left|↖ b:arrow-up-left|⬅ b:arrow-left|➡ b:arrow-right
▶ play|◀ own:playback|⏸ pause|⏹ stop|⏭ skip-forward|⏮ skip-back|⏩ fast-forward|⏯ play-pause|▲ caret-up|▼ caret-down|▾ caret-down|▸ caret-right|⛶ b:corners-out
🏆 trophy|🏅 medal|🎖 medal-military|🎯 b:crosshair|🔥 fire|📊 chart-bar|📈 b:chart-line-up|📚 books|📖 book-open|📘 book-bookmark|📝 note-pencil|📄 file-text|📂 folder-open|💾 floppy-disk|📌 push-pin|📍 map-pin
📅 calendar-dots|🗓 calendar-dots|🕒 clock|🕘 b:clock-counter-clockwise|⏱ timer|⏳ hourglass-medium|🎲 dice-five|🎮 game-controller|🕹 joystick|🧩 puzzle-piece|🎨 palette|🖼 image|🖨 printer|🔀 b:shuffle
🔒 lock-simple|🔐 lock-key|👁 eye|🙈 eye-slash|👀 eyes|💡 lightbulb|⚡ lightning|⚠ warning|❓ question|💬 chat-circle|🌐 b:globe|🌍 globe-hemisphere-east|🗺 map-trifold|📡 broadcast|📰 newspaper|📺 television-simple|💻 laptop|🖥 desktop
🎵 music-notes|♪ music-note|🎧 headphones|⭐ star|★ star|🌟 star|✨ sparkle|👋 hand-waving|👍 thumbs-up|👥 users|🧑 user|👆 hand-tap|👉 hand-pointing|❤ heart|♥ heart|💔 heart-break
🛡 shield|⚔ sword|💥 own:boom|💣 bomb|🧘 person-simple-tai-chi|🎄 tree-evergreen|❄ b:snowflake|🧪 flask|🧰 toolbox|🔧 wrench|🛠 wrench|🔨 hammer|🔩 nut|🧱 wall|⌨ keyboard|🔤 b:text-aa|🔢 b:hash|⌫ backspace
☢ radioactive|☣ biohazard|🛰 own:satellite|🪐 planet|🚀 rocket-launch|🎈 balloon|🐍 own:snake|👑 crown|🧠 brain|🤖 robot|🤝 handshake|🎓 graduation-cap|📐 ruler|📏 ruler|🧮 calculator|🏁 flag-checkered|💤 moon-stars|🎡 spinner-ball|⚓ anchor|🧭 compass|📴 b:wifi-slash|👁 eye|📻 radio|🏷 tag|🃏 cards|✍ pen-nib|🩹 bandaids|💀 skull|☠ skull|⚖ scales|🔬 microscope|🎭 mask-happy|🩺 stethoscope|🏛 bank|🏭 factory|💱 b:currency-circle-dollar|🪙 coins|📦 package|⛽ gas-pump|💿 vinyl-record|💫 shooting-star|🪖 own:tank|🛞 tire
🌧 cloud-rain|🌦 cloud-rain|🌤 cloud-sun|⛅ cloud-sun|☁ cloud|🌨 cloud-snow|⛈ cloud-lightning|🌫 cloud-fog|🌡 thermometer-simple|💧 drop|💨 b:wind|🌬 b:wind|🌊 b:waves|🌀 b:spiral|🏔 mountains|⛰ mountains
🎉 confetti|🙂 smiley|😊 smiley|😅 smiley-nervous|😮 smiley-nervous|😵 smiley-x-eyes|😕 smiley-sad|🤔 smiley-meh|😡 smiley-angry|😈 smiley-angry|👏 hands-clapping|💪 barbell|👻 ghost|👽 alien|😷 face-mask
✈ airplane|🛸 flying-saucer|🪂 parachute|🕶 sunglasses|🦠 bug|🌴 tree-palm|🏖 island|🏰 castle-turret|🦖 own:dino|🐉 own:dragon|🕳 own:hole|⛓ b:link|🧷 own:wire|🦶 footprints|🥾 boot|🧗 mountains|🐕 dog|✂ scissors|🧨 bomb|🔫 b:crosshair|🔴 circle|🟢 circle|⚫ circle|⚪ b:circle|🌑 circle
🌋 own:volcano|🐢 own:turtle|🚜 tractor|🧊 b:snowflake|🏜 cactus|🌅 sun-horizon|🌆 city|🌱 plant|🌿 leaf|⚛ atom|🫀 heartbeat|🚩 flag|💎 sketch-logo|🥇 medal|🥈 medal|🥉 medal|🔮 magic-wand|🏮 own:lantern|👟 sneaker|🧲 magnet|🎁 gift|🍖 hamburger|📳 vibrate|☰ b:list|▦ squares-four|🥧 chart-pie-slice|💯 b:percent|🟰 b:equals|🔲 b:bounding-box
🚗 car-profile|🚙 jeep|🚌 bus|🚚 truck|🚛 truck-trailer|🚂 train|🚃 train-regional|🚄 train-simple|🚁 drone|🚢 boat|⛵ sailboat|🚲 bicycle|🏍 motorcycle|🚧 barricade|🛣 road-horizon|🚦 traffic-signal|🚑 ambulance|🚒 fire-truck|🚓 police-car|🚕 taxi|🚐 van|🛩 airplane-tilt|🏢 building-office|🏥 hospital|🏪 storefront|🏘 house-line|🏗 crane|🌉 bridge|🏙 buildings|🏫 chalkboard-teacher
⛺ tent|🎒 backpack|🔌 plug|🔋 battery-full|🪫 battery-low|🔦 flashlight|🌳 tree|🌲 tree-evergreen|🌵 cactus|🌾 grains|🌻 flower|🐟 fish|🐦 bird|🦋 butterfly|🐮 cow|🐾 paw-print|🐜 bug-beetle|🥕 carrot|🥚 egg|☕ coffee|🍞 bread|🧀 cheese|🪓 axe|⛏ shovel|🪜 ladder|🧯 fire-extinguisher|🪣 paint-bucket|🖌 paint-brush|🧽 eraser|💉 syringe
🧬 dna|🦴 bone|💰 money-wavy|💵 money|💳 credit-card|🛒 shopping-cart|🪛 screwdriver|🦺 hard-hat|👷 hard-hat|🥽 goggles|📷 camera|📸 camera|🎥 video-camera|🎞 film-strip|🎤 microphone|🎹 piano-keys|🎚 sliders-horizontal|🎛 faders|🥁 metronome|🎳 bowling-ball|🏓 ping-pong|🏃 person-simple-run|🎿 person-simple-ski|📁 folder|🔖 bookmark-simple|🔔 bell|🔕 bell-slash|📞 phone|🔑 key|🚪 door-open
🛏 bed|🪑 chair|👤 user|🧍 person|⏰ alarm|🧳 suitcase|📣 megaphone|⬡ hexagon|⬢ hexagon|♾ b:infinity|🔺 triangle|🔷 diamond|🧿 disc|💠 cube|🗃 stack|🔭 binoculars|🪄 magic-wand|🎀 seal|🩻 skull|🌠 shooting-star|🌌 planet|🕯 flame|🗼 lighthouse|🪤 grid-four|🐙 virus|🐞 bug|🐣 egg-crack|🐔 bird|☂ umbrella|⛄ snowflake
♟ own:p|♜ own:r|♝ own:b|♞ own:n|♛ own:q|♚ own:k
'''
# our own drawings, on the same 256 × 256 square
OWN = {
  'install': 'M176 16H80a24 24 0 0 0-24 24v176a24 24 0 0 0 24 24h96a24 24 0 0 0 24-24V40a24 24 0 0 0-24-24ZM133.700 173.700a8 8 0 0 1-11.400 0l-32-32A8 8 0 0 1 96 128h20V80a12 12 0 0 1 24 0v48h20a8 8 0 0 1 5.700 13.700Z',
  'playback': 'M16 128a15.700 15.700 0 0 0 7.600 13.500l144.200 88.200A16 16 0 0 0 192 216.200V39.800a16 16 0 0 0-24.200-13.500L23.600 114.500A15.700 15.700 0 0 0 16 128Z',
  'boom': 'M128 10l24 52 44-34-6 56 58-4-38 44 40 32-54 6 14 58-50-28-16 54-28-48-48 36 8-56-58 2 40-40L18 104l56-8-12-56 48 28Z',
  'satellite': 'M168 24a16 16 0 0 1 22 0l42 42a16 16 0 0 1 0 22l-40 40a16 16 0 0 1-22 0l-6-6-10 10 14 14a16 16 0 0 1 0 22l-28 28a16 16 0 0 1-22 0L62 140a16 16 0 0 1 0-22l28-28a16 16 0 0 1 22 0l14 14 10-10-6-6a16 16 0 0 1 0-22ZM24 160a12 12 0 0 1 24 0 48 48 0 0 0 48 48 12 12 0 0 1 0 24 72 72 0 0 1-72-72Z',
  'snake': 'M190 24a42 42 0 0 1 42 42v6a16 16 0 0 1-16 16h-26a14 14 0 0 0 0 0H88a14 14 0 0 0 0 28h76a46 46 0 0 1 0 92H40a16 16 0 0 1 0-32h124a14 14 0 0 0 0-28H88a46 46 0 0 1 0-92h60a42 42 0 0 1 42-32ZM196 52a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z',
  'tank': 'M92 56h64a16 16 0 0 1 15 10h69a10 10 0 0 1 0 20h-68v18h24a36 36 0 0 1 34 24H26a36 36 0 0 1 34-24h12V76a20 20 0 0 1 20-20ZM44 140h168a32 32 0 0 1 0 64H44a32 32 0 0 1 0-64ZM56 160a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM104 160a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM152 160a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM200 160a12 12 0 1 0 0 24 12 12 0 0 0 0-24Z',
  'dino': 'M128 118c30 0 58 30 58 64 0 30-24 46-58 46s-58-16-58-46c0-34 28-64 58-64ZM128 12c14 22 22 44 22 64s-8 34-22 34-22-14-22-34 8-42 22-64ZM30 56c22 12 40 28 48 46s4 34-8 40-28-4-36-22-10-40-4-64ZM226 56c6 24 4 46-4 64s-24 28-36 22-16-22-8-40 26-34 48-46Z',
  'dragon': 'M236 18c4 40-8 66-34 82l30 14-18 14 26 22-22 10 22 28-24 6 14 46H108c8-16 12-30 10-46H66a24 24 0 0 1-23-17l72-7a7 7 0 0 0 0-14l-88-3a13 13 0 0 1-12-15c4-20 16-30 32-32l12-15 14 12 34-11c8-22 24-36 48-42 28-7 62-10 81-32ZM150 92a11 11 0 1 0 0 22 11 11 0 0 0 0-22Z',
  'hole': 'M128 68c64 0 112 27 112 62s-48 62-112 62S16 165 16 130s48-62 112-62ZM128 92c-52 0-88 18-88 38 0 6 4 12 10 17 16-12 44-20 78-20s62 8 78 20c6-5 10-11 10-17 0-20-36-38-88-38Z',
  'wire': 'M12 116h50L42 92a12 12 0 0 1 18-16l20 24 20-24a12 12 0 0 1 18 16l-20 24h60l-20-24a12 12 0 0 1 18-16l20 24 20-24a12 12 0 0 1 18 16l-20 24h50a12 12 0 0 1 0 24h-50l20 24a12 12 0 0 1-18 16l-20-24-20 24a12 12 0 0 1-18-16l20-24H98l20 24a12 12 0 0 1-18 16l-20-24-20 24a12 12 0 0 1-18-16l20-24H12a12 12 0 0 1 0-24Z',
  'volcano': 'M88 104l18 22 22-18 22 18 18-22 66 102a16 16 0 0 1-13 24H35a16 16 0 0 1-13-24ZM128 14a13 13 0 0 1 13 13v44a13 13 0 0 1-26 0V27a13 13 0 0 1 13-13ZM74 32a13 13 0 0 1 18 4l18 30a13 13 0 0 1-22 13L70 50a13 13 0 0 1 4-18ZM182 32a13 13 0 0 1 4 18l-18 29a13 13 0 0 1-22-13l18-30a13 13 0 0 1 18-4Z',
  'turtle': 'M20 160a76 76 0 0 1 152 0ZM196 98a34 34 0 0 1 34 34c0 24-16 44-42 44H34l-20 8a7 7 0 0 1-8-11l6-13h152v-28a34 34 0 0 1 32-34ZM204 116a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM44 184h36v18a12 12 0 0 1-12 12H56a12 12 0 0 1-12-12ZM124 184h36v18a12 12 0 0 1-12 12h-12a12 12 0 0 1-12-12Z',
  'lantern': 'M128 12a48 48 0 0 1 48 48v4h10a12 12 0 0 1 0 24H70a12 12 0 0 1 0-24h10v-4a48 48 0 0 1 48-48ZM128 36a24 24 0 0 0-24 24v4h48v-4a24 24 0 0 0-24-24ZM76 100h104l12 104H64ZM128 122c-14 18-22 28-22 40a22 22 0 0 0 44 0c0-12-8-22-22-40ZM62 216h132a12 12 0 0 1 0 24H62a12 12 0 0 1 0-24Z',
}
PIECES = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon-pieces.tsv')   # the site's own chess pieces: letter, tab, path (100 × 100)
SIZE, MIDDLE = 1.18, 350          # how big an icon is next to the letters (em), and the height its middle sits on (half of Rubik's capitals)
UP, DOWN = 935, -250              # the same line height as Rubik, so an icon never pushes lines apart

def main(assets, out):
    pieces = dict(l.rstrip('\n').split('\t') for l in open(PIECES))
    glyphs, cmap, widths, names = {}, {}, {}, {}
    def draw(name, paths, box):
        k = SIZE * 1000 / box; pen = TTGlyphPen(None); q = Cu2QuPen(pen, 1.0, reverse_direction=False)
        t = TransformPen(q, (k, 0, 0, -k, 0, MIDDLE + SIZE * 500))
        for d in paths: parse_path(d, t)
        glyphs[name] = pen.glyph(); widths[name] = (round(SIZE * 1000), 0)
    order = ['.notdef', 'space']
    for n in order: glyphs[n] = TTGlyphPen(None).glyph(); widths[n] = (300, 0)
    for item in re.split(r'[|\n]', ICONS.strip()):
        if not item.strip(): continue
        char, icon = item.strip().split(' '); cp = ord(char)
        gname = 'i_' + re.sub(r'\W', '_', icon)
        if gname not in glyphs:
            if icon.startswith('own:'):
                n = icon[4:]
                if n in OWN: draw(gname, [OWN[n]], 256)
                elif n in pieces: draw(gname, [pieces[n]], 100)
                else: print('skipped', char, icon); continue
            else:
                w, n = ('bold', icon[2:]) if icon.startswith('b:') else ('fill', icon)
                svg = open(f'{assets}/{w}/{n}-{w}.svg').read()
                draw(gname, re.findall(r'\sd="([^"]+)"', svg), 256)
            order.append(gname)
        cmap[cp] = gname
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    g = fb.font['glyf']; fb.setupHorizontalMetrics({n: (w, g[n].xMin if hasattr(g[n], 'xMin') else 0) for n, (w, _) in widths.items()})
    fb.setupHorizontalHeader(ascent=UP, descent=DOWN); fb.setupNameTable({'familyName': 'Site Icons', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=UP, sTypoDescender=DOWN, usWinAscent=UP, usWinDescent=-DOWN, sCapHeight=700, sxHeight=520); fb.setupPost(keepGlyphNames=False)
    # every icon is also a "color" glyph painted in the text's own color: browsers that insist on color for emoji then use it too
    fb.font['COLR'] = buildCOLR({n: [(n, 0xFFFF)] for n in order[2:]}, version=0); fb.font['CPAL'] = buildCPAL([[(0, 0, 0, 1)]])
    fb.font.flavor = 'woff2'; fb.save(out)
    cps = sorted(cmap); runs = []
    for c in cps:
        if runs and c == runs[-1][1] + 1: runs[-1][1] = c
        else: runs.append([c, c])
    print(len(order) - 2, 'icons for', len(cmap), 'emoji'); print('unicode-range: ' + ', '.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in runs) + ';')
main(*[a for a in sys.argv[1:3]])
