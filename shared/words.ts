/**
 * Categorized word bank for the drawing game.
 *
 * Organized by category for readability and mixed difficulty; flattened and
 * de-duplicated into WORDS below, which is the only thing WordProvider
 * implementations consume. Swapping this file for a database- or API-backed
 * source later only requires producing the same `string[]` shape.
 */

const ANIMALS = [
    "Lion", "Tiger", "Elephant", "Giraffe", "Zebra", "Monkey", "Gorilla",
    "Kangaroo", "Panda", "Koala", "Rhino", "Hippo", "Crocodile", "Alligator",
    "Penguin", "Dolphin", "Whale", "Shark", "Octopus", "Jellyfish",
    "Starfish", "Crab", "Lobster", "Turtle", "Snake", "Lizard", "Chameleon",
    "Frog", "Toad", "Owl", "Eagle", "Parrot", "Peacock", "Flamingo",
    "Ostrich", "Bat", "Fox", "Wolf", "Bear", "Polar Bear", "Deer", "Moose",
    "Beaver", "Otter", "Squirrel", "Rabbit", "Hedgehog", "Raccoon", "Skunk",
    "Camel", "Llama", "Donkey", "Horse", "Cow", "Pig", "Sheep", "Goat",
    "Chicken", "Duck", "Goose", "Turkey", "Bee", "Butterfly", "Spider",
    "Ant", "Ladybug", "Snail", "Worm", "Scorpion", "Seahorse", "Walrus",
    "Seal", "Sloth", "Armadillo", "Porcupine", "Peacock Feather", "Cheetah",
    "Leopard", "Hyena", "Buffalo", "Antelope", "Falcon", "Vulture",
    "Woodpecker", "Hummingbird", "Swan", "Pelican", "Stork",
];

const FOOD = [
    "Pizza", "Burger", "Hotdog", "Taco", "Burrito", "Sushi", "Noodles",
    "Spaghetti", "Pancake", "Waffle", "Donut", "Cupcake", "Cookie", "Cake",
    "Ice Cream", "Chocolate", "Popcorn", "Sandwich", "Salad", "Soup",
    "Steak", "Bacon", "Egg", "Cheese", "Bread", "Butter", "Honey", "Jam",
    "Pretzel", "Pickle", "Popsicle", "Lollipop", "Candy", "Milkshake",
    "Smoothie", "Coffee", "Tea", "Juice", "Watermelon", "Pineapple",
    "Strawberry", "Grapes", "Orange", "Lemon", "Banana", "Apple", "Mango",
    "Cherry", "Peach", "Pear", "Coconut", "Carrot", "Broccoli", "Corn",
    "Potato", "Onion", "Garlic", "Mushroom", "Pumpkin", "Avocado",
    "Cucumber", "Pasta", "Dumpling", "Pretzel Stick", "Croissant", "Bagel",
    "Muffin", "Pie", "Nachos", "French Fries", "Meatball", "Omelette",
    "Yogurt", "Cereal", "Peanut Butter", "Marshmallow", "Caramel",
    "Gingerbread", "Fried Rice", "Ramen", "Pretzel Twist", "Lemonade",
];

const OBJECTS = [
    "Chair", "Table", "Sofa", "Lamp", "Mirror", "Clock", "Window", "Door",
    "Key", "Lock", "Umbrella", "Backpack", "Suitcase", "Wallet", "Glasses",
    "Watch", "Ring", "Necklace", "Crown", "Hat", "Scarf", "Gloves", "Boots",
    "Shoe", "Sock", "Shirt", "Jacket", "Belt", "Button", "Zipper",
    "Scissors", "Needle", "Thread", "Hammer", "Screwdriver", "Wrench",
    "Ladder", "Bucket", "Broom", "Mop", "Candle", "Matchstick", "Flashlight",
    "Battery", "Magnet", "Telescope", "Microscope", "Compass", "Map",
    "Globe", "Book", "Pencil", "Pen", "Eraser", "Ruler", "Calculator",
    "Envelope", "Stamp", "Newspaper", "Calendar", "Basket", "Blanket",
    "Pillow", "Curtain", "Carpet", "Vase", "Frame", "Painting", "Statue",
    "Trophy Cup", "Barrel", "Crate", "Rope", "Chain", "Nail", "Bolt", "Gear",
    "Wheel", "Anchor Chain", "Trumpet Case", "Toolbox", "Fan",
];

const NATURE = [
    "Mountain", "Volcano", "Waterfall", "River", "Ocean", "Lake", "Desert",
    "Forest", "Jungle", "Island", "Beach", "Cave", "Cliff", "Valley",
    "Canyon", "Glacier", "Iceberg", "Cloud", "Rainbow", "Thunder",
    "Lightning", "Tornado", "Hurricane", "Snowflake", "Snowman", "Sun",
    "Moon", "Star", "Planet", "Comet", "Meteor", "Galaxy", "Tree", "Flower",
    "Rose", "Sunflower", "Cactus", "Leaf", "Branch", "Root", "Seed",
    "Grass", "Bush", "Vine", "Coral", "Sand", "Rock", "Stone", "Crystal",
    "Diamond", "Gold", "Fire", "Smoke", "Ash", "Fog", "Rain", "Puddle",
    "Frost", "Dew", "Eclipse", "Solar System", "Constellation", "Aurora",
    "Reef", "Swamp", "Meadow", "Oasis", "Dune", "Geyser",
];

