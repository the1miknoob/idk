'use strict';
// ✏️ EDIT: all the questions and tasks, one per line. 1 is easy (kids), 2 is for everybody, 3 is for clever heads. Just add a line!
const CARDS = {
  // "Would you rather …" left | right
  rather: { 1: `
have a tail | have wings
talk to animals | speak every language
eat only pizza for a year | never eat pizza again
be as tall as a house | be as small as a mouse
live in a treehouse | live on a boat
have a pet dragon | have a pet dinosaur
be able to fly | be invisible
have breakfast three times a day | have dessert three times a day
sleep in a tent every night | sleep in a hammock every night
have spaghetti hair | have hair that changes color with your mood
be a famous singer | be a famous athlete
have summer all year | have winter all year
ride to school on a horse | ride to school on a skateboard
have a robot that cleans | have a robot that cooks
swim with dolphins | climb with monkeys
only whisper | only shout
have hands for feet | have feet for hands
find a treasure map | find a secret door
be a cat for one day | be a bird for one day
have a slide instead of stairs | have a trampoline instead of a bed
wear a crown every day | wear a cape every day
eat soup with a fork | eat noodles with a spoon
be the fastest runner | be the best at hiding
live next to a zoo | live next to a swimming pool
have a nose that lights up | have ears that wiggle when you laugh
sing every answer | dance every answer
have a giant hamster | have a tiny elephant
visit the moon | visit the bottom of the sea
have snow that tastes like vanilla | have rain that tastes like lemonade
have no homework | have no housework
eat a lemon | eat a raw onion
wear your clothes inside out | wear your shoes on the wrong feet
be a firefighter | be an astronaut
have a pillow that sings | have a blanket that hugs you
always have cold feet | always have a cold nose
jump like a kangaroo | swim like a fish
have a birthday every month | have holidays every second week
meet a friendly ghost | meet a friendly alien
have a pocket full of cookies | have a pocket full of marbles
have eyes that glow in the dark | have hair that glows in the dark
be a snowman in summer | be a sunflower in winter
only eat green food | only eat orange food
have a pet that talks all day | have a pet that sleeps all day
play in the mud | play in a pile of leaves
have a magic pencil | have a magic backpack
never brush your teeth again | never wash your hair again
walk backwards all day | hop on one leg for an hour
have ten brothers | have ten sisters`, 2: `
know what everybody thinks | know what will happen tomorrow
lose your phone for a week | lose your bed for a week
always be ten minutes late | always be thirty minutes early
have free wifi everywhere | have free food everywhere
be the funniest person in the room | be the smartest person in the room
pause time | go back in time
give a speech to 1,000 people | sing a song for ten people
have only one song on your phone | have only one app on your phone
always say what you think | never be able to speak in the morning
fight a hundred tiny ducks | fight one giant duck
have a rewind button for your life | have a pause button for your life
live without music | live without movies
eat the same lunch every day | never eat the same thing twice
always feel like you have to sneeze | always have a song stuck in your head
be stuck in an elevator with a clown | be stuck in an elevator with a very talkative parrot
have fingers as long as your arms | have arms as long as your legs
have a personal chef | have a personal driver
win a game by luck | lose a game in a great way
be famous for something silly | be unknown for something great
only be able to walk on all fours | only be able to walk sideways like a crab
live in a world without mosquitoes | live in a world without Mondays
have every traffic light turn green | never wait in line again
have a laugh like a donkey | have a sneeze like an elephant
only use the front camera | only use a keyboard with no letter E
sleep all day and be awake at night | get up at five every day
smell like garlic all day | smell like fish for one hour
have a map of everything you ever lost | get back one thing you lost
have a very loud ringtone you can’t change | have a very bright jacket you can’t take off
always win at board games | always win at sports
be able to breathe under water | be able to walk through walls
have a holiday in a castle | have a holiday in a spaceship
have your grandma run your chats | have your teacher pick your clothes
eat dessert first forever | have breakfast in bed forever
be a character in a cartoon | be a character in a video game
have a face that shows every thought | have a voice that echoes everywhere
forget every name | forget every face
have free flights | have free concert tickets
be a brilliant dancer with no music | be a brilliant singer with no stage
have your room tidy itself | have your homework do itself
travel for a year with one small bag | stay home for a year with everything you want
always wear a winter coat | always wear a swimsuit
only drink warm water | only drink very fizzy water
have a clone who goes to school | have a clone who does the shopping
live in a house made of glass | live in a house made of cheese
have pancakes for hands on Mondays | have noodles for legs on Fridays
be woken up by a rooster | be woken up by a marching band
have a photographic memory | have the best sense of humor
get a text for every mistake | get applause for every little thing
swap lives with your best friend for a day | swap lives with your pet for a day
be locked in a museum at night | be locked in a supermarket at night
have a bodyguard who sings | have a butler who tells bad jokes
only speak in questions | only speak in rhymes
have a tiny rain cloud follow you | have a tiny marching band follow you
be amazing at one thing | be good at everything
be able to talk to plants | be able to talk to machines
eat a chili pepper | eat a spoon of salt
read a book in one minute | learn a song in one second
have shoes that squeak | have a backpack that burps
have the last slice of pizza | have the first bite of every cake
never get tired | never get hungry
have a hundred good friends | have one perfect friend
have a tail that wags when you’re happy | have ears that drop when you’re sad
be a teacher for a week | be the boss of a theme park for a week
have a slow phone | have slow legs
have your own island | have your own football stadium
know every joke in the world | know every recipe in the world
spend a night in a haunted house | spend a night in a tent with a snorer
have an extra eye | have an extra hand`, 3: `
know the date of every important moment | be surprised by all of them
be honest and lonely | be polite and popular
live 200 years ago | live 200 years from now
solve one world problem | make everybody a bit happier
have more time | have more money
be the hero of a small story | be the sidekick of a huge story
know every secret | have nobody know yours
always be right | always be kind
be the first person on Mars | be the first person to talk to a whale
always hear the truth | always hear something nice
write a book everybody reads once | write a book ten people read every year
never be nervous | never be bored
remember every dream | never dream again
have a boring job with great people | have a great job with boring people
know how your favorite series ends | never watch the end
lose all your photos | lose all your chats
be able to fix anything broken | be able to find anything lost
have one great idea a year | have a hundred okay ideas a day
have an honest mirror | have a friendly mirror
invent something and get no credit | get credit for something you didn’t invent
live in a world without rules | live in a world with very strict rules
teach a class of robots | be taught by a robot
start again with everything you know now | jump to the age of thirty
understand all people | understand the whole universe
be remembered for a joke | be remembered for a warning
own a time machine that only goes back five minutes | own a time machine that only goes forward 100 years
always have to finish what you start | never be able to finish anything
live without the internet | live without a fridge
have a week with eight days | have a day with thirty hours
be famous now | be famous in 100 years
win against a champion once | be a champion in a tiny sport nobody knows
be the best player in the worst team | be the worst player in the best team` },
  // "Who would most likely …"
  likely: { 1: `
eat dessert before dinner
adopt ten cats
fall asleep in the cinema
laugh at the wrong moment
make friends with a squirrel
forget where the car is parked
become a famous clown
sing in the shower the loudest
win a pancake-eating contest
get lost in a supermarket
talk to their teddy bear
build the tallest sandcastle
wear two different socks
bring a frog home
be afraid of a tiny spider
sleep until lunch
eat the last cookie and say nothing
become a pirate
win at hide and seek
jump into every puddle
get ice cream on their nose
tame a dragon
forget their own birthday
tell the longest story
dance when nobody else dances
take 100 photos of a dog
cry because of a cartoon
invent a silly dance
hug a tree
wake up the whole house
become a wizard
get stuck in a slide
win a race against a goose
eat snow
make the funniest face
bring too many snacks
name a snail and keep it as a friend
be brave in the dark
climb the highest tree
pretend to be a robot all day
lose a tooth in an apple
give all their fries away
wave at every train
sleepwalk to the fridge
trade their sandwich for a sticker`, 2: `
survive on a desert island
reply to a message three days later
accidentally call the teacher “Mom”
become the boss of a big company
miss their own surprise party
cry at a commercial
buy something totally useless and love it
get a robot to do their homework
walk into a glass door
win a quiz show
send a message to the wrong person
make friends with everybody on a train
burn water while cooking
laugh so hard that no sound comes out
become a game designer
watch a whole series in one weekend
be friends with a ghost
get famous for a video of their cat
forget why they came into the room
talk their way out of trouble
start a band
have 47 alarms in the morning
bring a suitcase for one night
read the instructions first
pet a dog and forget the time
talk in their sleep
get lost with a map in their hand
win an eating contest without trying
turn a small thing into a big drama
be a secret agent
learn a language in one month
wear sunglasses inside
lose their phone while holding it
make a speech at every party
write a best-selling book
say “five more minutes” and sleep for two hours
become a teacher
invent something really useful
get the giggles in a quiet room
know the words to every song
plan everything with a spreadsheet
travel around the world with a tiny backpack
have a room full of plants
get chased by geese
eat something that fell on the floor
be late because of a cute animal
become a mayor
help a stranger carry a sofa
start a snowball fight
tell a joke and forget the end
survive a zombie movie
be the first to live on the moon
spend all their money on snacks
get stuck in a hoodie
answer the phone with “good night”
win an argument with a wall
remember everybody’s birthday
order the same food every time
take the longest shower
press a button that says “do not press”
trip over nothing
have the messiest backpack
become a stunt double
give the best advice
sing karaoke first
open a café for dogs
write a diary about all of us
fall in love with a sandwich
apologize to a chair
turn up in the wrong week
fix everything with tape
be the calmest in an emergency
bargain at a flea market until it’s free
save the day at the last second
rename the group chat every day`, 3: `
win an award and thank their cat
find a mistake in a schoolbook
start a revolution with a very polite letter
move to another country without telling anyone for a week
discover a new kind of insect
turn a hobby into a job
be the only one who read the small print
argue with a navigation system
become a philosopher in a hammock
break a world record nobody has heard of
spend an hour choosing a movie and then fall asleep
write a song about something very boring
be a great detective, but solve the wrong case
explain a joke until nobody laughs
found their own tiny country
be right and nobody listens
have a plan C, D and E
invent a word that everybody uses in ten years
live without a phone and enjoy it
win a debate by asking one question
become a famous critic of ice cream
learn a skill from videos at three in the morning
teach a parrot to correct grammar
be quoted in a calendar
make peace between two arguing friends
be on time for something that was yesterday
survive a week without complaining
have a secret talent we don’t know about
turn a mistake into an invention
write a five-star review for a park bench` },
  truth: { 1: `
What is the funniest thing that ever happened to you?
What is your favorite smell?
Which animal would you like to be, and why?
What was the worst thing you ever ate?
What is your favorite hiding place?
What makes you laugh every single time?
What were you afraid of when you were little?
Which superpower would you choose?
What is the best present you ever got?
What is the silliest thing you believed as a little kid?
Which food could you eat every day?
What do you do first when you wake up?
What is your favorite place in the whole world?
Which song do you sing when nobody hears you?
What is the messiest place in your room?
If you had a pet elephant, what would you call it?
What was your best holiday?
What would you buy with 100 coins of gold?
What is your favorite word?
What can you do really well?
When did you last laugh until your belly hurt?
What is the strangest dream you remember?
Which vegetable should disappear from the world?
What would you do if you were the teacher for one day?
Who makes the best food in your family?
What is the best thing about being your age?
What is the nicest thing somebody did for you this week?
Which cartoon would you like to live in for a day?
What would you put on the biggest pizza in the world?
What always makes you feel better when you’re sad?
Did you ever keep a snail, bug or worm as a pet?
What would your robot do for you?
What was your favorite toy?
Which job would you like to try for one day?
What is the longest time you stayed awake?
What do you like most about the person on your left?`, 2: `
What is the last thing you searched for on the internet that you can tell us?
What is your most useless talent?
What was your most embarrassing moment at school?
What is something small that makes your day better?
Which message did you send to the wrong person?
What is the weirdest food mix you really like?
What are you secretly proud of?
What is a rule at home that you find strange?
What did you do the last time you were bored?
What is the worst haircut you ever had?
What do you always forget?
Which trend did you follow and regret?
What is the best advice anybody gave you?
What is something everybody likes, but you don’t?
What was the last thing that made you really nervous?
What would you do with a day without any rules?
Which sound can’t you stand?
What is your best excuse for being late?
What would the title of a book about your life be?
What did you break and never tell anybody about?
What would you like to be better at?
Which person in this round would you take to a desert island, and why?
What is your most used emoji, and why?
What is a movie you pretend to have seen?
What is the kindest thing you did this month?
What is something you changed your mind about?
What was the worst present you ever gave?
How would your friends describe you in three words?
Which habit would you like to get rid of?
What is the strangest thing in your bag right now?
What is the longest time you spent on your phone in one day?
Which teacher taught you something you never forgot?
What do you do when you can’t sleep?
What is the bravest thing you ever did?
What would you say to yourself five years ago?
Which job would you be terrible at?
What was the last thing you laughed about?
Which smell reminds you of being little?
What is your dream trip?
What is a small lie you told to be polite?
What would you do first if you won a million?
What is the best compliment you ever got?
What do you find much too expensive?
Which game are you a bad loser at?
What is the oldest thing you own?
What do you want to try before next summer?
What is your favorite memory with somebody in this round?
Which song do you know completely by heart?
What did you learn way too late?
What would you ban if you were the boss of the world?`, 3: `
What do you believe that most people here don’t?
Which question would you never want to be asked, and why?
What would you like to be remembered for?
What does a perfect ordinary day look like for you?
When did a mistake turn out to be lucky?
What do adults not understand about your age?
What makes somebody a really good friend?
Which skill should every school teach?
What is something you had to learn the hard way?
If you could know one thing about the future, what would it be?
What do people often get wrong about you?
What would you do if nobody could laugh at you?
Which invention would you delete from history?
What are you looking forward to the most?
What is harder than it looks?
What would you do with one extra hour every day?
Which unwritten rule annoys you?
What did you quit, and was it the right idea?
What is the best thing you ever made yourself?
When were you totally sure and totally wrong?
What would a museum about you show?
Who do you admire in your own life, and why?
What is something money can’t fix?
What is a good question nobody ever asks you?` },
  dare: { 1: `
Make three animal sounds. The others guess the animals.
Talk like a robot until your next turn.
Make your funniest face and hold it for ten seconds.
Sing the alphabet as fast as you can.
Pretend to be a cat that wants food.
Pat your head and rub your belly at the same time.
Say something nice to everybody in the round.
Balance something on your head for twenty seconds.
Laugh like an evil wizard.
Walk like a penguin, or waddle on your seat.
Say your name backwards three times.
Show us your best slow-motion move.
Hum a song. The others guess it.
Don’t blink for fifteen seconds.
Pretend you are a statue until your next turn starts.
Count from ten to zero like a rocket launch, with sounds.
Speak in a very deep voice until your next turn.
Give your neighbor on the right a high five with your elbow.
Pretend to eat a very sour lemon.
Invent a secret handshake with the person on your left.
Act like a monkey who found a phone.
Describe an elephant without saying “big” or “gray”.
Draw a pig in the air with your nose.
Make a trumpet sound with your hands.
Touch your nose with your tongue, or try for ten seconds.
Sneeze in three different ways.
Say “red lorry, yellow lorry” five times fast.
Pretend your shoe is a phone and order a pizza.
Clap a beat. Everybody joins in.
Tell a joke. If nobody laughs, tell another one.
Blow up your cheeks and say your full name.
Show how a sleepy sloth waves.
Play an air drum solo for ten seconds.
Speak without closing your mouth for one minute.
Wink with your left eye, then with your right eye, five times.
Pretend to be a baby who sees snow for the first time.`, 2: `
Speak only in questions until your next turn.
Sell us the thing that is closest to your left hand. You have thirty seconds.
Present today’s weather as if it were the end of the world.
Let the group choose a word. Use it in every sentence until your next turn.
Do your best impression of a teacher (no names!).
Tell a story in exactly five words.
Read something out loud like a love story: a ticket, a label, anything.
Commentate what the person across from you does, like a sports reporter.
Act out a movie scene without words. The others guess the kind of movie.
Speak with an invented accent until your next turn.
Give a thank-you speech for “best breather of the year”.
Let your neighbor pick a pose. Hold it for thirty seconds.
Say the months backwards. The group counts the mistakes.
Invent a commercial for a pencil that can’t write.
Rap about your breakfast.
Say everything twice, twice, until your next turn, turn.
Don’t say “yes” or “no” until your next turn. The others try to trick you.
Describe your day as if you were a pirate.
Look serious for thirty seconds while the others try to make you laugh.
Give everybody in the round a superhero name.
Talk about potatoes for thirty seconds without stopping.
Whisper everything until your next turn.
Be a tour guide and show us this place.
Imitate somebody in the round. The others guess who it is (be nice!).
Invent a new holiday and explain how we celebrate it.
Explain what a phone is to somebody from the year 1500.
Sing the last message you sent, if you want to. If not, sing a shopping list.
Say five things in your room, in alphabetical order.
Hold a finger under your nose like a mustache until your next turn.
Do a dramatic slow-motion fall, sitting down.
Make a drum roll and announce the person on your right like a champion.
Speak like an old wizard and give somebody advice.
Say a tongue twister three times. The group picks it.
Think of a new name for this group. The others vote.
Pretend you’re stuck behind a glass wall.
Tell us about your weekend, but every sentence must be a lie.
Play a short song on a table, a bag or your legs.
Compliment three objects around you.
Move only like a puppet on strings until your next turn.
Explain how to make a sandwich as if it were very dangerous.
Act as a mirror of the person across from you for thirty seconds.
Invent a word and tell us what it means.
Spell your name with your body or your arms.
Pretend to be a waiter who forgot every order.
Say goodbye to everybody as if you were leaving for Mars.
Make the sound of a door, a mosquito and a washing machine.
Praise the person on your left like a salesman.
Be silent until your next turn. You may only use your hands.
Tell the scariest story you can about a sock.
Do a fashion show with the next object somebody gives you.`, 3: `
Explain a movie so badly that nobody recognizes it. The group guesses.
Argue for one minute that Monday is the best day.
Tell a story in which every word starts with the same letter. Five words or more.
Answer every question with a proverb until your next turn. Invented ones count.
Explain the internet to a medieval knight.
Make a short speech against something harmless, like spoons.
Describe a color to somebody who has never seen it.
Tell a joke in the style of the evening news.
Speak without using the letter E for three sentences.
Invent a conspiracy about pigeons and defend it.
Give a one-minute lecture on a topic the group picks.
Turn the last thing somebody said into a poem.
Convince us that you are from the future. We may ask questions.
Interview the person on your right as if they were a famous inventor.
Name an animal for every letter of your name.
Tell a true story and a made-up story, one sentence each. We guess.
Explain the rules of a sport that doesn’t exist.
Translate the next sentence somebody says into “very polite”.
Count to twenty, but say “boing” instead of every number with a 3 or that 3 divides.
Describe this room like the first scene of a crime story.
Lose an argument on purpose, very elegantly.
Give a weather report of the mood in this group.
Compare yourself to a kitchen machine and explain why.
Say three wise sentences about cheese.` },
  // "Hands up if you have ever …"
  hands: { 1: `
eaten snow
talked to an animal as if it understood you
worn two different socks
built a pillow fort
jumped into a puddle with both feet
fallen asleep in a car
eaten cake for breakfast
lost a shoe
sung in the shower
been on a boat
slept in a tent
caught a fish
hidden food you didn’t like
drawn on a wall
had a snowball fight
eaten something from the floor
petted a horse
been scared by your own shadow
laughed so much that milk came out of your nose
climbed a really high tree
found money on the street
cut your own hair
made a wish and it came true
had a pet with a funny name
seen a rainbow with two bows
fallen out of bed
sent a letter with a stamp
picked fruit from a tree
been on stage
buried something in the garden
tried to catch a pigeon
played in the rain without a jacket
eaten a whole pizza alone
got lost in a shop
milked a cow or a goat
pretended to be asleep
won a prize
flown in an airplane
been stung by a bee
baked a cake that went wrong
seen a hedgehog in the wild
forgotten your backpack at home`, 2: `
sent a message to the wrong person
walked into the wrong classroom
waved at somebody who wasn’t waving at you
pretended to know a song
broken a phone screen
been locked out of your home
laughed at a joke you didn’t understand
stayed up all night
missed a bus while looking at it
cried because of a movie
called a teacher “Mom” or “Dad”
put salt where sugar should go
fallen down stairs and acted cool
hidden from somebody in a supermarket
forgotten a name one second after hearing it
walked against a glass door
read the last page of a book first
given a present you got from somebody else
said “you too” when it made no sense
used your phone light to search for your phone
eaten a whole pack of cookies in one go
worn a T-shirt the wrong way round all day
met somebody famous
been in the newspaper or on television
taken a photo of your food
been on a roller coaster more than three times in a row
learned a dance from a video
broken something and blamed a pet
got stuck in an elevator
slept in a train, bus or airport
swum in a lake at night
talked to a voice assistant like a friend
started a diary and stopped after three days
bought something and never used it
ridden a horse, a camel or an elephant
lost a bet
cooked a full meal for others
forgotten your own birthday or your age
pulled a door that said “push”
finished a book in one day
been to another continent
planted a tree
had a nickname you didn’t like
got the giggles in a very quiet place
dressed up when nobody else did
practiced a talk in front of a mirror
missed a goal from one meter away
stepped in dog poop with new shoes
said hello to a stranger by mistake
burned your tongue on pizza
dropped your phone on your face
slept more than twelve hours
said “I’m almost there” while still at home
counted sheep, really
made up a word in a board game
walked home barefoot
got a sunburn with a funny shape
eaten food you couldn’t name
fixed something by hitting it
run up an escalator the wrong way`, 3: `
changed your mind in the middle of an argument and not said so
nodded for a whole talk without understanding anything
written a poem you never showed
searched for your own name on the internet
read the terms before you pressed “agree”
learned a sentence in a language nobody here speaks
won an argument and later found out you were wrong
kept a secret for more than a year
gone a whole day without a screen
apologized to furniture
planned a conversation that never happened
been the only one who got the joke
corrected a sign, a menu or a schoolbook
taken the stairs because of a very awkward elevator
started a rumor about yourself
finished a puzzle with one piece missing
been thanked for something you didn’t do
said “no spoilers” and then read the end
written a complaint, or a very nice review
fallen for an April Fools’ joke
laughed about something three days too late
bought a book for its cover
stopped a game because you were losing
arrived a full day too early` },
  // Splash: everybody says one answer and passes the phone on
  splash: { 1: `
Things that are yellow
Animals with four legs
Things in a fridge
Fruit
Things you can wear
Things in a classroom
Colors
Things that are cold
Things with wheels
Names of girls
Names of boys
Things you can sit on
Animals that can swim
Things in a bathroom
Toys
Pizza toppings
Things that are round
Things that make noise
Things you find on a farm
Kinds of sport
Things that fly
Vegetables
Things you do in the morning
Ice cream flavors
Things in a playground
Things that are red
Farm animals
Parts of the body
Things in a kitchen
Things that are soft
Things you take to the beach
Animals smaller than a cat
Things that are green
Musical instruments
Things in the sky
Things you can draw
Drinks
Things in a backpack
Things made of wood
Words that start with B
Words that start with S
Things you can open
Family members
Things in a forest
Sweet things`, 2: `
Things you never want to hear from your dentist
Countries
Things you lose all the time
Cities
Reasons to be late
Things that are sticky
Things you shout in a stadium
Jobs with a uniform
Things you find under a sofa
Things that are better in winter
Bad names for a dog
Excuses for missing homework
Things you can’t buy
Things you do when nobody is looking
Things in a hospital
Things that smell strange
Words you hear at an airport
Things that break easily
Things you need for a birthday party
Things you can do with a banana
Animals that live in the sea
Things on a teacher’s desk
Things that are always too short
Words with double letters
Things that are smaller than a coin
Things you can climb
Things with a button
Kinds of weather
Things a robot could do for you
Things you do on a rainy Sunday
Languages
Things that melt
Things in a horror movie
Words that start with K
Words that end with -ing
Things you can fold
Things in a supermarket that aren’t food
Things people collect
Things you take on a school trip
Compliments
Things you can hear right now
Things that need a battery
Things a cat thinks about
Things a pirate says
Things you find in a wizard’s bag
Things with stripes
Things you can catch
Things that are older than your grandma
Things that come in pairs
Things you can peel
Things you’d take to the moon
Words for “good”
Things with teeth
Things you do in a train
Things that glow
Things you can kick
Things you can say instead of hello
Animals with a long tail
Things that turn
Things in a hotel room
Things you find in a pocket
Things that are hard to spell`, 3: `
Animals with exactly five letters
Countries without the letter A
Words that rhyme with “day”
Words that rhyme with “light”
Things with a password
Words with three syllables
Things that get bigger the more you take away
Inventions from the last 50 years
Capitals of Europe
Things that exist only once
Things you can count, but never see
Words that are the same in many languages
Things that are both hot and cold
Jobs that didn’t exist 50 years ago
Things that make people wait
Words with no letter E
Planets, moons and stars with a name
Things you can waste
Rivers and lakes
Things that are free
Words from science
Things you can keep and give away at the same time
Things you can say in one breath
Famous numbers
Chemical elements
Things people argue about
Words that sound like a noise
Things that are invisible
Words with a silent letter
Things you can only do once` },
  // "Name three …" in seven seconds
  three: { 1: `
animals that can fly
things you eat with a spoon
things that are blue
animals bigger than a car
songs you know
things you do before you go to bed
things with a handle
animals with spots or stripes
things you can find in the sand
people you like
things you can jump over
things that are very loud
words that start with M
things that are warm
days of the week without an S at the start
things you can put on bread
things a dog does
things you find in a castle
kinds of cake
things in your room
animals you find in the garden
things that are very small
things you can throw
things that smell good
months with 31 days
fairy tale characters
things with a tail
things that live under water
things you can do with a ball
words that start with T
things you need in the rain
sounds a farm makes
things that are heavy
things you can ride
things you see at night
things that open and close
white animals
things you can hide behind
reasons to smile
things you can do on one leg
things a baby can’t do
things in a picnic basket
birds
crunchy foods`, 2: `
things you should never say to a teacher
things you do when the wifi is gone
good names for a goldfish
things you can do in an elevator
places where you have to be quiet
things you always find at the bottom of a bag
things a ghost is afraid of
bad reasons to call the fire department
things you can balance on your nose
animals you’d never want in your bed
sounds a phone makes
things you’d save from a sinking ship
things your parents always say
famous buildings
movies with an animal in them
things you do in secret
reasons to leave a party early
things that are better old than new
things you can do with a paper clip
ways to wake somebody up
things that are never on time
things in space
dance moves (show them!)
things you say when you hit your toe
smells you hate
things you can do in ten seconds
useless superpowers
things you can’t do under water
countries that start with a C
things a snowman dreams of
places to hide a present
things you’d ask an alien
things that go up and down
ways to say goodbye
animals that sleep all day
things with a screen
foods that are hard to eat politely
things that make a great noise when they fall
things in a museum
things you’d never lend to anybody
nicknames for a grandpa
things you shouldn’t mix
ways to get rid of a mosquito
kinds of cheese
things you can learn in a day
things you did yesterday
cool words
things you do with your feet
animals with horns
things a time traveler should pack
reasons why the dinosaurs were cool
sports without a ball
things with a zipper
things you’d find in a dragon’s cave
things everybody photographs on holiday
strange ice cream flavors
things you’d do as a giant
board or card games
things that are hard to draw
songs everybody can sing along to
things you can hear in a forest at night
bad ideas for a birthday present
things that start with “super”
warnings on a volcano tour
things you can use as an umbrella`, 3: `
words that end with -tion
things that get better with time
animals whose name starts with the last letter of “party”
countries in South America
things that are true, but sound wrong
words that are spelled the same backwards
things you can break without touching them
inventions that changed the world
things people did before the internet
words with more than ten letters
things that travel faster than a car
languages with their own alphabet
words with the letter X
things that have a beginning but no end
shapes with more than four corners
things money can’t buy
ways to measure time
bones or organs in your body
things you’d put into a time capsule
words that mean two different things
metals
things you’d do with an invisible friend
rules for a new planet
questions with no answer
islands
things with exactly two sides
things a computer can’t do
famous firsts
feelings that are hard to explain
words borrowed from another language` },
  // Mind Twins: both say the answer at the same time
  sync: { 1: `
Cat or dog?
Pizza or pasta?
Summer or winter?
Name a color!
Beach or mountains?
Sweet or salty?
Name a fruit!
Red or blue?
Name a farm animal!
Day or night?
Name a number from 1 to 5!
Apple or banana?
Name an animal with a trunk or a long neck!
Car or train?
Chocolate or vanilla?
Name something you find at the beach!
Snow or sun?
Name a toy!
Lion or elephant?
Name something that is round!
Juice or milk?
Name a day of the week!
Bike or scooter?
Name something in a fridge!
Ketchup or mayonnaise?
Name something yellow!
Dragon or unicorn?
Name a vegetable!
Football or basketball?
Name something you wear on your feet!
Hot or cold?
Name a pet!
King or pirate?
Name something that flies!
Bath or shower?
Name something in a classroom!
Pancakes or waffles?
Name a drink!
Swimming or climbing?
Name an ice cream flavor!
Socks or barefoot?
Name something green!
Robot or alien?
Name something in the sky!
Cookies or chips?
Name a body part!
Moon or stars?
Name something cold!`, 2: `
Early bird or night owl?
Call or text?
Book or movie?
Name a country!
Tea or coffee?
Name a school subject!
City or countryside?
Name a pizza topping!
Window seat or aisle seat?
Name a famous city!
Past or future?
Name a job!
Stairs or elevator?
Name something you take on a trip!
Plan or surprise?
Name a month!
Comedy or horror?
Name an instrument!
Left or right?
Name something you lose all the time!
Front row or back row?
Name a sport!
Burger or salad?
Name something with buttons!
Spicy or mild?
Name a kind of weather!
Tent or hotel?
Name something people collect!
Singing or dancing?
Name something you do on Sunday!
Rain or wind?
Name something expensive!
Board game or video game?
Name something in a bathroom!
Fly or be invisible?
Name something you say on the phone!
Save it or spend it?
Name a breakfast food!
Museum or theme park?
Name something that is loud!
Shoes on or shoes off?
Name something you find under a bed!
Headphones or speakers?
Name something at a birthday party!
Lake or sea?
Name a planet!
Loud or quiet?
Name a scary animal!
Noodles or rice?
Name something with wings!
Sunrise or sunset?
Name something sticky!
Ice cream in a cone or in a cup?
Name a reason to be late!
Hoodie or jacket?
Name something you can’t live without!
Umbrella or get wet?
Name something at an airport!
Popcorn sweet or salty?
Name a superpower!
Monday or homework?
Name something you do when you’re bored!
Toilet paper over or under?
Name a snack!
First or last?
Name something soft!`, 3: `
Head or heart?
Name a number from 1 to 10!
Truth or kindness?
Name a word that starts with Q!
Luck or skill?
Name an invention!
Quality or quantity?
Name something invisible!
Question or answer?
Name a shape!
The journey or the destination?
Name something from the future!
Rules or freedom?
Name a language!
Big city or tiny island?
Name something that takes a long time!
Speak or listen?
Name a feeling!
Famous or rich?
Name something you can’t touch!
Start or finish?
Name a word with double letters!
Alone or together?
Name something everybody wants!
Remember or forget?
Name a material!
Order or chaos?
Name something older than people!` },
  // Two Truths, One Lie: ideas for the one who tells
  lie: { 1: `
a pet you have or had
something you once broke
your favorite food
a place you have been to
something you can do really well
a time you got lost
something you’re afraid of
a prize you won
the funniest thing you ate
an animal you met
a toy you loved
something you found
somebody in your family
your last birthday
a sport you tried
something you do every morning
a time you fell down
something under your bed
a dream you had
the longest walk of your life
something you built
a song you can play or sing`, 2: `
a strange talent
your worst haircut
a trip that went wrong
something you collect or collected
a famous person you saw
a food you secretly hate
your first day at school
something you did only once
a rule in your family
the last time you were really scared
an injury with a silly story
a job you did or want
something you believed for years
a night without sleep
the best meal of your life
a stupid bet
a record you hold
something you lost in a strange place
a hobby nobody knows about
a time you were on stage
something you learned from a video
a funny misunderstanding
the most expensive thing you broke
an unusual neighbor
your weirdest dream
something you did in the dark
a lucky moment
an unlucky day
a language you know a few words of
a time you talked your way out of trouble`, 3: `
a decision that changed something
something about your name
a coincidence nobody believes
an opinion you changed
the oldest thing in your home
a story your family always tells
something you made up as a child
a letter, mail or message you’ll never forget
a skill you lost
a time you kept a secret
a mistake that was useful
something you know far too much about
a place you’d never go again
a plan that worked perfectly` },
  // Scribble Chain: what the first one draws
  scenes: { 1: `
a cat in a boat
a snowman at the beach
a dog with a hat
a pig with wings
a fish on a bike
a cow on the moon
a happy pizza
a monster that is afraid of a mouse
a bear eating ice cream
a penguin with an umbrella
a frog wearing a crown
a car made of cheese
a ghost in the bathtub
a snake with sneakers
a robot with flowers
a lion at the hairdresser
a tree with candy
an elephant in a tiny car
a duck with a guitar
a dinosaur in school
a very long sausage dog
a sheep in pajamas
a pirate with a teddy bear
an apple with a worm that waves
a rabbit driving a train
a giraffe in an elevator
a spider playing football
a king on the toilet
a sleeping sun
a mouse lifting weights
a banana with legs
a shark with a snorkel
a chicken in space
an owl with glasses
a crying onion
a monkey taking a photo
a dragon with a birthday cake
a snail in a race
a turtle with a rocket
a hedgehog with a balloon`, 2: `
a cat that gives a speech
two potatoes getting married
a zombie at the dentist
a vampire with a sunburn
an octopus washing the dishes
a llama on a roller coaster
a wizard who lost his broom
a mosquito with a backpack
a superhero stuck in a door
a goat stealing a bike
a flamingo at the gym
a horse in a taxi
an alien at the supermarket
a snowman in the sauna
a sloth winning a race
a teacher riding a dragon
a bear in a sleeping bag
aliens having a barbecue
a fish walking a dog
a grandma on a skateboard
a mermaid in a swimming pool
a knight scared of a chicken
a dog driving a school bus
a robot doing yoga
a pigeon stealing fries
a unicorn with a flat tire
a cow playing the violin
a hamster on a throne
a penguin stuck in a phone booth
a whale in a teacup
an egg afraid of a pan
two snails playing tennis
a raccoon with a treasure map
a mummy running out of toilet paper
a lion afraid of the vacuum cleaner
a ninja ordering pizza
a cactus that wants a hug
a banana slipping on a person
a dinosaur on a tiny scooter
a camel at the North Pole
an astronaut fishing for stars
a toaster with a cold
a king locked out of his castle
a squirrel with a safe full of nuts
a moose at a dance party
a sandwich looking in the mirror
a skeleton learning to swim
a giraffe with a very long scarf
a crocodile brushing its teeth
a cloud watering a flower
a chef chased by a tomato
a fox reading a bedtime story
a parrot as a pilot
a snail with a sports car
a duck that is late for work`, 3: `
Monday morning
a joke nobody understands
the end of the internet
a secret meeting of socks
bad luck on a lucky day
time flying
a plan that goes wrong
gravity taking a day off
an awkward silence
a dream inside a dream
a very polite storm
love at first bite
the last day of summer
a detective looking for himself
a shadow that is bored
too many cooks in the kitchen
a robot with feelings
a race between a clock and a calendar
the loudest whisper
a philosopher in a ball pit
homework from the future
a statue on its lunch break
a mirror with its own opinion
a traffic jam in the sky
an elephant nobody talks about` }
};
// ✏️ EDIT: True or Nonsense. First the sentence, then | and why. `yes` are true, `no` are nonsense
const FACTS = {
  1: { yes: `
Snails have thousands of tiny teeth. | They sit on the tongue, like a little file.
An octopus has three hearts. | Two for the gills, one for the rest.
Butterflies taste with their feet. | They land on a leaf and know if it’s good.
A giraffe’s tongue is dark, almost black. | That may protect it from the sun.
The sun is a star. | It only looks big because it’s so close.
Sea otters sometimes hold paws while they sleep. | So they don’t float apart.
There are purple carrots. | Long ago most carrots were purple or yellow.
Honey can stay good for hundreds of years. | It has too little water for germs.
Cows have best friends. | Next to them they feel calmer.
Every zebra has different stripes. | Like your fingerprints.
Hummingbirds can fly backwards. | No other bird does that so well.
Bees dance to tell the others where flowers are. | It’s called the waggle dance.
Sharks have no bones. | They have cartilage, like the tip of your nose.
Male seahorses carry the babies. | In a pouch on their belly.
Glass is made of sand. | The sand is melted at a very high heat.
Squirrels plant trees by accident. | They forget where they put their nuts.
Some penguins give each other a pebble as a present. | It’s for the nest.
Starfish have no brain. | They manage very well without one.`, no: `
Goldfish forget everything after three seconds. | They remember things for months.
Bats are blind. | They can see. They also find their way by sound.
Polar bears hunt penguins. | They live at opposite ends of the Earth.
Spiders are insects. | Insects have six legs, spiders have eight.
The moon makes its own light. | It only reflects the light of the sun.
Camels carry water in their humps. | It’s fat, a kind of lunch box.
Ostriches put their heads in the sand when they’re scared. | They run away, or lie down flat.
Dogs only see black and white. | They see blue and yellow, too.
Pineapples grow on trees. | They grow on a plant close to the ground.
Baby flamingos are pink. | They’re gray. The color comes from their food.
People and big dinosaurs lived at the same time. | About 65 million years lie between them.
Swallowed chewing gum stays in your belly for seven years. | It comes out again after a few days.
Owls can turn their heads all the way around. | Almost: three quarters of a circle.
The Amazon river is in Africa. | It’s in South America.
Mice love cheese more than anything. | They like seeds and sweet things better.
If you cut an earthworm in half, you get two worms. | With luck, one half survives.
Snakes close their eyes when they sleep. | They have no eyelids.
Cats are awake for most of the day. | They sleep about 12 to 16 hours.
A cloud weighs nothing. | A big one weighs as much as many elephants. It’s just spread out.` },
  2: { yes: `
Wombats make poop shaped like cubes. | So it doesn’t roll away.
A banana is a berry, but a strawberry isn’t. | At least for scientists.
On Venus, a day is longer than a year. | It turns around itself very slowly.
Astronauts get a little taller in space. | Nothing presses their back together.
The Eiffel Tower is taller in summer. | Metal grows a little when it’s warm.
Cats can’t taste sweet things. | They just don’t have the sense for it.
An ostrich’s eye is bigger than its brain. | It’s the biggest eye of all land animals.
Sharks lived on Earth before there were trees. | They are more than 400 million years old.
The unicorn is the national animal of Scotland. | It has been for hundreds of years.
Lightning is hotter than the surface of the sun. | About five times as hot.
Sound is faster in water than in air. | More than four times as fast.
Saturn could float in water. | If you found a bathtub that big.
You are a bit taller in the morning than in the evening. | During the day your back gets pressed together.
Tug of war was once an Olympic sport. | Until 1920.
People have played golf on the moon. | In 1971, with a homemade club.
Koalas have fingerprints that look like ours. | Even experts have to look closely.
Crocodiles can’t stick out their tongue. | It’s attached to the bottom of the mouth.
Potatoes have been grown in space. | In 1995, as the first vegetable.
Woolly mammoths were still alive when the pyramids were built. | A few, on a cold island in the north.
The first basketball players threw the ball into fruit baskets. | After every point somebody had to climb up and get it.
Before erasers, people used bread. | Soft bread crumbs rub out pencil lines.
There is an island in Japan full of rabbits. | Hundreds of them, and they love visitors.
In the Bahamas, pigs swim in the sea. | They live on an island and swim out to the boats.
Polar bears have black skin. | Under their white fur.
Antarctica is a desert. | It almost never rains or snows there.
Some snails can sleep for years. | They wait until it’s wet enough.
Apples float because a quarter of them is air. | That’s why you can fish for them.
A real moth once stopped a computer. | In 1947. They taped it into the notebook.
The ice pop was invented by an eleven-year-old. | He forgot his drink outside in the cold.
Your left lung is smaller than your right one. | It leaves room for your heart.
Owls can’t move their eyes. | That’s why they turn their heads so much.
Australia is wider than the moon. | About 4,000 against 3,500 kilometers.
Jellyfish are older than dinosaurs. | Hundreds of millions of years older.
You can write under water with a pencil. | Graphite doesn’t mind getting wet.`, no: `
You can see the Great Wall of China from the moon. | It’s long, but much too thin.
Bulls get angry because of the color red. | They hardly see red. It’s the waving that bothers them.
We only use ten percent of our brain. | We use all of it, just not all at once.
Lightning never strikes the same place twice. | Tall towers get hit many times a year.
Vikings had horns on their helmets. | That was made up for the theater, much later.
A baby has fewer bones than an adult. | It has more. Some grow together later.
You could hear an explosion in space. | Without air there is no sound.
Pencils have lead in them. | It’s graphite, and always was.
Olympic gold medals are made of pure gold. | They’re mostly silver with a thin gold coat.
You swallow eight spiders a year while you sleep. | Somebody made that up.
Peanuts are nuts. | They belong to the beans and grow under the ground.
It’s impossible to sneeze with your eyes open. | It’s just hard to stop them from closing.
Identical twins have the same fingerprints. | Even they have their own.
Raindrops look like tears. | They’re round. Big ones look like small buns.
Fortune cookies come from China. | They come from Japan and California.
Giraffes have more neck bones than people. | Both have seven. Theirs are just huge.
Your tongue has one spot for sweet and one for sour. | You taste everything everywhere on it.
All bees make honey. | Most kinds live alone and make none.
Crabs can only walk sideways. | Many can also walk forward. It’s just slower.
Your belly only makes noises when you’re hungry. | It works and rumbles all day.
Ants never sleep. | They take hundreds of tiny naps a day.
The Sahara is the biggest desert on Earth. | Antarctica is bigger. It’s a desert of ice.
Water in the sink always turns the other way in Australia. | A sink is too small for that.
Pluto is the ninth planet. | Since 2006 it counts as a dwarf planet.
There can be thunder without lightning. | Thunder is the sound of the lightning.` },
  3: { yes: `
Lemons float in water, but limes usually sink. | Limes are a bit heavier for their size.
On Mars, the sunset looks blue. | Because of the fine dust in the air.
There are more trees on Earth than stars in our galaxy. | About three trillion trees.
France has more time zones than any other country. | Because of its islands all over the world.
The word “robot” comes from a theater play. | A Czech one, about a hundred years ago.
The first fax machine is older than the telephone. | By more than thirty years.
There are more ways to play a chess game than atoms we can see in the universe. | Nobody will ever play them all.
Diamonds can burn. | They’re made of carbon, like coal.
Some dinosaurs had feathers. | Birds are their relatives.
The dot on the letter i has a name. | It’s called a tittle.
A domino can knock over one that is bigger than itself. | About one and a half times its size.
Sloths can hold their breath longer than dolphins. | Up to 40 minutes.
Seen from space, the sun is white. | Our air makes it look yellow.
Oxford University is older than the Aztec Empire. | People were already teaching there around 1096.
Every year the moon moves a little further away. | Almost four centimeters.
The shortest war in history was over in less than an hour. | It was in 1896.
There is a village that is simply called Å. | In Norway. There are even several.
Ketchup was once sold as medicine. | In the 1830s, as pills.
A rainbow is really a full circle. | From an airplane you can sometimes see all of it.
If you mix 52 cards well, nobody has ever had them in this order. | Almost certainly. There are far too many orders.
Mount Everest still grows a little every year. | A few millimeters.
The microwave oven was invented thanks to melted chocolate. | It melted in an engineer’s pocket.`, no: `
In chess, the queen was always the strongest piece. | For hundreds of years she could only move one step.
The Romans had their own sign for zero. | They simply had none.
Science has proved that sugar makes children wild. | Tests couldn’t find it.
The Earth is a perfect ball. | It’s a bit thicker around the middle.
Cracking your fingers makes them sick. | It’s only gas bubbles popping.
People have exactly five senses. | There’s also balance, warmth and a few more.
Reading in bad light ruins your eyes forever. | They only get tired.
Your hair grows back thicker when you shave it. | The tips are blunt, so it only feels that way.
Venus is cold because it’s covered in clouds. | It’s the hottest planet. The clouds keep the heat in.
Tulips first grew in the Netherlands. | They came from the mountains of Central Asia.
In the Middle Ages everybody thought the Earth was flat. | The old Greeks already knew that it’s round, and people read their books.
You lose most of your body heat through your head. | Only about as much as its size.
Coffee is made from beans. | They’re the seeds of a kind of cherry.
Tomatoes are vegetables for a scientist. | They’re fruits. Botanically even berries.
The North Star is the brightest star in the night sky. | That is Sirius. The North Star is only in place 48 or so.
Chameleons change color mostly to hide. | They mostly show their mood and warm up.` }
};
const Cards = (() => {
  const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean), done = {};
  const list = (id, levels) => levels.flatMap(lv => done[id + lv] = done[id + lv] || lines(CARDS[id][lv]).map(t => {
    const c = { t, lv }; if (id === 'rather') [c.a, c.b] = t.split('|').map(x => x.trim()); return c;
  }));
  const facts = levels => levels.flatMap(lv => done['f' + lv] = done['f' + lv] || ['yes', 'no'].flatMap(k => lines(FACTS[lv][k]).map(x => { const [t, why] = x.split('|').map(y => y.trim()); return { t, why, yes: k === 'yes', lv }; })));
  return { list, facts, kinds: Object.keys(CARDS) };
})();
if (typeof module !== 'undefined') module.exports = { CARDS, FACTS, Cards };
