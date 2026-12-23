// Problems and messages for every ScreenGuard client. Plain JSON after the "=": build.mjs copies it to windows/sync/bank.json.
// Templates: v = random whole numbers [from, to] or {"of": [...]}, d = values worked out from them, a = the answer.
// d and a are in postfix: "a b * c +" is a × b + c. h = a hint. shared/problems.js and windows/sync/problems.py read this.
export const BANK =
{
"names": ["Maya", "Sam", "Leo", "Ana", "Omar", "Priya", "Jade", "Theo", "Lina", "Kai", "Nora", "Eli"],
"math": {
 "easy": [
  {"t": "{a} + {b} =", "v": {"a": [25, 89], "b": [16, 69]}, "a": "a b +"},
  {"t": "{n} − {b} =", "v": {"r": [14, 59], "b": [16, 39]}, "d": {"n": "r b +"}, "a": "r"},
  {"t": "{a} × {b} =", "v": {"a": [4, 9], "b": [6, 9]}, "a": "a b *"},
  {"t": "{n} ÷ {b} =", "v": {"r": [4, 9], "b": [3, 9]}, "d": {"n": "r b *"}, "a": "r"}
 ],
 "medium": [
  {"t": "{a} + {b} =", "v": {"a": [115, 389], "b": [47, 198]}, "a": "a b +"},
  {"t": "{n} − {b} =", "v": {"r": [47, 189], "b": [58, 197]}, "d": {"n": "r b +"}, "a": "r"},
  {"t": "{a} × {b} =", "v": {"a": [12, 19], "b": [4, 9]}, "a": "a b *"},
  {"t": "{n} ÷ {b} =", "v": {"r": [11, 19], "b": [4, 9]}, "d": {"n": "r b *"}, "a": "r"},
  {"t": "{a} + {b} × {c} =", "v": {"a": [12, 49], "b": [4, 9], "c": [3, 9]}, "a": "b c * a +", "h": "Multiply first."},
  {"t": "{p}% of {n} =", "v": {"p": {"of": [10, 20, 25, 50]}, "k": [2, 12]}, "d": {"n": "k 20 *"}, "a": "p n * 100 /"},
  {"t": "{a}² =", "v": {"a": [6, 13]}, "a": "a a *"}
 ],
 "hard": [
  {"t": "{a} × {b} =", "v": {"a": [16, 39], "b": [12, 19]}, "a": "a b *"},
  {"t": "{p}% of {n} =", "v": {"p": {"of": [15, 35, 45, 60, 85]}, "k": [4, 18]}, "d": {"n": "k 20 *"}, "a": "p n * 100 /"},
  {"t": "{a} × {b} − {c} =", "v": {"a": [6, 9], "b": [12, 19], "c": [17, 59]}, "a": "a b * c -"},
  {"t": "{a}! =", "v": {"a": [4, 6]}, "a": "a !", "h": "! means multiply all the way down: 4! = 4 × 3 × 2 × 1"},
  {"t": "{a}! ÷ {b}! =", "v": {"a": [6, 10]}, "d": {"b": "a 2 -"}, "a": "a a 1 - *", "h": "Write both out. Most of it cancels."},
  {"t": "{a}! + {b} =", "v": {"a": [3, 5], "b": [14, 88]}, "a": "a ! b +", "h": "4! = 4 × 3 × 2 × 1"},
  {"t": "√{n} =", "v": {"a": [12, 25]}, "d": {"n": "a a *"}, "a": "a", "h": "Which number times itself gives this?"},
  {"t": "√{n} × {b} =", "v": {"a": [7, 15], "b": [6, 12]}, "d": {"n": "a a *"}, "a": "a b *"},
  {"t": "√{n} + √{m} =", "v": {"a": [7, 16], "b": [5, 14]}, "d": {"n": "a a *", "m": "b b *"}, "a": "a b +"},
  {"t": "∛{n} =", "v": {"a": [3, 10]}, "d": {"n": "a 3 ^"}, "a": "a", "h": "Which number, used three times in a multiplication, gives this?"},
  {"t": "log₂ {n} =", "v": {"a": [4, 10]}, "d": {"n": "2 a ^"}, "a": "a", "h": "2 to what power gives this number?"},
  {"t": "log₃ {n} =", "v": {"a": [2, 6]}, "d": {"n": "3 a ^"}, "a": "a", "h": "3 to what power gives this number?"},
  {"t": "log₁₀ {n} + {b} =", "v": {"a": [2, 6], "b": [8, 40]}, "d": {"n": "10 a ^"}, "a": "a b +", "h": "log₁₀ counts the zeros: log₁₀ 100 = 2"},
  {"t": "log₂ {n} × log₅ {m} =", "v": {"a": [3, 8], "b": [2, 4]}, "d": {"n": "2 a ^", "m": "5 b ^"}, "a": "a b *", "h": "log₂ 8 = 3, because 2³ = 8"},
  {"t": "{a}² − {b}² =", "v": {"a": [11, 20], "b": [5, 10]}, "a": "a a * b b * -"},
  {"t": "{a}³ =", "v": {"a": [4, 9]}, "a": "a 3 ^"},
  {"t": "{a}x + {b} = {n}, so x =", "v": {"a": [3, 9], "x": [6, 15], "b": [7, 39]}, "d": {"n": "a x * b +"}, "a": "x"},
  {"t": "{a}(x − {b}) = {n}, so x =", "v": {"a": [3, 8], "r": [4, 12], "b": [3, 15]}, "d": {"n": "a r *"}, "a": "r b +"}
 ]
},
"words": {
 "easy": [
  {"t": "{name} reads {a} pages a night. After {b} nights, there are {c} pages left. How many pages does the book have?", "v": {"a": [8, 19], "b": [3, 7], "c": [5, 40]}, "a": "a b * c +"},
  {"t": "{name} has {a} stickers, gives away {b} and then buys {c} more. How many stickers does {name} have now?", "v": {"a": [40, 90], "b": [11, 35], "c": [5, 30]}, "a": "a b - c +"},
  {"t": "A box holds {a} eggs. How many eggs are in {b} boxes?", "v": {"a": {"of": [6, 10, 12]}, "b": [4, 9]}, "a": "a b *"},
  {"t": "{n} cookies are shared equally by {b} friends. How many does each friend get?", "v": {"q": [4, 12], "b": [3, 8]}, "d": {"n": "q b *"}, "a": "q"},
  {"t": "{name} spends {a} minutes on videos in the morning and {b} minutes at night. How many minutes is that in total?", "v": {"a": [15, 55], "b": [25, 85]}, "a": "a b +"},
  {"t": "A bus has {a} people on it. {b} get off and {c} get on. How many people are on the bus now?", "v": {"a": [25, 50], "b": [6, 20], "c": [3, 18]}, "a": "a b - c +"},
  {"t": "{name} is {a} years old. {name2} is {b} years older. How old will {name2} be in {c} years?", "v": {"a": [9, 30], "b": [3, 12], "c": [4, 15]}, "a": "a b + c +"},
  {"t": "A ticket costs ${a}. How many dollars do {b} tickets cost?", "v": {"a": [7, 15], "b": [4, 8]}, "a": "a b *"},
  {"t": "{name} walks {a} blocks to school and the same {a} blocks home. How many blocks is that in {b} school days?", "v": {"a": [3, 9], "b": [3, 5]}, "a": "a 2 * b *"},
  {"t": "{name} had ${n}, bought a book, and has ${r} left. How many dollars was the book?", "v": {"r": [12, 45], "b": [8, 29]}, "d": {"n": "r b +"}, "a": "b"}
 ],
 "medium": [
  {"t": "A jacket costs ${n}, but today it's {p}% off. What is the new price in dollars?", "v": {"k": [2, 8], "p": {"of": [10, 20, 25, 50]}}, "d": {"n": "k 20 *"}, "a": "n n p * 100 / -"},
  {"t": "{name} buys {a} notebooks at ${b} each and pays with a $100 bill. How many dollars come back?", "v": {"a": [4, 9], "b": [3, 9]}, "a": "100 a b * -"},
  {"t": "A train travels {a} miles every hour. How many miles does it go in {b} hours?", "v": {"a": [45, 75], "b": [3, 6]}, "a": "a b *"},
  {"t": "{name} saves ${a} every week. How many weeks does it take to save ${n}?", "v": {"a": [12, 25], "q": [4, 9]}, "d": {"n": "a q *"}, "a": "q"},
  {"t": "A garden has {a} rows with {b} plants in each. After a storm, {c} plants are lost. How many are left?", "v": {"a": [8, 14], "b": [7, 12], "c": [9, 40]}, "a": "a b * c -"},
  {"t": "{name} scrolls for {a} minutes a day. How many minutes is that in a week?", "v": {"a": [25, 95]}, "a": "a 7 *"},
  {"t": "Three friends split a ${n} bill equally, and each of them adds a ${b} tip. How many dollars does each one pay?", "v": {"q": [14, 32], "b": [2, 6]}, "d": {"n": "q 3 *"}, "a": "q b +"},
  {"t": "{name} ran {a} laps on Monday, twice as many on Tuesday, and {b} on Wednesday. How many laps is that altogether?", "v": {"a": [6, 15], "b": [5, 19]}, "a": "a 3 * b +"},
  {"t": "A rectangle is {a} cm long and {b} cm wide. How many centimeters is it all the way around?", "v": {"a": [14, 38], "b": [6, 13]}, "a": "a b + 2 *"},
  {"t": "A tank holds {n} liters and drains {b} liters a minute. How many liters are left after {c} minutes?", "v": {"q": [15, 25], "b": [6, 12], "c": [5, 12]}, "d": {"n": "q b *"}, "a": "q c - b *"}
 ],
 "hard": [
  {"t": "{name} is {k} times as old as {name2}. Together they are {n} years old. How old is {name2}?", "v": {"k": {"of": [3, 4, 5]}, "x": [6, 14]}, "d": {"n": "k 1 + x *"}, "a": "x"},
  {"t": "A car goes {a} miles on a gallon of gas, and gas costs ${b} a gallon. How many dollars does it cost to drive {n} miles?", "v": {"a": [25, 40], "b": [3, 5], "q": [5, 12]}, "d": {"n": "a q *"}, "a": "q b *"},
  {"t": "{a} machines make {n} parts an hour. At the same speed, how many parts would {b} machines make in an hour?", "v": {"a": [3, 6], "r": [12, 25], "b": [7, 12]}, "d": {"n": "a r *"}, "a": "r b *"},
  {"t": "The average of three numbers is {m}. Two of them are {a} and {b}. What is the third?", "v": {"m": [32, 50], "a": [20, 45], "b": [20, 45]}, "a": "m 3 * a - b -"},
  {"t": "A rectangle has an area of {n} square feet, and one side is {a} feet long. How many feet is it all the way around?", "v": {"a": [6, 12], "b": [13, 19]}, "d": {"n": "a b *"}, "a": "a b + 2 *"},
  {"t": "{name} had ${n} and spent {p}% of it. How many dollars are left?", "v": {"k": [4, 15], "p": {"of": [15, 35, 45, 65]}}, "d": {"n": "k 20 *"}, "a": "n n p * 100 / -"},
  {"t": "A shop raises a ${n} price by {p}%, then takes ${c} off. What is the final price in dollars?", "v": {"k": [3, 9], "p": {"of": [15, 20, 25, 30]}, "c": [5, 15]}, "d": {"n": "k 20 *"}, "a": "n n p * 100 / + c -"},
  {"t": "In how many different orders can {a} people stand in a line?", "v": {"a": [3, 5]}, "a": "a !"},
  {"t": "Two trains are {n} miles apart and head straight for each other at {a} and {b} miles an hour. After how many hours do they meet?", "v": {"a": [40, 65], "b": [45, 70], "x": [2, 5]}, "d": {"n": "a b + x *"}, "a": "x"},
  {"t": "{a} people are in a room, and everyone shakes hands once with everyone else. How many handshakes is that?", "v": {"a": [5, 12]}, "a": "a a 1 - * 2 /"},
  {"t": "Three whole numbers in a row add up to {n}. What is the smallest of them?", "v": {"x": [14, 60]}, "d": {"n": "x 3 * 3 +"}, "a": "x"}
 ]
},
"patterns": {
 "easy": [
  {"t": "{a}, {b}, {c}, {e}, ?", "v": {"a": [2, 20], "s": [3, 12]}, "d": {"b": "a s +", "c": "b s +", "e": "c s +"}, "a": "e s +"},
  {"t": "{e}, {c}, {b}, {a}, ?", "v": {"r": [2, 20], "s": [3, 9]}, "d": {"a": "r s +", "b": "a s +", "c": "b s +", "e": "c s +"}, "a": "r"},
  {"t": "{a}, {b}, {c}, {e}, ?", "v": {"a": [2, 9]}, "d": {"b": "a 2 *", "c": "b 2 *", "e": "c 2 *"}, "a": "e 2 *"}
 ],
 "medium": [
  {"t": "{a}, {b}, {c}, {e}, ?", "v": {"a": [2, 6]}, "d": {"b": "a 3 *", "c": "b 3 *", "e": "c 3 *"}, "a": "e 3 *"},
  {"t": "{a}, {b}, {c}, {e}, ?", "v": {"a": [2, 20], "s": [2, 5]}, "d": {"b": "a s +", "c": "b s 2 * +", "e": "c s 3 * +"}, "a": "e s 4 * +", "h": "Look at how much it grows each time."},
  {"t": "{a}, {b}, {c}, {e}, {f}, ?", "v": {"a": [4, 20], "u": [7, 12], "w": [2, 5]}, "d": {"b": "a u +", "c": "b w -", "e": "c u +", "f": "e w -"}, "a": "f u +", "h": "Two steps take turns."},
  {"t": "{e}, {c}, {b}, {a}, ?", "v": {"r": [3, 9]}, "d": {"a": "r 2 *", "b": "a 2 *", "c": "b 2 *", "e": "c 2 *"}, "a": "r"}
 ],
 "hard": [
  {"t": "{a}, {b}, {c}, {e}, {f}, ?", "v": {"a": [2, 7], "b": [3, 9]}, "d": {"c": "a b +", "e": "b c +", "f": "c e +"}, "a": "e f +", "h": "Try adding neighbors."},
  {"t": "{b}, {c}, {e}, {f}, ?", "v": {"a": [2, 8], "k": [1, 9]}, "d": {"b": "a a * k +", "c": "a 1 + 2 ^ k +", "e": "a 2 + 2 ^ k +", "f": "a 3 + 2 ^ k +"}, "a": "a 4 + 2 ^ k +", "h": "Think of square numbers."},
  {"t": "{a}, {b}, {c}, {e}, ?", "v": {"a": [3, 9], "k": [1, 2]}, "d": {"b": "a 2 * k -", "c": "b 2 * k -", "e": "c 2 * k -"}, "a": "e 2 * k -", "h": "Doubling, almost."},
  {"t": "{b}, {c}, {e}, {f}, ?", "v": {"a": [1, 4]}, "d": {"b": "a 3 ^", "c": "a 1 + 3 ^", "e": "a 2 + 3 ^", "f": "a 3 + 3 ^"}, "a": "a 4 + 3 ^", "h": "Think of cubes: 2 × 2 × 2 = 8"},
  {"t": "{a}, {b}, {c}, {e}, {f}, ?", "v": {"a": [2, 6], "k": [2, 5]}, "d": {"b": "a 2 *", "c": "b k +", "e": "c 2 *", "f": "e k +"}, "a": "f 2 *", "h": "Two different steps take turns."}
 ]
},
"reading": {
 "easy": [
  ["Sam planned to run on Tuesday, but it rained, so the run moved to two days later.", "What day did Sam run?", "Thursday", "Tuesday", "Wednesday", "Friday"],
  ["Nora put the milk in the fridge, the bread in the cupboard and the bananas in a bowl on the table.", "Where are the bananas?", "On the table", "In the fridge", "In the cupboard", "In a bag"],
  ["The library opens at 9 on weekdays. On Saturdays it opens an hour later, and on Sundays it stays closed.", "When does it open on Saturday?", "10", "9", "8", "It stays closed"],
  ["Kai has a red bike, a blue helmet and a green backpack. The bike was a present, and Kai bought the rest.", "What color was the present?", "Red", "Blue", "Green", "Yellow"],
  ["Three friends ordered lunch. Ana had soup, Leo had a sandwich, and Priya had the same as Ana.", "What did Priya have?", "Soup", "A sandwich", "Salad", "Nothing"],
  ["The cat slept on the chair all morning. When the dog came in, the cat jumped onto the shelf and stayed there.", "Where was the cat in the end?", "On the shelf", "On the chair", "Outside", "Under the table"],
  ["Theo missed the 8:10 bus and took the next one, twenty minutes later.", "When did Theo's bus leave?", "8:30", "8:10", "8:20", "8:40"],
  ["Lina wanted to paint the room yellow. The shop had only white and gray, so she went home with white.", "What color did Lina buy?", "White", "Yellow", "Gray", "None"],
  ["Omar is taller than Eli. Eli is taller than Jade.", "Who is the shortest?", "Jade", "Eli", "Omar", "You can't tell"],
  ["The plant needs water every three days. Maya watered it on Monday.", "When does it need water next?", "Thursday", "Wednesday", "Friday", "Tuesday"],
  ["Jade packed a book, a sweater and a flashlight. At the campsite the flashlight wouldn't turn on, so she couldn't read after dark.", "Why couldn't Jade read?", "The flashlight didn't work", "She forgot the book", "She was too cold", "It was raining"],
  ["The museum is next to the bank. The bank is across the street from the station.", "What is next to the museum?", "The bank", "The station", "A park", "The library"],
  ["Eli put his phone in a drawer before dinner. He took it out again after washing the dishes.", "Where was the phone during dinner?", "In a drawer", "In his pocket", "On the table", "In the kitchen sink"],
  ["Ana's train takes two hours. It left at noon and was on time.", "When did it arrive?", "2 pm", "1 pm", "Noon", "3 pm"]
 ],
 "medium": [
  ["Leo promised to call after the meeting. The meeting was moved from Monday to Wednesday, and then it ran late, so he called the next morning.", "What day did Leo call?", "Thursday", "Wednesday", "Tuesday", "Monday"],
  ["Every room in the hotel has a view of the sea, except those on the first floor. Priya's room is on the first floor.", "What do we know about Priya's room?", "It has no sea view", "It has a sea view", "It is the cheapest", "It is very small"],
  ["The recipe needs two eggs per cake. Omar has seven eggs and wants to bake as many cakes as he can.", "How many eggs will be left over?", "1", "0", "2", "3"],
  ["Bees tell each other where flowers are by dancing. The angle of the dance shows the direction, and its length shows how far to fly.", "What does the length of the dance show?", "The distance", "The direction", "The kind of flower", "The weather"],
  ["Jade finished before Theo but after Nora. Kai finished last.", "Who came second?", "Jade", "Nora", "Theo", "Kai"],
  ["At first the town disliked the new bridge. A year later, when it had cut the trip to the city in half, few people remembered complaining.", "Why did people change their minds?", "The bridge saved them time", "The bridge was repainted", "The city moved closer", "The old bridge fell down"],
  ["The sign says: Free parking after 6 pm and all day on Sunday. Maya parks at 4 pm on Saturday for one hour.", "Does Maya have to pay?", "Yes", "No, it's the weekend", "No, it's after 6", "Only if she stays longer"],
  ["Octopuses have three hearts. Two of them pump blood to the gills, and the other sends it around the rest of the body.", "How many hearts pump blood to the gills?", "2", "1", "3", "8"],
  ["Sam said the film was fine, which surprised everyone. Sam normally can't stop talking about films he likes.", "What did Sam probably think of the film?", "He wasn't very impressed", "It was his favorite", "He hadn't seen it", "It was too long"],
  ["All the green boxes are heavy. Some of the heavy boxes are full of books. The box by the door is green.", "What must be true of the box by the door?", "It is heavy", "It is full of books", "It is empty", "It is light"],
  ["The shop closes at 7, but the last order is taken half an hour before. Lina arrived at 6:45.", "What happened when Lina tried to order?", "She was too late", "She was just in time", "The shop was closed", "She had to wait until 7"],
  ["Theo set three alarms, for 6:00, 6:15 and 6:30. He slept through the first and turned off the second, and got up with the third.", "When did Theo get up?", "6:30", "6:15", "6:00", "7:00"],
  ["Honey doesn't spoil easily because it holds very little water, and most germs need water to grow.", "Why does honey last so long?", "It is too dry for most germs", "It is too sweet to eat", "It is kept in glass jars", "Bees protect it"]
 ],
 "hard": [
  ["Of five friends, only those who had finished their work went to the beach. Ana went. Leo stayed home, although his work was done.", "What must be true?", "Ana had finished her work", "Leo hadn't finished", "Everyone who finished went", "Ana finished before Leo"],
  ["The committee did not reject the plan, but it did not approve it without changes either.", "What did the committee do?", "Asked for changes", "Rejected it", "Approved it as it was", "Refused to vote"],
  ["Sales of umbrellas and of soup rise in the same weeks. Nobody thinks umbrellas make people hungry; both simply follow the weather.", "What is the main point?", "Neither one causes the other", "Soup sells best in spring", "Umbrellas make people hungry", "Shops should sell more soup"],
  ["Four people sit in a row. Nora is at the left end. Eli is next to Nora. Kai is not at the right end. Priya takes the last seat.", "Who sits next to Priya?", "Kai", "Eli", "Nora", "Nobody"],
  ["Early sailors feared the open sea less than the coast. In deep water a storm was uncomfortable; near the rocks it was fatal.", "Why was the coast more feared?", "Storms could drive ships onto rocks", "There were more storms there", "The water was deeper", "Pirates lived there"],
  ["If the light is on, someone is home. The light is off.", "What can you be sure of?", "Nothing about who is home", "Nobody is home", "Someone is home", "The light is broken"],
  ["The author praises the city's parks in every chapter, yet mentions only once, in a footnote, that she no longer lives there.", "What does the footnote hint at?", "Her praise may not be the whole story", "She never visited the parks", "The book is about gardening", "The parks were closed"],
  ["The clinic halved its waiting time without hiring anyone. It simply stopped booking everyone for nine o'clock.", "What was the problem before?", "Too many people came at once", "There were too few doctors", "The clinic opened too late", "Patients missed their visits"],
  ["Two days before the day after tomorrow, Maya bought a ticket. Today is Friday.", "What day did Maya buy the ticket?", "Friday", "Thursday", "Saturday", "Wednesday"],
  ["Every bird in the study could solve the puzzle, but only those that had watched another bird solved it on the first try.", "What did watching change?", "How quickly they solved it", "Whether they could solve it", "Which puzzle they chose", "How long they lived"],
  ["No one on the night team drinks coffee. Omar drinks coffee every day.", "What must be true?", "Omar isn't on the night team", "Omar works nights", "The day team drinks coffee", "Omar should drink less"],
  ["The old map was wrong about nearly everything except the river, which explains why the travelers who ignored the roads and followed the water arrived first.", "Why did those travelers arrive first?", "The river was mapped correctly", "They had a newer map", "The roads were flooded", "They went by boat"],
  ["The company called the change an upgrade. Customers, who now needed three clicks for what used to take one, called it something else.", "How did customers feel?", "Annoyed", "Grateful", "Confused about the price", "Proud"]
 ]
},
"same": {
 "easy": [["quick", "fast", "slow", "loud", "tall"], ["happy", "glad", "angry", "tired", "hungry"], ["begin", "start", "finish", "wait", "hide"], ["large", "big", "thin", "new", "soft"], ["shut", "close", "open", "break", "lift"], ["silent", "quiet", "bright", "noisy", "heavy"], ["reply", "answer", "ask", "forget", "whisper"], ["choose", "pick", "lose", "carry", "drop"], ["afraid", "scared", "brave", "bored", "kind"], ["simple", "easy", "hard", "long", "sharp"], ["repair", "fix", "break", "buy", "paint"]],
 "medium": [["ancient", "very old", "very large", "very rare", "very far"], ["reluctant", "unwilling", "excited", "careless", "polite"], ["assist", "help", "stop", "watch", "argue"], ["fragile", "easily broken", "very heavy", "brightly lit", "well known"], ["vacant", "empty", "crowded", "dirty", "expensive"], ["conceal", "hide", "reveal", "collect", "explain"], ["brief", "short", "boring", "deep", "early"], ["genuine", "real", "fake", "gentle", "smart"], ["exhausted", "worn out", "wide awake", "well fed", "locked out"], ["accurate", "correct", "recent", "fast", "doubtful"], ["purchase", "buy", "sell", "borrow", "return"]],
 "hard": [["frugal", "careful with money", "full of energy", "quick to anger", "fond of travel"], ["candid", "honest", "sweet", "secretive", "bright"], ["mitigate", "make less severe", "make official", "move abroad", "look into"], ["ephemeral", "short-lived", "very bright", "hard to see", "from the sea"], ["diligent", "hard-working", "easily bored", "good-looking", "soft-spoken"], ["obsolete", "out of date", "out of reach", "in the way", "under review"], ["lucid", "clear", "lucky", "heavy", "dreamy"], ["tenacious", "persistent", "nervous", "generous", "tense"], ["ambiguous", "having more than one meaning", "wanting success", "able to use both hands", "very large"], ["placate", "calm down", "put in order", "copy", "replace"], ["scarce", "in short supply", "frightening", "marked", "scattered"]]
},
"odd": {
 "easy": [["carrot", "apple", "banana", "grape"], ["chair", "dog", "cat", "horse"], ["Tuesday", "June", "March", "October"], ["spoon", "shirt", "hat", "sock"], ["circle", "red", "blue", "green"], ["piano", "car", "bus", "train"], ["milk", "bread", "rice", "pasta"], ["shark", "eagle", "parrot", "owl"], ["pencil", "hammer", "saw", "drill"], ["Moon", "Mars", "Venus", "Saturn"]],
 "medium": [["dolphin", "salmon", "tuna", "cod"], ["violin", "flute", "trumpet", "clarinet"], ["Sydney", "Paris", "Rome", "Madrid"], ["9", "4", "8", "10"], ["tomorrow", "ran", "sang", "wrote"], ["potato", "oak", "pine", "maple"], ["kilogram", "meter", "mile", "inch"], ["copper", "oxygen", "helium", "nitrogen"], ["cube", "square", "triangle", "pentagon"], ["bat", "robin", "sparrow", "crow"]],
 "hard": [["21", "23", "29", "31"], ["spider", "ant", "bee", "beetle"], ["whisper", "sprint", "jog", "stroll"], ["15", "16", "25", "36"], ["sonnet", "sonata", "symphony", "concerto"], ["tomato", "carrot", "beetroot", "radish"], ["Brazil", "Kenya", "Egypt", "Ghana"], ["liver", "femur", "tibia", "skull"], ["quickly", "happy", "gentle", "brave"], ["Pluto", "Neptune", "Uranus", "Jupiter"]]
},
"scramble": {
 "easy": ["house", "water", "music", "happy", "phone", "river", "tiger", "pizza", "beach", "queen", "robot", "sugar", "fruit"],
 "medium": ["window", "planet", "bridge", "pocket", "summer", "camera", "orange", "guitar", "island", "dragon", "monkey", "winter", "puzzle"],
 "hard": ["journey", "balance", "kitchen", "weather", "history", "mystery", "library", "captain", "diamond", "volcano", "language", "elephant", "umbrella"]
},
"praise": ["Nice", "Good work", "Sharp", "Well done", "Got it", "Spot on", "Exactly", "Right"],
"messages": [
 "You paused. That's the hard part.",
 "This urge will pass, whether you open it or not.",
 "What were you about to do before this?",
 "You're allowed to be bored for a minute.",
 "Take one slow breath. In, and out.",
 "Nothing in there is going anywhere.",
 "You can always come back later.",
 "What would feel good an hour from now?",
 "A few quiet seconds are good for you.",
 "You're in charge here, not the feed.",
 "Look up. What's the farthest thing you can see?",
 "Every pause makes the next one easier.",
 "Is this what you want, or just what's next?",
 "Drop your shoulders. Unclench your jaw.",
 "You've done harder things than waiting.",
 "Your attention is worth a lot. Spend it well.",
 "What's one small thing you could finish right now?",
 "Being here means you care how you spend your time.",
 "It's fine to change your mind.",
 "A glass of water might be what you need.",
 "Small choices add up. This is one of them.",
 "Think of someone you could call instead.",
 "You don't have to see everything.",
 "What are you hoping to find in there?",
 "If you still want it after this, that's okay.",
 "You're building a habit right now. A good one.",
 "Ten minutes can turn into an hour. You know that one.",
 "How does your body feel at the moment?",
 "Stretch your hands. They've been busy.",
 "Curiosity can wait. It's good at waiting.",
 "The best part of your day probably isn't in an app.",
 "Slow is fine. Slow is good.",
 "You noticed the impulse. That's real progress.",
 "Is there something you've been putting off?",
 "Rest counts. Scrolling isn't always rest.",
 "Your future self says thanks for waiting.",
 "One less scroll is one more minute for you.",
 "What you focus on grows. Choose wisely.",
 "Try naming three sounds you can hear.",
 "You made it this far. Keep going."
],
"counts": {
 "none": "You haven't unlocked this today. Want to keep it that way?",
 "one": "You've unlocked this once today. Is a second time worth it?",
 "many": "You've unlocked this {n} times today. Is this one worth it?"
}
};