const TECH = [
    "Computer", "Laptop", "Keyboard", "Mouse", "Monitor", "Printer",
    "Camera", "Phone", "Tablet", "Headphones", "Speaker", "Microphone",
    "Television", "Remote", "Router", "Robot", "Drone", "Satellite",
    "Rocket", "Spaceship", "Astronaut", "Alien", "UFO", "Charger", "Cable",
    "Lightbulb", "Fan Blade", "Air Conditioner", "Refrigerator", "Microwave",
    "Toaster", "Blender", "Vacuum Cleaner", "Washing Machine", "Dishwasher",
    "Smartwatch", "Joystick", "Console", "Circuit Board", "Antenna",
    "Server", "Webcam", "Projector", "Calculator Watch", "Solar Panel",
    "Battery Pack", "Radio",
];

const SPORTS = [
    "Football", "Soccer Ball", "Basketball", "Baseball", "Tennis Racket",
    "Golf Club", "Hockey Stick", "Volleyball", "Rugby Ball", "Cricket Bat",
    "Boxing Glove", "Wrestling", "Swimming", "Diving", "Surfing", "Skiing",
    "Snowboarding", "Skateboarding", "Cycling", "Running", "Marathon",
    "Archery", "Fencing", "Karate", "Judo", "Yoga", "Gymnastics", "Bowling",
    "Darts", "Billiards", "Chess", "Poker", "Racing", "Sailing", "Rowing",
    "Climbing", "Hiking", "Fishing Rod", "Camping Tent", "Parachute",
    "Skydiving", "Trophy", "Medal", "Whistle", "Referee",
];

const FANTASY = [
    "Dragon", "Unicorn", "Wizard", "Witch", "Fairy", "Mermaid", "Ghost",
    "Vampire", "Zombie", "Werewolf", "Goblin", "Troll", "Giant", "Dwarf",
    "Elf", "Knight", "Castle", "Sword", "Shield", "Armor", "Throne", "Wand",
    "Potion", "Spellbook", "Cauldron", "Genie", "Phoenix", "Griffin",
    "Centaur", "Pegasus", "Sphinx", "Mummy", "Skeleton", "Pirate",
    "Treasure Chest", "Anchor", "Magic Carpet", "Crystal Ball",
];

const PROFESSIONS = [
    "Doctor", "Nurse", "Teacher", "Firefighter", "Police Officer", "Chef",
    "Farmer", "Painter", "Musician", "Singer", "Dancer", "Actor",
    "Scientist", "Engineer", "Pilot", "Dentist", "Lawyer", "Judge",
    "Soldier", "Sailor", "Fisherman", "Carpenter", "Plumber", "Electrician",
    "Mechanic", "Photographer", "Journalist", "Waiter", "Barber",
    "Librarian", "Athlete", "Coach", "Clown", "Magician", "Astronomer",
];

const VEHICLES = [
    "Car", "Truck", "Bus", "Bicycle", "Motorcycle", "Train", "Subway",
    "Tram", "Airplane", "Helicopter", "Submarine", "Boat", "Ship", "Yacht",
    "Canoe", "Kayak", "Tractor", "Bulldozer", "Crane", "Ambulance",
    "Fire Truck", "Police Car", "Taxi", "Scooter", "Wheelchair", "Wagon",
    "Sled", "Rickshaw", "Cable Car", "Hot Air Balloon", "Glider", "Jetpack",
];

const EVERYDAY = [
    "Birthday", "Party", "Gift", "Balloon", "Fireworks", "Wedding",
    "Graduation", "Vacation", "Passport", "Ticket", "Luggage", "Hotel",
    "Restaurant", "Kitchen", "Bedroom", "Bathroom", "Garden", "Fence",
    "Gate", "Bridge", "Tunnel", "Road", "Traffic Light", "Stop Sign",
    "Sidewalk", "Playground", "Swing Set", "Slide", "Seesaw", "Trampoline",
    "Kite", "Puppet", "Doll", "Teddy Bear", "Puzzle", "Domino", "Dice",
    "Playing Cards", "Marbles", "Yo-Yo", "Frisbee", "Boomerang",
    "Slingshot", "Trumpet", "Guitar", "Piano", "Violin", "Drum", "Flute",
    "Harp", "School Bus", "Report Card", "Homework", "Umbrella Stand",
];

const ALL = [
    ...ANIMALS,
    ...FOOD,
    ...OBJECTS,
    ...NATURE,
    ...TECH,
    ...SPORTS,
    ...FANTASY,
    ...PROFESSIONS,
    ...VEHICLES,
    ...EVERYDAY,
];

export const WORDS: string[] = [...new Set(ALL)];
