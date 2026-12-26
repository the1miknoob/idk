'use strict';
// Mistakes in plain words: what's wrong and what to try. `like this` turns into code on the page.
const Words = (() => {
  const OTHER = { print: 'say', printf: 'say', log: 'console.log', forward: 'move', go: 'move', walk: 'move', step: 'move', left: 'turnLeft', right: 'turnRight', pick: 'take', grab: 'take', collect: 'take', get: 'take', put: 'place', build: 'place', color: 'paint', speak: 'say', True: 'true', False: 'false', None: 'null', elif: 'else if' };
  function far(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; }
  /** The name somebody most likely meant. */
  function near(w, names = []) { const low = w.toLowerCase(); let best = '', bd = Math.min(3, 1 + w.length / 3); for (const n of names) { const d = n.toLowerCase() === low ? .1 : far(low, n.toLowerCase()); if (d < bd) { bd = d; best = n; } } return best || (names.includes(OTHER[w]) ? OTHER[w] : ''); }
  const WHY = {
    wall: ['Bonk! There’s a wall in front of Bix.', 'One step too many, or a turn is missing? Go through it with one finger on the map.'],
    water: ['Splash! There’s nothing to stand on there.', 'Look at the last step before the splash. Should Bix turn or stop there?'],
    nogem: ['There’s no gem on this tile.', 'Bix can only take a gem while standing right on it.'],
    noplace: ['A plank only fits on an empty place in front of Bix.', 'Walk up to the gap first, then place the plank.'],
  };
  const MISS = {
    flag: () => ['The program is over, but Bix isn’t on the flag.', 'How many steps are still missing? Or did Bix walk past it?'],
    gems: n => [n === 1 ? 'One gem is still lying there.' : `${n} gems are still lying there.`, 'Bix has to stand on a gem and then take it.'],
    paint: n => [n === 1 ? 'One tile doesn’t have the right color yet.' : `${n} tiles don’t have the right color yet.`, 'The dashed tiles show which color goes where.'],
    paintwrong: n => [n === 1 ? 'One tile got color that shouldn’t have any.' : `${n} tiles got color that shouldn’t have any.`, 'Only paint the dashed tiles.'],
    say: (n, m) => [m.said.length ? `Bix said “${m.said.slice(-3).join(', ')}”, but the right answer is “${m.want.join(', ')}”.` : `Bix hasn’t said anything yet. The right answer here is “${m.want.join(', ')}”.`, 'Step through it slowly and watch the numbers in the corner.'],
    print: (n, m) => [m.said.length ? `Your program wrote “${m.said.slice(-3).join(', ')}”, but it should be “${m.want.join(', ')}”.` : `Nothing was written yet. It should be “${m.want.join(', ')}”.`, 'Write the answer with `print( … )`.'],
    picture: (n, m) => [`Your picture is ${m.like}% like the goal.`, 'Compare it with the goal picture: which shape is missing, too big or in the wrong place?'],
    live: (n, m) => [m.text, m.tip || 'Try it yourself: press Run and play.'],
  };
  const part = (d, src) => d.s === undefined ? '' : src.slice(d.s, d.e).slice(0, 40);
  const TEXT = {
    comment: () => ['This note starts with `/*` but never ends.', 'Put `*/` where the note is over.'],
    numname: d => [`\`${d.word}\` starts with a number. Names can’t do that.`, 'Put a letter first, for example `x2`.'],
    quote: d => [`This text starts with ${d.q} but it never ends: \`${d.start}\``, `Put another ${d.q} at the end of the text.`],
    curly: d => [`JavaScript doesn’t know the curly quote ${d.c}`, "Use the straight ones: `'` or `\"`."],
    char: d => [`JavaScript doesn’t know the sign ${d.c} here.`, d.c === '&' ? 'For “and” write `&&`.' : d.c === '|' ? 'For “or” write `||`.' : d.c === '#' ? 'Notes start with `//` here.' : 'If it belongs to a text or a picture, put it in quotes.'],
    flip: () => ['The signs are the wrong way round.', 'Smaller or equal is `<=`. Bigger or equal is `>=`.'],
    comma: d => [`Something is missing between \`${d.a}\` and \`${d.b}\`.`, 'Things inside brackets need a comma between them.'],
    open: d => [d.sign === '{' ? 'This `{` never gets its `}`.' : `This \`${d.sign}\` never gets its \`${d.want || '}'}\`.`, d.sign === '{' ? 'Everything that opens has to close. Count your `{` and `}`.' : `Add a \`${d.want || '}'}\` at the end of the command.`],
    extra: d => [`There’s a \`${d.got}\` too many.`, 'Take it away, or look whether its partner is missing further up.'],
    nobrace: d => d.what === 'function' ? ['After the brackets of a new command comes a `{`.', 'Like this: `function hop() { … }`'] : [`After \`${d.what} ( … )\` comes a \`{\`${d.got && d.got !== '{' ? `, not \`${d.got}\`` : ''}.`, 'Everything between `{` and `}` belongs to it.'],
    semi: d => [`The \`;\` right after \`${d.what} ( … )\` cuts it off before anything happens.`, 'Take the `;` away.'],
    commaend: d => d.num ? ['Numbers are written with a point, not with a comma.', `Try \`${d.num}\`.`] : ['There’s a comma where the command should be over.', 'Commas only go between things in brackets.'],
    glue: d => /^(and|or|not|then|is)$/.test(d.b) ? [`JavaScript doesn’t know the word \`${d.b}\`.`, 'And is `&&`, or is `||`, not is `!`, equal is `===`.'] : d.b === '{' ? [`I don’t understand \`${d.a} {\`.`, 'Did you want `if (…) {`, `while (…) {` or `for (…) {`?'] : OTHER[d.a] || /^(turn|pick|place)$/.test(d.a) ? [`I don’t understand \`${d.a} ${d.b}\`.`, `Commands are one word with brackets, like \`turn${d.b === 'right' ? 'Right' : 'Left'}();\``] : [`There’s something missing between \`${d.a}\` and \`${d.b}\`.`, 'Every command goes on its own line. Is there a sign or a bracket missing?'],
    letcmp: d => ['To put something into a box you need one `=`.', `Try \`let ${d.name} = …\``], constempty: d => [`\`${d.name}\` needs a value right away.`, `Like this: \`const ${d.name} = 5;\``],
    else: () => ['This `else` has no `if`.', '`else` comes straight after the `}` of an `if`.'], elsecond: () => ['After `else` there’s no question.', 'For a second question write `else if ( … )`.'],
    capital: d => [`\`${d.word}\` has to be written in small letters.`, `Try \`${d.word.toLowerCase()}\`. JavaScript cares about capital letters.`],
    callbrace: d => [`\`${d.name}\` isn’t something that can have a \`{\` behind it.`, /repeat|times/.test(d.name) ? 'Repeating looks like this: `for (let i = 0; i < 4; i++) {`' : `To make your own command: \`function ${d.name.replace(/\W/g, '')}() {\``],
    brackets: d => [`\`${d.name}\` is a command. It only runs with brackets.`, `Write \`${d.name}()\`.`],
    noeffect: d => d.eq ? [`This line asks if \`${d.a}\` is \`${d.b}\`, but nobody listens to the answer.`, `To put a value into a box use one \`=\`: \`${d.a} = ${d.b};\``] : ['This line works something out, but then nothing happens with it.', 'Put the answer in a box, or give it to a command.'],
    nocond: d => [`After \`${d.word}\` you need round brackets.`, d.word === 'for' ? 'Like this: `for (let i = 0; i < 4; i++) {`' : `Like this: \`${d.word} (atFlag()) {\``], emptycond: d => [`The brackets after \`${d.word}\` are empty.`, 'Write the question in there, for example `wallAhead()`.'],
    ifset: d => ['One `=` puts something into a box. It doesn’t compare.', `To compare, use three: \`${d.a || 'x'} === ${d.b || '5'}\``], arrowcmp: () => ['`=>` makes a small command. It doesn’t compare.', 'Bigger or equal is `>=`.'],
    forparts: () => ['A `for` loop has three parts, with `;` between them.', 'Start, how long, and what changes: `for (let i = 0; i < 4; i++)`'], forin: () => ['To go through a list use `of`.', '`for (const thing of list) {`'],
    fnname: () => ['Your new command needs a name.', 'Like this: `function hop() { … }`'], fnparens: d => ['After the name of a new command come brackets.', `\`function ${d.name || 'hop'}() {\``],
    ternary: () => ['The `?` needs a `:` for the other case.', '`question ? thisIfYes : thisIfNo`'], assign: () => ['Only a box can get a new value.', 'On the left of `=` there has to be a name.'],
    dot: () => ['After a point comes a name.', 'For example `list.length`.'], noindex: () => ['The `[ ]` are empty.', 'Write which thing you want. The first one is `list[0]`.'],
    objkey: () => ['Inside `{ }` there are pairs: a name, a `:` and a value.', '`{ x: 10, y: 20 }`'], objeq: d => ['Inside `{ }` you use `:` and not `=`.', `\`${d.key}: …\``],
    later: d => [`\`${d.word}\` is real JavaScript, but Bix hasn’t learned it.`, 'You can build everything here without it.'],
    stops: d => [`The program stops in the middle${d.after ? `, after \`${d.after}\`` : ''}.`, 'What should come next?'], odd: d => [`I didn’t expect \`${d.got || 'the end'}\` here${d.after ? ` after \`${d.after}\`` : ''}.`, 'Is there something missing in front of it?'],
    reserved: d => [`JavaScript needs the word \`${d.word}\` for itself.`, 'Pick another name.'], noname: d => [`Here should be a name${d.got ? `, not \`${d.got}\`` : ''}.`, 'Names are made of letters and numbers, without spaces.'], nameq: d => ['Names of boxes have no quotes.', `Write \`${d.word}\` without them.`],
    unknown: d => { const n = near(d.name, d.names); return n && n.toLowerCase() === d.name.toLowerCase() ? [`\`${d.name}\` is nearly right. Capital letters matter.`, `Write \`${n}\`.`] : n ? [`Bix doesn’t know \`${d.name}\`.`, `Did you mean \`${n}\`?`] : [`Bix doesn’t know \`${d.name}\`.`, `Is it a text? Then put it in quotes: \`'${d.name}'\`. Is it a box? Make it first: \`let ${d.name} = 0;\``]; },
    nolet: d => { const n = near(d.name, d.names); return [`There’s no box called \`${d.name}\` yet.`, n && far(n, d.name) < 3 ? `Did you mean \`${n}\`?` : `Make it first: \`let ${d.name} = …\``]; },
    twice: d => [`There’s already something called \`${d.name}\` (line ${d.first}).`, `To change it, leave \`let\` away: \`${d.name} = …\``], twicefn: d => [`There are two commands called \`${d.name}\`.`, 'Give one of them another name.'],
    const: d => [`\`${d.name}\` was made with \`const\`, so it can’t change.`, `Make it with \`let\` in line ${d.first} if it should change.`], early: d => [`\`${d.name}\` is used before it’s made.`, `Move line ${d.first} further up.`],
    locked: d => [d.name ? `\`${d.name}\` belongs to JavaScript or to Bix. You can’t change it.` : 'That can’t be changed.', 'Pick another name for your box.'],
    notfn: (d, p) => [`${p ? `\`${p}\`` : 'This'} is ${d.is}, so it can’t be run with \`( )\`.`, d.hides ? 'You made a box with the name of a command. Give the box another name.' : 'Is there a `*` or a comma missing in front of the bracket?'],
    nothing: (d, p) => [`There’s nothing in \`${p}\`, so I can’t get \`${d.key}\` from it.`, 'Look at the value in the corner. The first thing in a list has number 0, the last one `length - 1`.'],
    noprop: (d, p) => { const n = near(d.k, d.names); return [`${p ? `\`${p}\`` : 'That'} has nothing called \`${d.k}\`.`, n ? `Did you mean \`${n}\`?` : 'Check the spelling.']; },
    badindex: d => [`\`${d.k}\` isn’t a place in a list.`, 'Places are 0, 1, 2 and so on.'], needfn: d => [`Here a command is needed, but it got ${d.got}.`, 'For example `list.map(x => x * 2)`.'], needlist: d => [`Here a list is needed, but it got ${d.got}.`, 'A list looks like this: `[1, 2, 3]`'],
    toobig: d => [`This ${d.what || 'list'} is getting far too big.`, 'Does a loop run too often?'],
    endless: d => [d.slow ? 'This takes far too long, so I stopped it.' : 'This loop never ends, so I stopped it.', 'What inside the loop makes its question turn to “no” at some point?'],
    deep: d => [`${d.name ? `\`${d.name}\`` : 'A command'} calls itself again and again without an end.`, 'It needs an `if` that stops it at some point.'],
    noargs: d => [`\`${d.name}()\` always does it once, whatever is in the brackets.`, 'To do it more often, use a loop.'], sayempty: () => ['What should Bix say?', "Write it in the brackets: `say('Hi')`"],
    badcolor: d => [`Bix has no paint called ${d.got}.`, "There’s `'red'`, `'blue'`, `'yellow'` and `'green'`."],
    needs: d => [`\`${d.name}\` needs ${d.list}.`, `For example \`${d.like}\``], nan: d => [`\`${d.name}\` got something that isn’t a number for ${d.what}: ${d.got}.`, 'Look where that value comes from. Is a box still empty?'],
    toomuch: () => ['That’s more than fits on the screen at once.', 'Does a loop run too often?'], broken: () => ['Something went wrong that I can’t explain.', 'Try to undo your last change.'],
  };
  /** → { line, text, tip } */
  function explain(err, src = '') { const d = err.data || {}, f = err.kind === 'world' ? () => WHY[d.why] : TEXT[err.kind] || TEXT.broken, [text, tip] = f(d, part(d, src)); return { line: err.kind === 'world' && !err.line ? 0 : err.line, text, tip }; }
  const missing = m => { const [text, tip] = MISS[m.why](m.n, m); return { line: 0, text, tip }; };
  /** Text with `code` in it → parts for the page (never as HTML). */
  function fill(el, s) { el.replaceChildren(...String(s).split('`').map((t, i) => { if (i % 2 === 0) return document.createTextNode(t); const c = document.createElement('code'); c.textContent = t; return c; })); return el; }
  return { explain, missing, near, fill, kinds: Object.keys(TEXT) };
})();
if (typeof module !== 'undefined') module.exports = Words;
