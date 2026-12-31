'use strict';
// ✏️ EDIT: the ready wheels. Each line: name, choices. With { } a wheel can have more: parts (w = chance, to = the next wheel), more wheels, after a spin…
const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const READY = {
  'Decide': {
    'Yes / No': ['Yes', 'No'],
    'Coin flip': ['Heads 🪙', 'Tails 🪙'],
    'Yes, no, maybe': ['Yes', 'No', 'Maybe', 'Ask again', 'Yes!', 'Not today'],
    '1–10': nums(1, 10),
    '1–100': nums(1, 100),
    'Letters': [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    'Days': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    'Months': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    'Colors': { list: ['Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple', 'Pink', 'Brown', 'Black'], colors: ['#d92b3a', '#e8731a', '#ffc21a', '#1c8a4a', '#0b8280', '#1766dc', '#7446dc', '#e0559b', '#7a4a2a', '#23283a'] },
    'Rock, paper, scissors': ['✊ Rock', '✋ Paper', '✌️ Scissors'],
  },
  'Food': {
    'Dinner': ['🍕 Pizza', '🌮 Tacos', '🍝 Pasta', '🍣 Sushi', '🍔 Burgers', '🥗 Salad', '🍜 Noodles', '🍗 Chicken'],
    'Dinner, step by step': { list: ['Italian', 'Mexican', 'Japanese', 'Indian', 'At home'], to: { Italian: 'Italian food', Mexican: 'Mexican food', Japanese: 'Japanese food', Indian: 'Indian food', 'At home': 'Cook at home' }, about: 'leads to 5 more wheels' },
    'Pizza toppings': ['Mushrooms', 'Olives', 'Extra cheese', 'Peppers', 'Onions', 'Tomatoes', 'Corn', 'Pineapple', 'Spinach', 'Salami'],
    'Snacks': ['🍎 Apple', '🍿 Popcorn', '🥨 Pretzels', '🍌 Banana', '🧀 Cheese', '🍪 Cookies', '🥕 Carrots', '🥜 Nuts'],
    'Ice cream': ['Vanilla', 'Chocolate', 'Strawberry', 'Mint', 'Lemon', 'Mango', 'Caramel', 'Hazelnut'],
  },
  'Fun': {
    'What to do': ['🎮 Play a game', '📚 Read', '🚶 Go for a walk', '🎨 Draw something', '🎧 Listen to music', '🧹 Clean up', '💻 Code something', '🎬 Watch a movie'],
    'Which game?': ['🧩 Block Pop', '🪐 Merge Drop', '🔤 Word Hunt', '🌙 Night Swarm', '🎈 Sky Hop', '🐍 Snake', '🔢 2048', '♟️ Chess'],
    'Truth or dare': { list: ['Truth', 'Dare'], to: { Truth: 'Truth', Dare: 'Dare' }, about: 'leads to 2 more wheels' },
    'Truth': ['Best day of your life?', 'What are you afraid of?', 'Worst haircut?', 'A song you secretly like?', 'Funniest thing you did as a kid?', 'What makes you laugh every time?', 'Your strangest dream?', 'What would you do with a day off?'],
    'Dare': ['Talk like a robot for 1 minute', 'Dance without music', 'Walk like a penguin', 'Say the alphabet backwards', 'Sing your last message', 'Do 10 jumps', 'Make up a poem about socks', 'Balance a book on your head'],
    'Act it out': ['Brushing teeth', 'Flying a kite', 'Riding a horse', 'A cat waking up', 'Building a tent', 'Eating spaghetti', 'Losing a shoe', 'Walking on the moon', 'Taking a selfie', 'A robot dancing', 'Fishing', 'Opening a present'],
    'Draw this': ['A cat in space', 'Your dream house', 'A sleepy dragon', 'Shoes with wings', 'A tiny city', 'A robot chef', 'An angry cloud', 'A fish on a bike', 'The last thing you ate', 'A tree with doors'],
    'Story maker': { list: ['A brave snail', 'A tired wizard', 'Two best friends', 'A lost robot', 'A clever crow', 'The new kid'], more: [['finds a secret door', 'loses a shoe', 'learns to fly', 'gets a strange letter', 'wins a race', 'wakes up tiny'], ['in a snowy city', 'at the bottom of the sea', 'on a night train', 'in the school kitchen', 'on the moon', 'in a talking forest']], about: '3 wheels at once' },
    'Creature maker': { list: ['Cat', 'Frog', 'Owl', 'Shark', 'Snail', 'Horse', 'Bat', 'Penguin'], more: [['with wings', 'with six legs', 'made of glass', 'as big as a bus', 'with a long tail', 'made of clouds'], ['that loves pizza', 'that can sing', 'that hides in shoes', 'that glows at night', 'that is always late', 'that collects spoons']], about: '3 wheels at once' },
  },
  'School': {
    'Subjects': ['Math', 'English', 'Science', 'History', 'Geography', 'Art', 'Music', 'Sports', 'Languages', 'Computers'],
    'Brain break': ['Stretch for 1 minute', 'Stand on one leg', '10 deep breaths', 'Drink some water', 'Look out of the window', 'Shake your arms', 'Smile at somebody', 'Close your eyes for 30 seconds'],
    'Class jobs': ['Clean the board', 'Water the plants', 'Hand out papers', 'Close the windows', 'Collect the books', 'Turn off the lights', 'Tidy the shelf', 'Be the line leader'],
    'Times tables': nums(2, 12).map(n => n + ' times'),
    'Continents': ['Africa', 'Antarctica', 'Asia', 'Australia', 'Europe', 'North America', 'South America'],
    'Quick warm-up': ['10 squats', '15 jumping jacks', '20 seconds plank', '8 push-ups', '30 seconds running in place', '10 lunges', '20 high knees'],
  },
  'At home': {
    'Who does it?': ['Wash the dishes', 'Take out the trash', 'Vacuum', 'Clean the bathroom', 'Cook dinner', 'Feed the pet', 'Fold the laundry', 'Day off!'],
    'Family night': ['Board game', 'Movie', 'Cook together', 'Evening walk', 'Card game', 'Old photos', 'Build a pillow fort', 'Everybody picks a song'],
    'Weekend': ['Go swimming', 'Visit friends', 'Bake a cake', 'Ride a bike', 'Go to the library', 'Have a picnic', 'Try a new sport', 'Do nothing at all'],
    'Example names': { list: ['Ann', 'Ben', 'Carla', 'David', 'Emma', 'Finn', 'Grace', 'Hugo', 'Ida', 'Jonas', 'Kim', 'Leo', 'Mia', 'Noah', 'Olga', 'Paul', 'Rosa', 'Sam', 'Tina', 'Victor'] },
  },
  '': {   // (only reached from other wheels)
    'Italian food': ['Pizza', 'Spaghetti', 'Lasagna', 'Risotto', 'Gnocchi', 'Ravioli'], 'Mexican food': ['Tacos', 'Burritos', 'Quesadillas', 'Nachos', 'Enchiladas'], 'Japanese food': ['Sushi', 'Ramen', 'Udon', 'Rice bowl', 'Gyoza'],
    'Indian food': ['Curry', 'Biryani', 'Dal', 'Samosas', 'Naan with something'], 'Cook at home': ['Omelette', 'Soup', 'Pancakes', 'Fried rice', 'Sandwiches', 'Whatever is in the fridge'],
  },
};
const QUICK = ['Yes / No', 'Coin flip', 'Dinner', '1–10', 'What to do', 'Which game?'];   // (these stand right on the page)
