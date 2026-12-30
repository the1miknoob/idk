// ⌨ What there is to type. ✏️ EDIT: change or add words, sentences and facts as you like (one sentence per line)
(function (root) {
  'use strict';
  const list = t => t.trim().split(/\s+/), lines = t => t.trim().split('\n').map(s => s.trim()).filter(Boolean);
  const LANGS = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português' };
  const WORDS = {
    en: list(`the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is was are been has had were said did get made find where thing still great every between long own world might place never around small large home hand high keep last school play run move live under old right tell before turn start show again need feel try leave call ask should help same big each few begin seem while those always both open write number problem part point head light house change water room story young fact month lot book eye job word business side kind family night game city music friend week car power money group line end program learn walk study together through follow read plan food carry early near fast build stand paper city`),   // the 200 most common words: the same ones as ever, so your old results stay comparable
    es: list(`el la de que y a en un ser se no haber por con su para como estar tener le lo todo pero más hacer o poder decir este ir otro ese si me ya ver porque dar cuando él muy sin vez mucho saber qué sobre mi alguno mismo yo también hasta año dos querer entre así primero desde grande eso ni nos llegar pasar tiempo ella sí día uno bien poco deber entonces poner cosa tanto hombre mujer parecer nuestro tan donde ahora parte después vida quedar siempre creer hablar llevar dejar nada cada seguir menos nuevo encontrar algo solo mundo casa usar salir volver tomar conocer durante último llamar empezar noche agua mañana tarde amigo familia madre padre hermano hermana niño niña perro gato libro mesa silla puerta ventana ciudad calle país escuela maestro comida pan leche fruta manzana naranja queso arroz sopa azúcar sal sol luna estrella cielo mar playa montaña río árbol flor lluvia nieve viento fuego tierra rojo azul verde amarillo blanco negro pequeño alto bajo largo corto rápido lento fácil difícil feliz triste cansado fuerte débil bueno malo bonito joven viejo caliente frío abierto cerrado cabeza mano pie ojo nariz boca oreja pelo corazón brazo pierna jugar correr saltar nadar leer escribir cantar bailar dormir comer beber cocinar trabajar estudiar aprender ayudar escuchar mirar esperar abrir cerrar comprar caminar viajar pensar sentir recordar olvidar ganar perder tres cuatro cinco seis siete ocho nueve diez cien mil lunes martes miércoles jueves viernes sábado domingo enero abril verano invierno otoño primavera semana mes hora minuto número palabra pregunta respuesta historia música juego bicicleta coche tren avión barco camino puente jardín cocina baño cama lámpara reloj teléfono papel lápiz color foto regalo fiesta cumpleaños zapato camisa sombrero dinero tienda mercado trabajo idea problema verdad suerte sueño caballo pez vaca oveja conejo tortuga león`),
    fr: list(`le la de un être et à il avoir ne je son que se qui ce dans en du elle au pour pas vous par sur faire plus dire me on mon lui nous comme mais pouvoir avec tout aller voir bien où sans tu ou leur homme si deux moi vouloir te femme venir quand grand celui notre devoir là jour prendre même votre tous rien petit encore aussi quelque dont mer trouver donner temps ça peu sous parler alors main chose ton mettre vie savoir yeux passer autre après regarder toujours jamais cela aimer non heure croire cent monde enfant fois seul entre vers chez demander jeune jusque très moment rester répondre tête père fille garçon mille premier car entendre bon trois cœur quatre terre mère ami famille frère sœur maison porte fenêtre table chaise lit cuisine jardin rue ville village école livre cahier stylo papier lettre mot phrase question réponse histoire musique chanson jeu ballon vélo voiture train avion bateau route pont soleil lune étoile ciel nuage pluie neige vent feu eau montagne rivière forêt arbre fleur feuille herbe chien chat oiseau cheval poisson vache mouton lapin souris lion pain lait beurre fromage œuf pomme poire orange fraise sucre sel soupe gâteau rouge bleu vert jaune blanc noir gris rose long court haut bas rapide lent facile difficile heureux triste fort faible beau joli vieux nouveau chaud froid ouvert fermé courir sauter nager lire écrire chanter danser dormir manger boire jouer travailler apprendre aider écouter attendre ouvrir fermer acheter marcher voyager penser gagner perdre cinq six sept huit neuf dix lundi mardi mercredi jeudi vendredi samedi dimanche janvier août été hiver automne printemps semaine mois année minute nuit matin soir demain hier maintenant ensemble déjà bientôt souvent merci bonjour chapeau chaussure chemise robe argent marché cadeau fête anniversaire rêve idée vérité chance`),
    de: list(`ich du er sie es wir ihr der die das ein eine und oder aber nicht auch nur schon noch sehr hier dort heute morgen gestern immer nie oft wieder jetzt dann wenn weil dass wie was wer wo warum wann mit ohne für gegen über unter vor nach zwischen neben bei von aus zu auf an in um durch sein haben werden können müssen wollen sollen dürfen mögen machen gehen kommen sehen geben nehmen finden sagen sprechen wissen denken glauben fragen antworten hören lesen schreiben lernen arbeiten spielen laufen springen schwimmen singen tanzen schlafen essen trinken kochen kaufen helfen warten öffnen schließen suchen zeigen bringen tragen fahren fliegen reisen bleiben stehen sitzen liegen lachen träumen Haus Wohnung Zimmer Küche Bad Garten Tür Fenster Tisch Stuhl Bett Lampe Straße Stadt Dorf Land Schule Lehrer Klasse Buch Heft Stift Papier Brief Wort Satz Frage Antwort Geschichte Musik Lied Spiel Ball Fahrrad Auto Zug Flugzeug Schiff Weg Brücke Sonne Mond Stern Himmel Wolke Regen Schnee Wind Feuer Wasser Berg Fluss See Meer Wald Baum Blume Blatt Gras Hund Katze Vogel Pferd Fisch Kuh Schaf Hase Maus Löwe Brot Milch Butter Käse Ei Apfel Birne Erdbeere Zucker Salz Suppe Kuchen Mann Frau Kind Mutter Vater Bruder Schwester Freund Freundin Familie Kopf Hand Fuß Auge Ohr Nase Mund Haar Herz Arm Bein rot blau grün gelb weiß schwarz braun groß klein lang kurz hoch tief schnell langsam leicht schwer glücklich traurig müde stark schwach schön neu alt jung warm kalt offen gut schlecht eins zwei drei vier fünf sechs sieben acht neun zehn hundert tausend Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag Januar März Sommer Winter Herbst Frühling Woche Monat Jahr Stunde Minute Tag Nacht Abend Zeit Welt Leben Geld Geschenk Geburtstag Hut Schuh Hemd Kleid Idee Traum Glück Wahrheit Problem Zahl Farbe Bild`),
    it: list(`il lo la i gli le un uno una di a da in con su per tra e o ma anche non più come se che chi quando dove perché io tu lui lei noi voi loro essere avere fare dire andare venire potere volere dovere sapere vedere dare stare prendere mettere trovare parlare pensare credere sentire ascoltare guardare leggere scrivere imparare studiare lavorare giocare correre saltare nuotare cantare ballare dormire mangiare bere cucinare comprare aiutare aspettare aprire chiudere cercare portare tornare restare viaggiare camminare ricordare dimenticare vincere perdere ridere sognare casa stanza cucina bagno giardino porta finestra tavolo sedia letto lampada strada città paese scuola maestro classe libro quaderno penna matita carta lettera parola frase domanda risposta storia musica canzone gioco palla bicicletta macchina treno aereo nave ponte sole luna stella cielo nuvola pioggia neve vento fuoco acqua montagna fiume lago mare spiaggia bosco albero fiore foglia erba cane gatto cavallo pesce mucca pecora coniglio topo leone pane latte burro formaggio uovo mela pera arancia fragola zucchero sale zuppa torta uomo donna bambino bambina madre padre fratello sorella amico amica famiglia testa mano piede occhio orecchio naso bocca capelli cuore braccio gamba rosso blu verde giallo bianco nero grigio marrone grande piccolo lungo corto alto basso veloce lento facile difficile felice triste stanco forte debole bello brutto nuovo vecchio giovane caldo freddo aperto chiuso buono due tre quattro cinque sei sette otto nove dieci cento mille lunedì martedì mercoledì giovedì venerdì sabato domenica gennaio aprile estate inverno autunno primavera settimana mese anno ora minuto giorno notte mattina sera oggi domani ieri sempre mai spesso adesso dopo prima insieme già ancora molto poco tutto niente qualcosa mondo vita tempo soldi regalo festa compleanno cappello scarpa camicia vestito idea sogno verità fortuna problema numero colore foto`),
    pt: list(`o a os as um uma de em para com por sem sobre e ou mas não sim também mais menos muito pouco tudo nada algo alguém como quando onde porque quem que eu ele ela nós eles elas ser estar ter haver fazer dizer ir vir poder querer dever saber ver dar ficar pôr trazer levar encontrar falar pensar acreditar sentir ouvir olhar ler escrever aprender estudar trabalhar jogar correr saltar nadar cantar dançar dormir comer beber cozinhar comprar ajudar esperar abrir fechar procurar voltar viajar andar lembrar esquecer ganhar perder rir sonhar casa quarto cozinha banho jardim porta janela mesa cadeira cama lâmpada rua cidade país escola professor aula livro caderno caneta lápis papel carta palavra frase pergunta resposta história música canção jogo bola bicicleta carro avião barco navio ponte sol lua estrela céu nuvem chuva neve vento fogo água montanha rio lago mar praia floresta árvore flor folha cão gato pássaro cavalo peixe vaca ovelha coelho leão pão leite manteiga queijo maçã pera laranja morango açúcar sal sopa bolo homem mulher menino menina mãe pai irmão irmã amigo amiga família cabeça mão pé olho orelha nariz boca cabelo coração braço perna vermelho azul verde amarelo branco preto grande pequeno longo curto alto baixo rápido lento fácil difícil feliz triste cansado forte fraco bonito feio novo velho jovem quente frio aberto fechado bom dois três quatro cinco seis sete oito nove dez cem mil segunda terça quarta quinta sexta sábado domingo janeiro março verão inverno outono primavera semana mês ano hora minuto dia noite manhã tarde hoje amanhã ontem sempre nunca agora depois antes junto já ainda mundo vida tempo dinheiro presente festa aniversário chapéu sapato camisa vestido ideia sonho verdade sorte problema número cor foto`),
  };
  // More English words, for tests that get less boring, for lessons and for weak keys (every letter turns up often enough)
  const MORE = list(`a as ask asks dad dads sad fall falls salad salads lad lads flask add adds fads alas gas glad glass half hall has had flag flags flash dash shall slash gala above across act address adult afraid age agree air airport alarm album alone already amazing among amount angle animal apple area arm arrive art asleep autumn awake away baby bag bake ball balloon banana band bank basket bath beach bean bear beautiful become bed bee behind believe bell below bench berry best better bicycle bird birthday bite black blanket blue board boat body boot born borrow bottle bottom bowl box brain branch brave bread breakfast bridge bright bring broken brother brown brush bubble bucket bus busy butter button buy buzz cabin cake calendar calm camera camp candle captain card careful carrot castle cat catch cause chair chance cheese cherry chess chicken child choice choose circle class clean clever climb clock close cloth cloud coast coat cold collect color comfort common computer cook cookie cool copper copy corner correct cost cotton count country couple course cousin cover cow crazy cream cross crowd crown cup curious curtain dance danger dark daughter deep deer desert desk dinner direction dish distance doctor dog dolphin double doubt down dragon draw dream dress drink drop drum dry duck dust eagle ear earn earth east easy edge egg eight elbow electric elephant eleven empty engine enjoy enough equal evening exactly example excellent excited exercise explain explore extra eye face fair famous far farm father favorite feather fence field fifteen fifty fill final finger finish fire fish five flat float floor flower fly fog foot football forest forget fork forty forward fox free freeze fresh fridge friendly frog front frozen fruit full fun funny future galaxy garden gate gentle giant giraffe girl glove gold grape grass gravity green ground grow guess guest guitar hair hammer happen happy harbor hard hat hear heart heavy hello helmet hero hide hill history hobby hole holiday honest honey hope horse hospital hotel hour huge hundred hungry hurry ice idea imagine important inside insect island jacket jam jar jazz jeans jelly jet join joke journey joy judge juice jump jungle junior kettle key kick king kitchen kite kitten knee knife knock knot ladder lake lamp language late laugh lazy leaf leather lemon lesson letter library lift lion listen little lizard lock lonely loud love lucky lunch machine magic magnet many map marble market maybe meadow meal measure medicine middle midnight milk million mirror mix modern monkey moon morning mountain mouse mouth museum mushroom mystery nature neck needle neighbor nest nice nine noise nose notebook object ocean office often onion orange ordinary oven owl oxygen page paint pair palace pancake panda parent park party path patient peace pear pencil penguin pepper perfect phone photo piano picnic picture piece pillow pilot pirate pizza planet plant plate please pocket poem polite pond popular potato practice present pretty prize project promise proud pumpkin puppy purple puzzle quality quarter queen quest question quick quiet quilt quite quiz rabbit race radio rain rainbow reach ready real reason record red relax remember repeat rescue rest rice rich riddle ride ring river road robot rock rocket roof room rope rose round rubber ruler safe salt sand sandwich scarf science scissors season seat second secret seed seven shadow shape share sharp sheep shelf ship shirt shoe shop short shoulder silent silver simple sing sister six size skate sky sleep slow smile smoke smooth snack snail snake snow soap soccer soft solid song sorry sound soup south space spell spider spoon sport spring square squirrel stairs star station steam step stone storm strange strawberry street strong student subject sugar summer sun sunny surprise sweater sweet swim table tail tall taste taxi tea teacher team teeth telephone ten tent thank theater thick thin thirsty thousand three throw thumb thunder ticket tiger tired toast today toe tomato tomorrow tooth tower town toy traffic train travel treasure tree triangle trip trouble true trust truth tunnel turtle twelve twenty twice uncle unicorn universe until upstairs useful valley vanilla vegetable very village violin visit voice volcano wait wall warm wash watch wave weather weekend welcome west wet whale wheel whisper white whole wide wild wind window winter wise wish wolf wonder wood wool worry wrong yard yellow yesterday zebra zero zigzag zone zoo`);

  const SENTENCES = {
    en: lines(`The last bus leaves at nine, so we have to hurry.
      My brother builds robots out of old toys and tape.
      If you listen closely, you can hear the rain on the roof.
      We painted the fence green, and the dog helped a little.
      She found a small key under the third stone.
      Our class planted twelve trees behind the school.
      The soup was too hot, but nobody wanted to wait.
      He forgot his umbrella and came home happy anyway.
      A yellow kite got stuck in the tallest tree in the park.
      Please close the window before the cat jumps out.
      They walked along the beach until the sun went down.
      The library is quiet, warm and full of good stories.
      I put my phone in the fridge and the milk in my bag.
      Every Sunday my grandfather bakes bread for the whole street.
      The train was late, but the view was worth it.
      You can learn almost anything with ten minutes a day.
      The snow made the whole town sound softer.
      Her joke was so bad that everybody laughed.
      We built a boat from boxes, and it nearly worked.
      The old clock in the hall is always five minutes fast.
      Can you teach me how to whistle that loud?
      A tiny snail crossed the path while we ate our lunch.
      The goalkeeper jumped left, and the ball went right.
      Mix the flour, the sugar and two eggs in a large bowl.
      The lights went out, so we told stories in the dark.
      My sister can solve a puzzle faster than I can open the box.
      There is a secret door behind the bookshelf.
      He counted to one hundred and then began to search.
      The market opens early and smells of fresh fruit.
      We missed the start of the film, but not the popcorn.
      The river is calm today, perfect for a long swim.
      Somebody left one red shoe on the stairs.
      The space ship landed softly behind the football field.
      Nobody knew who had eaten the last piece of cake.
      A good map is useful, but a good friend is better.
      The parrot next door says hello every morning.
      Turn left at the bridge and follow the smell of pizza.
      I wrote my name in the sand, and the sea took it away.
      The new game is easy to learn and hard to put down.
      Tomorrow we will climb the hill and look for foxes.
      The wind stole my hat and gave it to the lake.
      Quick steps echo through the empty station at night.
      She practiced every day, and one day it was easy.
      The camera took a picture just before the wave hit us.
      Six ducks crossed the road and stopped all the cars.
      It takes courage to say that you were wrong.
      The baker waved, the bell rang and the day began.
      Our tent has a hole, so tonight we can see the stars.`),
    es: lines(`El perro duerme en la cocina porque hace mucho frío.
      Mi hermana lee un libro nuevo cada semana.
      Mañana vamos a la playa con toda la familia.
      El tren llega tarde, pero nadie tiene prisa.
      Me gusta escuchar la lluvia cuando estoy en la cama.
      La ciudad es grande y siempre hay algo que hacer.
      Mis amigos juegan al fútbol después de la escuela.
      Hay una luna muy blanca sobre las montañas.
      ¿Quieres venir a comer con nosotros el domingo?
      El niño encontró una llave pequeña en el jardín.
      Aprender algo nuevo es más fácil con un amigo.
      La abuela prepara una sopa que huele muy bien.
      Abre la ventana, por favor, y mira ese árbol.
      El gato mira la nieve y no quiere salir.`),
    fr: lines(`Le chat dort sur la chaise près de la fenêtre.
      Ma sœur lit un nouveau livre chaque semaine.
      Demain, nous allons à la mer avec toute la famille.
      Le train est en retard, mais il fait beau.
      Il aime écouter la pluie quand il est au lit.
      La ville est grande et la nuit est très calme.
      Mes amis jouent au ballon après l'école.
      Une lune blanche brille au-dessus de la forêt.
      Le garçon a trouvé une petite clé dans le jardin.
      Elle prépare un gâteau pour la fête de demain.
      Ouvre la porte et regarde la neige.
      Nous avons marché longtemps, puis nous avons mangé une pomme.
      Le vieux bateau traverse lentement la rivière.
      Apprendre est plus facile avec un ami.`),
    de: lines(`Der Hund schläft in der Küche, weil es draußen kalt ist.
      Meine Schwester liest jede Woche ein neues Buch.
      Morgen fahren wir mit der ganzen Familie ans Meer.
      Der Zug kommt später, aber das ist nicht schlimm.
      Ich höre gern den Regen, wenn ich im Bett liege.
      Die Stadt ist groß, und es gibt immer etwas zu tun.
      Nach der Schule spielen meine Freunde im Park Fußball.
      Über dem Wald steht ein heller, runder Mond.
      Möchtest du am Sonntag mit uns essen?
      Das Kind hat im Garten einen kleinen Schlüssel gefunden.
      Mit einem Freund lernt man vieles leichter.
      Mein Opa kocht eine Suppe, die sehr gut riecht.
      Mach bitte das Fenster auf und schau dir den Schnee an.
      Die Katze sitzt auf der Mauer und wartet auf den Fisch.`),
    it: lines(`Il cane dorme in cucina perché fuori fa freddo.
      Mia sorella legge un libro nuovo ogni settimana.
      Domani andiamo al mare con tutta la famiglia.
      Il treno è in ritardo, ma nessuno ha fretta.
      Mi piace ascoltare la pioggia quando sono a letto.
      La città è grande e la sera è molto bella.
      Dopo la scuola i miei amici giocano a pallone.
      Una luna bianca brilla sopra le montagne.
      Vuoi venire a mangiare con noi domenica?
      Il bambino ha trovato una piccola chiave nel giardino.
      Imparare è più facile con un amico.
      La nonna prepara una zuppa molto buona.
      Apri la finestra e guarda quanta neve.
      Il gatto guarda il pesce, ma il pesce non ha paura.`),
    pt: lines(`O gato dorme na cozinha porque lá fora faz frio.
      A minha irmã lê um livro novo todas as semanas.
      Amanhã vamos à praia com toda a família.
      O barco chega tarde, mas ninguém tem pressa.
      Eu gosto de ouvir a chuva quando estou na cama.
      A cidade é grande e há sempre algo para fazer.
      Depois da escola, os meus amigos jogam bola no parque.
      Uma lua branca brilha sobre as montanhas.
      O menino encontrou uma pequena chave no jardim.
      Aprender é mais fácil com um bom amigo.
      A avó faz uma sopa que cheira muito bem.
      Abre a janela e olha para aquela árvore.
      Hoje o céu está azul e o mar está calmo.
      O cão corre atrás da bola e nunca fica cansado.`),
  };
  // Facts that stay true
  const FACTS = lines(`Light from the Sun needs about eight minutes to reach the Earth.
    An octopus has three hearts and eight arms.
    Venus spins in the opposite direction to most planets.
    Honey is made by bees from the nectar of flowers.
    A group of lions is called a pride.
    Sound cannot travel through empty space.
    Spiders have eight legs, and insects have six.
    The Great Wall of China is thousands of kilometers long.
    Water boils at a lower temperature on high mountains.
    Bats are the only mammals that can really fly.
    The Nile flows north into the Mediterranean Sea.
    Ice floats because it is lighter than liquid water.
    Most of the Earth is covered by water.
    A day on Venus is longer than a year on Venus.
    Penguins and polar bears never meet: they live at opposite ends of the Earth.
    Diamonds and the graphite in a pencil are both carbon.
    Your ears help you to keep your balance.
    A blue whale can grow longer than a tennis court.
    Sharks lived in the sea long before the first dinosaurs.
    Mount Everest grows a few millimeters every year.
    The Sahara is the largest hot desert in the world.
    Bananas grow on giant plants that are not really trees.
    Lightning is hotter than the surface of the Sun.
    Snakes smell the air with their tongues.
    Saturn would float in water if you found a big enough bath.
    Jupiter is the largest planet around our Sun.
    A square is also a rectangle, but not the other way round.
    The word robot comes from a Czech play from 1920.
    Humans and giraffes have the same number of neck bones: seven.
    Trees store a record of their age in rings.
    The Moon always shows us the same side.
    A chess board has 64 squares, and each player starts with 16 pieces.
    Glass is made mostly from sand.
    Owls can turn their heads much further than we can.
    The Pacific is the largest and deepest ocean.
    The letter E is the most common letter in English.
    Dolphins breathe air, just like we do.
    Copper turns green when it stays outside for years.
    Camels store fat in their humps, not water.
    Goosebumps are tiny muscles pulling on your hairs.`);
  // Small programs, line by line. The spaces at the start of a line come by themselves
  const CODE = {
    js: [`for (let i = 0; i < 10; i++) {\n  console.log(i * i);\n}`, `const names = ['Ada', 'Ben', 'Cleo'];\nnames.forEach(name => greet(name));`, `function add(a, b) {\n  return a + b;\n}`, `if (score > best) {\n  best = score;\n  save('best', best);\n}`, `let total = 0;\nfor (const n of numbers) total += n;\nconst mean = total / numbers.length;`, `const button = document.querySelector('#play');\nbutton.addEventListener('click', start);`, `while (lives > 0 && !won) {\n  update();\n  draw();\n}`, `const box = { x: 20, y: 40, size: 16 };\nbox.x += speed * time;`, `const even = list.filter(n => n % 2 === 0);\nreturn even.map(n => n / 2);`, `switch (key) {\n  case 'a': left(); break;\n  case 'd': right(); break;\n}`],
    py: [`for i in range(10):\n    print(i, i ** 2)`, `def greet(name):\n    return f"Hello, {name}!"`, `numbers = [3, 1, 4, 1, 5]\nprint(sorted(numbers), sum(numbers))`, `import random\ndice = random.randint(1, 6)\nprint("You rolled", dice)`, `if age >= 13 and has_ticket:\n    print("Come in!")\nelse:\n    print("Sorry, not today.")`, `words = text.lower().split()\ncount = {}\nfor w in words:\n    count[w] = count.get(w, 0) + 1`, `while True:\n    line = input("> ")\n    if line == "stop":\n        break`, `squares = [n * n for n in range(1, 21) if n % 2 == 0]`, `class Dog:\n    def __init__(self, name):\n        self.name = name`, `total = 0\nfor price in prices:\n    total += price * 1.2\nprint(round(total, 2))`],
    web: [`<h1>Hello</h1>\n<p class="intro">This is my page.</p>`, `<ul>\n  <li><a href="games/">Games</a></li>\n  <li><a href="about/">About me</a></li>\n</ul>`, `.card {\n  padding: 16px;\n  border-radius: 12px;\n  background: #fff;\n}`, `button:hover {\n  transform: scale(1.05);\n}`, `<button id="go" type="button">Start</button>\n<script src="game.js"></script>`, `@media (max-width: 600px) {\n  .menu { display: none; }\n}`, `body {\n  margin: 0;\n  font: 16px/1.5 sans-serif;\n}`, `<img src="cat.png" alt="A cat on a box" width="320">`],
  };
  // Parts for sentences that nobody has typed before (race of the day)
  const PARTS = [list(`quiet clever tiny sleepy brave curious noisy lucky hungry patient famous dizzy`), list(`robot wizard penguin baker pirate teacher dragon farmer astronaut turtle painter giraffe`), lines(`carries a box of lemons\npaints a purple kite\nbuilds a very tall tower\nlooks for a lost map\nrepairs an old radio\nwrites a long letter\nteaches the ducks to dance\ncollects shiny buttons\nopens a tiny museum\nfollows the paper boat\nplays chess with the wind\nplants a square pumpkin`), lines(`near the old bridge\nbehind the bakery\non a frozen lake\nbefore breakfast\nat the end of the street\nunder a striped umbrella\nin the middle of July\nbetween two thunderstorms\non the roof of the library\nwhile everybody sleeps`)];

  // ---------- Kinds of tests ----------
  // ✏️ EDIT: the names on the buttons
  const KINDS = { words: ['🔤', 'Common words', 'The 200 you need most'], more: ['📚', 'More words', 'About 900 different ones'], sentences: ['💬', 'Sentences', 'With capitals and commas'], facts: ['💡', 'Facts', 'Type and learn something'], code: ['💻', 'Code', 'Real lines with all the signs'], numbers: ['🔢', 'Numbers', 'Prices, times and dates'], own: ['📝', 'My own text', 'Paste or write anything'], weak: ['🎯', 'My weak keys', 'Words with the keys you miss'] };
  const TIMES = [15, 30, 60, 120], COUNTS = [10, 25, 50, 100], PUNCT = [',', '.', '!', '?', ';', ':'];
  const plain = s => String(s).replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014\u2212]/g, '-').replace(/\u2026/g, '...').replace(/[\u00a0\u2000-\u200a\u202f]/g, ' ').replace(/[\u200b-\u200f\ufeff\u00ad\ufe0f]|\p{Extended_Pictographic}|\p{Emoji_Modifier}/gu, '').normalize('NFC');   // (signs that no keyboard has become the ones it has)
  const allWords = lang => lang === 'en' ? [...new Set([...WORDS.en, ...MORE])] : WORDS[lang];

  // Settings that make sense, whatever was saved
  function options(x) {
    x = x && typeof x === 'object' ? x : {};
    const o = { ...x, mode: x.mode === 'words' ? 'words' : 'time', time: TIMES.includes(x.time) ? x.time : 30, words: COUNTS.includes(x.words) ? x.words : 25, punct: !!x.punct, numbers: !!x.numbers };
    o.kind = KINDS[x.kind] ? x.kind : 'words'; o.lang = LANGS[x.lang] ? x.lang : 'en'; o.code = CODE[x.code] ? x.code : 'js';
    return o;
  }
  // The name of a test: only tests with the same name are compared. The plain ones are called what they were always called (time-30, words-25-p)
  const speaks = k => k === 'words' || k === 'sentences' || k === 'weak';   // (these exist in every language)
  function testId(o) {
    const lang = speaks(o.kind) && o.lang !== 'en' ? o.lang + '-' : '', kind = o.kind === 'words' ? '' : (o.kind === 'code' ? 'code-' + o.code : o.kind) + '-', extra = o.kind === 'words' || o.kind === 'more';
    return lang + kind + (o.kind === 'own' ? o.mode === 'time' ? 'time-' + o.time : 'all' : `${o.mode}-${o.mode === 'time' ? o.time : o.words}`) + (extra && o.punct ? '-p' : '') + (extra && o.numbers ? '-n' : '');
  }
  function fromId(id) {
    const m = /^(?:(es|fr|de|it|pt)-)?(?:(more|sentences|facts|numbers|code-(js|py|web))-)?(time|words)-(\d+)(-p)?(-n)?$/.exec(id); if (!m) return null;
    const n = +m[5]; if (!(m[4] === 'time' ? TIMES : COUNTS).includes(n)) return null;
    return { lang: m[1] || 'en', kind: m[3] ? 'code' : m[2] || 'words', ...(m[3] ? { code: m[3] } : {}), mode: m[4], [m[4]]: n, punct: !!m[6], numbers: !!m[7] };
  }

  // Makes the words of a test, as many as are needed. The same seed gives the same words
  class Source {
    constructor(o, rnd, { own = '', weak = null } = {}) { Object.assign(this, { o, rnd, own, weak, words: [], br: new Set(), indent: {}, bag: [] }); }
    // (every sentence once before one comes again)
    draw(all) { if (!this.bag.length) { this.bag = all.map((_, i) => i); for (let i = all.length - 1; i > 0; i--) { const j = this.rnd.int(i + 1); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return all[this.bag.pop()]; }
    more(n) {   // at least n more words
      const { o, rnd, words } = this, goal = words.length + n, W = o.kind === 'more' ? allWords('en') : WORDS[o.lang];
      if (o.kind === 'own') { const L = plain(this.own).split('\n').map(l => l.trim().split(/\s+/).filter(Boolean)).filter(l => l.length); if (!L.length) L.push(['Paste', 'your', 'text', 'first.']); do for (const l of L) { words.push(...l); this.br.add(words.length - 1); } while (o.mode === 'time' && words.length < goal); return this; }
      while (words.length < goal) {
        if (o.kind === 'sentences') words.push(...this.draw(SENTENCES[o.lang]).split(' '));
        else if (o.kind === 'facts') words.push(...this.draw(FACTS).split(' '));
        else if (o.kind === 'code') for (const l of this.draw(CODE[o.code]).split('\n')) { const t = l.trim().split(' '); this.indent[words.length] = l.length - l.trimStart().length; words.push(...t); this.br.add(words.length - 1); }
        else if (o.kind === 'numbers') { const two = n => String(n).padStart(2, '0'), d = rnd.int, k = d(10); words.push(k < 3 ? String(d(90) + 10) : k < 5 ? String(d(9000) + 1000) : k === 5 ? `${d(24)}:${two(d(60))}` : k === 6 ? `${d(99) + 1}.${two(d(100))}` : k === 7 ? `${d(28) + 1}/${d(12) + 1}/${2000 + d(40)}` : k === 8 ? `${d(100) + 1}%` : String(d(900000) + 100000)); }
        else if (o.kind === 'weak' && this.weak) words.push(...this.weak(goal - words.length));
        else {
          let w = rnd.of(W); const i = words.length;
          if (o.numbers && rnd() < .12) w = String(rnd.int(1000));
          if (o.punct) { if (i === 0 || /[.!?]$/.test(words[i - 1])) w = w[0].toUpperCase() + w.slice(1); if (rnd() < .18) w += rnd.of(PUNCT); }
          words.push(w);
        }
      }
      return this;
    }
    static of(o, seed, extra, rnd) { const s = new Source(o, rnd, extra); s.seed = seed; if (o.mode === 'time') return s.more(120); s.more(o.words); if (o.punct && (o.kind === 'words' || o.kind === 'more') && !/[.!?]$/.test(s.words[s.words.length - 1])) s.words[s.words.length - 1] += '.'; return s; }
  }
  // The race of the day: everybody gets the same text
  function daily(day, dice) { const r = dice('race ' + day), s = i => `The ${r.of(PARTS[0])} ${r.of(PARTS[1])} ${r.of(PARTS[2])} ${r.of(PARTS[3])}.`; const all = [s(), r.of(SENTENCES.en), r.of(FACTS), s()]; return all.join(' ').split(' '); }

  const API = { LANGS, WORDS, MORE, SENTENCES, FACTS, CODE, KINDS, TIMES, COUNTS, plain, allWords, options, testId, fromId, speaks, Source, daily };
  if (typeof module !== 'undefined') module.exports = API; else root.TypeTexts = API;
})(typeof self !== 'undefined' ? self : this);
