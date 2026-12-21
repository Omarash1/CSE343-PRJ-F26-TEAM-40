// Demo content for the seed script (seedDemo.js). Everything here is made up:
// the users, posts and comments are written for this project, not copied from anywhere.
//
// Posts:    { c: community, by: author, type, title, body, link, image, hours: how long ago, pop: 0..1 popularity, comments }
// Comments: [author, text, [replies...]]

const communities = [
  { name: "cairo", description: "Everything about life in Cairo: places, food, traffic and the weather." },
  { name: "webdev", description: "HTML, CSS, JavaScript, React, Node and everything around building websites." },
  { name: "football", description: "Matches, transfers, tactics and friendly arguments." },
  { name: "cooking", description: "Recipes, kitchen wins and kitchen disasters." },
  { name: "gaming", description: "PC, console and mobile games. Screenshots welcome." },
  { name: "studytips", description: "Study methods, exam survival and staying motivated." },
  { name: "space", description: "Astronomy, rockets and pictures of the night sky." },
  { name: "cats", description: "Cats being cats. Pictures and stories." },
];

const users = [
  "nile_coder", "mango_season", "felucca_rider", "byte_sized_bea", "cairo_cyclist",
  "quiet_keyboard", "falafel_friday", "retro_gamer_88", "stargazer_lina", "bug_hunter_99",
  "matcha_and_maths", "corner_kick_kim", "sunset_sketches", "lofi_loops", "tiny_kitchen_tales",
  "rocket_rania", "chess_and_chai", "neon_noodles", "zamalek_walks", "deadline_dodger",
  "css_wizardry", "green_room_gamer", "moonlit_mariam", "karim_codes", "yalla_yoga",
  "breadcrumb_boy", "nova_notes", "half_court_hero", "souq_stories", "desert_fox_dev",
  "pixel_pharaoh", "orbit_watcher",
];

const posts = [
  // ---------- r/cairo ----------
  { c: "cairo", by: "felucca_rider", type: "image", image: "pyramids", title: "Caught the pyramids at sunset from the Giza plateau", hours: 5, pop: 0.95, comments: [
    ["zamalek_walks", "The colors are unreal. What time did you get there?", [
      ["felucca_rider", "Around 4:30. The light gets really orange in the last hour.", [
        ["zamalek_walks", "Saving this for next weekend, thanks!", []],
      ]],
    ]],
    ["souq_stories", "Every time I see the pyramids I forget they're 4,500 years old.", []],
    ["cairo_cyclist", "Did they let you stay until it got dark?", [
      ["felucca_rider", "Not really, they start asking people to leave around 5.", []],
    ]],
  ]},
  { c: "cairo", by: "cairo_cyclist", type: "text", title: "Is cycling to university in Cairo actually doable?", body: "I live about 6 km from campus and the bus takes 50 minutes in traffic. I'm thinking of buying a bike. Anyone here cycle daily? Which roads do you avoid?", hours: 30, pop: 0.6, comments: [
    ["nile_coder", "I do it in Maadi. Early morning is fine, after 8 it's survival mode.", [
      ["cairo_cyclist", "Survival mode is exactly what I'm worried about 😅", []],
    ]],
    ["yalla_yoga", "Get a good lock and lights. And avoid the ring road completely.", []],
  ]},
  { c: "cairo", by: "souq_stories", type: "text", title: "Best koshary in downtown? Settle this once and for all", body: "My friends and I have been arguing for weeks. Rank your top 3 and say why.", hours: 52, pop: 0.85, comments: [
    ["falafel_friday", "Whichever one has the crispiest onions. That's the whole ranking.", [
      ["souq_stories", "Finally someone with standards.", []],
      ["breadcrumb_boy", "Crispy onions + extra da2a. Non-negotiable.", []],
    ]],
    ["mango_season", "The one near the metro station that's open until 3am. Taste improves after midnight.", []],
    ["tiny_kitchen_tales", "Hot take: homemade koshary beats all of them.", [
      ["souq_stories", "Bold. Very bold.", []],
    ]],
  ]},
  { c: "cairo", by: "zamalek_walks", type: "image", image: "nile", title: "Evening walk along the Nile corniche", hours: 75, pop: 0.7, comments: [
    ["moonlit_mariam", "This is my favorite place to clear my head after exams.", []],
    ["felucca_rider", "You should try a felucca ride at this time, it's so calm.", []],
  ]},
  { c: "cairo", by: "mango_season", type: "text", title: "Mango season is officially here 🥭", body: "Saw the first proper mangoes at the market today. Which variety is your favorite? I'm team Zebda forever.", hours: 120, pop: 0.55, comments: [
    ["falafel_friday", "Owais. Small but the best taste.", []],
    ["sunset_sketches", "Any mango is a good mango.", []],
  ]},
  { c: "cairo", by: "chess_and_chai", type: "text", title: "Quiet cafés to study in near Dokki?", body: "Looking for somewhere with decent Wi-Fi and no loud music. Bonus points if they don't mind you staying 4 hours with one tea.", hours: 160, pop: 0.4, comments: [
    ["matcha_and_maths", "The library cafés are your best bet honestly.", []],
  ]},
  { c: "cairo", by: "yalla_yoga", type: "text", title: "The weather today went from winter to summer in 3 hours", body: "Left home with a jacket at 7am. Carrying the jacket like a backpack by 10. Classic.", hours: 210, pop: 0.65, comments: [
    ["nile_coder", "Cairo weather has two settings and it switches randomly.", []],
    ["cairo_cyclist", "And the dust storm will join us next week.", []],
  ]},

  // ---------- r/webdev ----------
  { c: "webdev", by: "byte_sized_bea", type: "image", image: "code", title: "Finally understood useEffect cleanup functions", body: "", hours: 3, pop: 0.9, comments: [
    ["css_wizardry", "The moment it clicks is so satisfying. What was the example that helped?", [
      ["byte_sized_bea", "A setInterval that kept running after the component was gone. Cleanup = clearInterval.", [
        ["karim_codes", "That's the exact example that taught me too.", []],
      ]],
    ]],
    ["bug_hunter_99", "Next level: understanding why it runs twice in development.", []],
  ]},
  { c: "webdev", by: "karim_codes", type: "text", title: "Why does my fetch work in Postman but not in the browser?", body: "The API returns data fine in Postman but the browser console says 'blocked by CORS policy'. The backend is Express on port 5000 and React is on 5173.", hours: 20, pop: 0.75, comments: [
    ["desert_fox_dev", "Postman doesn't enforce CORS, browsers do. Add the cors middleware with your client's origin.", [
      ["karim_codes", "That fixed it! app.use(cors({ origin: 'http://localhost:5173' }))", []],
    ]],
    ["nile_coder", "Or use the Vite proxy so both run on the same origin in development.", []],
  ]},
  { c: "webdev", by: "css_wizardry", type: "link", link: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout", title: "The CSS Grid guide that made layouts click for me", hours: 44, pop: 0.6, comments: [
    ["sunset_sketches", "grid-template-areas is basically drawing your layout in text. Love it.", []],
  ]},
  { c: "webdev", by: "deadline_dodger", type: "text", title: "Spent 3 hours debugging. It was a missing await.", body: "The function returned a Promise and I was reading .length on it. That's it. That's the post.", hours: 65, pop: 0.92, comments: [
    ["bug_hunter_99", "A rite of passage. Welcome.", []],
    ["quiet_keyboard", "Mine was a typo in an environment variable name. 4 hours.", [
      ["deadline_dodger", "Environment variables are the final boss.", []],
    ]],
    ["byte_sized_bea", "ESLint has a rule for floating promises, highly recommend.", []],
  ]},
  { c: "webdev", by: "desert_fox_dev", type: "text", title: "Hashing passwords: bcrypt vs plain SHA-256?", body: "My teammate wants to store SHA-256 of the password because it's 'already encrypted'. I think we need bcrypt. Who's right?", hours: 90, pop: 0.7, comments: [
    ["nile_coder", "bcrypt. SHA-256 is designed to be fast, which is exactly what attackers want. bcrypt is slow on purpose and adds a salt.", []],
    ["karim_codes", "And hashing isn't encryption, you can't reverse it. That's the point.", []],
  ]},
  { c: "webdev", by: "quiet_keyboard", type: "link", link: "https://react.dev/learn", title: "The new React docs are genuinely good for beginners", hours: 140, pop: 0.5, comments: [
    ["lofi_loops", "The interactive examples help a lot.", []],
  ]},
  { c: "webdev", by: "bug_hunter_99", type: "text", title: "What's your favorite HTTP status code and why?", body: "Mine is 418 I'm a teapot. Useless but iconic.", hours: 200, pop: 0.55, comments: [
    ["css_wizardry", "304 Not Modified. Free performance.", []],
    ["deadline_dodger", "503, because it means it's not my code that's broken.", [
      ["bug_hunter_99", "Until you find out it is.", []],
    ]],
  ]},

  // ---------- r/football ----------
  { c: "football", by: "corner_kick_kim", type: "image", image: "pitch", title: "Drew the formation we used in our 5-a-side final", hours: 8, pop: 0.6, comments: [
    ["half_court_hero", "2-1-1 with one defender pushing up? Brave.", [
      ["corner_kick_kim", "We won 4-3 so I'm calling it genius.", []],
    ]],
  ]},
  { c: "football", by: "half_court_hero", type: "text", title: "Unpopular opinion: penalty shootouts are the best part of a tournament", body: "Yes it's cruel. Yes it's a lottery. But nothing else makes a whole café go silent at the same time.", hours: 26, pop: 0.8, comments: [
    ["corner_kick_kim", "The silence before the kick is the loudest sound in football.", []],
    ["chess_and_chai", "My heart can't take them anymore.", []],
  ]},
  { c: "football", by: "chess_and_chai", type: "text", title: "Who's the most underrated midfielder you've watched?", body: "Not the flashy goal scorers. The ones who make everything work and nobody talks about.", hours: 70, pop: 0.5, comments: [
    ["half_court_hero", "Any midfielder whose best stat is 'passes that led to the pass before the assist'.", []],
  ]},
  { c: "football", by: "lofi_loops", type: "text", title: "Playing football at 7am before lectures is the best decision I made this term", body: "Five of us meet at the uni pitch twice a week. Sleep less, feel better. Highly recommend.", hours: 100, pop: 0.45, comments: [
    ["yalla_yoga", "Morning exercise really does fix the whole day.", []],
  ]},
  { c: "football", by: "corner_kick_kim", type: "text", title: "Tactics question: why do teams play the ball backwards so much?", body: "My dad screams 'FORWARD!' at the TV every time. Is there a reason or is it just being scared?", hours: 150, pop: 0.6, comments: [
    ["chess_and_chai", "Keeping the ball and moving the other team around until a gap opens. Patience is a tactic.", [
      ["corner_kick_kim", "I'll explain this to my dad. He won't accept it.", []],
    ]],
  ]},

  // ---------- r/cooking ----------
  { c: "cooking", by: "tiny_kitchen_tales", type: "image", image: "bowl", title: "Made koshary from scratch for the first time", hours: 4, pop: 0.88, comments: [
    ["souq_stories", "From scratch including the crispy onions? Respect.", [
      ["tiny_kitchen_tales", "The onions took longer than everything else combined.", []],
    ]],
    ["falafel_friday", "Recipe please!", [
      ["tiny_kitchen_tales", "Rice + lentils cooked together, pasta separately, tomato sauce with vinegar and garlic, onions fried slowly. The da2a is the secret.", []],
    ]],
  ]},
  { c: "cooking", by: "neon_noodles", type: "text", title: "My first homemade ramen broth took 9 hours", body: "Was it worth it? Yes. Will I do it again? Probably once a year. Sharing what worked: roast the bones first, keep it at a low simmer, and don't add salt until the end.", hours: 33, pop: 0.7, comments: [
    ["matcha_and_maths", "Nine hours of patience deserves an award.", []],
    ["breadcrumb_boy", "Saving this for a weekend project.", []],
  ]},
  { c: "cooking", by: "breadcrumb_boy", type: "text", title: "Bread disaster: my dough won't rise", body: "Followed the recipe exactly. Yeast was new. Dough sat for 2 hours and looks the same. What did I do wrong?", hours: 58, pop: 0.5, comments: [
    ["tiny_kitchen_tales", "Was the water too hot? Above about 50°C it kills the yeast.", [
      ["breadcrumb_boy", "...I used water from the kettle. That's it, isn't it.", [
        ["tiny_kitchen_tales", "That's it 😄 Lukewarm next time.", []],
      ]],
    ]],
  ]},
  { c: "cooking", by: "falafel_friday", type: "text", title: "Friday tradition: homemade ta3meya with fresh herbs", body: "Fava beans soaked overnight, loads of coriander, parsley and dill. The green inside is how you know it's right.", hours: 96, pop: 0.75, comments: [
    ["mango_season", "The green color is everything.", []],
    ["souq_stories", "Now I'm hungry at 2am. Thanks.", []],
  ]},
  { c: "cooking", by: "matcha_and_maths", type: "text", title: "Cheap meals for exam week?", body: "Budget is tight and time is tighter. What do you cook when you have 15 minutes and 50 pounds?", hours: 180, pop: 0.6, comments: [
    ["deadline_dodger", "Eggs. Eggs in every form.", []],
    ["tiny_kitchen_tales", "Lentil soup in big batches. Lasts 3 days.", []],
  ]},

  // ---------- r/gaming ----------
  { c: "gaming", by: "retro_gamer_88", type: "image", image: "controller", title: "Cleaned up my old controller and it works like new", hours: 2, pop: 0.7, comments: [
    ["green_room_gamer", "Isopropyl alcohol and patience?", [
      ["retro_gamer_88", "And a toothbrush. The buttons are so clicky again.", []],
    ]],
  ]},
  { c: "gaming", by: "green_room_gamer", type: "text", title: "What game made you lose track of time the most?", body: "For me it's any game with 'just one more turn'. Suddenly it's 4am.", hours: 22, pop: 0.85, comments: [
    ["pixel_pharaoh", "City builders. 'I'll just fix this one road.' Three hours later.", []],
    ["retro_gamer_88", "Old school RPGs with no autosave. Couldn't stop until I found a save point.", [
      ["green_room_gamer", "The anxiety of no autosave is a whole genre.", []],
    ]],
    ["lofi_loops", "Farming games. Weirdly relaxing and impossible to stop.", []],
  ]},
  { c: "gaming", by: "pixel_pharaoh", type: "text", title: "Making a small pixel art game for my portfolio", body: "It's a tiny puzzle game set in an ancient temple. Using plain JavaScript and canvas. Any tips for keeping the code organised?", hours: 48, pop: 0.6, comments: [
    ["karim_codes", "Separate the game loop, the input and the drawing. Future you will thank you.", []],
    ["byte_sized_bea", "Share it when it's done!", []],
  ]},
  { c: "gaming", by: "neon_noodles", type: "text", title: "Couch co-op games for 4 friends with one PC?", body: "We have one screen and four controllers. Looking for something chaotic and fun.", hours: 110, pop: 0.55, comments: [
    ["green_room_gamer", "Anything with cooking in it. Friendships will be tested.", []],
  ]},
  { c: "gaming", by: "retro_gamer_88", type: "text", title: "Do you finish games or keep starting new ones?", body: "My backlog is 40 games and I keep replaying the same 3.", hours: 190, pop: 0.5, comments: [
    ["quiet_keyboard", "Finishing is overrated, comfort games are where it's at.", []],
  ]},

  // ---------- r/studytips ----------
  { c: "studytips", by: "matcha_and_maths", type: "image", image: "desk", title: "My exam week setup: one lamp, one tea, zero phone", hours: 6, pop: 0.8, comments: [
    ["moonlit_mariam", "Phone in another room is the real secret.", [
      ["matcha_and_maths", "Took me 3 years to accept this.", []],
    ]],
    ["nova_notes", "Love the minimal setup.", []],
  ]},
  { c: "studytips", by: "nova_notes", type: "text", title: "Active recall changed how I study", body: "Instead of re-reading notes, I close the book and write everything I remember, then check what I missed. It's harder but I remember so much more.", hours: 28, pop: 0.9, comments: [
    ["deadline_dodger", "Rereading feels productive but it really isn't, is it.", [
      ["nova_notes", "Exactly. If it feels easy, you're probably not learning much.", []],
    ]],
    ["chess_and_chai", "Combine it with spaced repetition and it's unbeatable.", []],
  ]},
  { c: "studytips", by: "deadline_dodger", type: "text", title: "How do you stop leaving everything to the last night?", body: "Asking for a friend. The friend is me. The deadline is tomorrow.", hours: 55, pop: 0.85, comments: [
    ["nova_notes", "Break it into tiny tasks. 'Write the first paragraph' is easier to start than 'write the report'.", []],
    ["moonlit_mariam", "25 minutes of work, 5 minutes break. Just start the first 25.", []],
    ["stargazer_lina", "Good luck tonight 🫡", []],
  ]},
  { c: "studytips", by: "moonlit_mariam", type: "text", title: "Studying in a group vs alone?", body: "My friends want to study together for finals but we usually end up talking. Does group study work for anyone?", hours: 130, pop: 0.5, comments: [
    ["matcha_and_maths", "Works if you study alone first and meet only to test each other.", []],
  ]},
  { c: "studytips", by: "chess_and_chai", type: "link", link: "https://en.wikipedia.org/wiki/Spaced_repetition", title: "Spaced repetition explained (why reviewing at the right time works)", hours: 230, pop: 0.45, comments: [
    ["nova_notes", "The forgetting curve graph is so motivating once you understand it.", []],
  ]},

  // ---------- r/space ----------
  { c: "space", by: "stargazer_lina", type: "image", image: "planet", title: "Painted Saturn after seeing it through a friend's telescope", hours: 10, pop: 0.9, comments: [
    ["rocket_rania", "Seeing the rings with your own eyes for the first time is unforgettable.", [
      ["stargazer_lina", "I genuinely said 'no way' out loud.", []],
    ]],
    ["orbit_watcher", "Beautiful painting!", []],
  ]},
  { c: "space", by: "rocket_rania", type: "text", title: "How do rockets steer in space if there's no air?", body: "On Earth planes use wings. In space there's nothing to push against. So how do they turn?", hours: 36, pop: 0.7, comments: [
    ["nile_coder", "They push gas out in one direction and move the other way. Newton's third law. Small thrusters do the turning.", []],
    ["stargazer_lina", "Same reason a balloon flies around when you let it go!", []],
  ]},
  { c: "space", by: "orbit_watcher", type: "link", link: "https://www.nasa.gov", title: "NASA's image of the day section is my new desktop wallpaper source", hours: 80, pop: 0.55, comments: [
    ["sunset_sketches", "So many good ones.", []],
  ]},
  { c: "space", by: "moonlit_mariam", type: "text", title: "Best place near Cairo to see the stars?", body: "City lights hide everything. Where can I go for a clear sky without driving 6 hours?", hours: 170, pop: 0.6, comments: [
    ["felucca_rider", "The desert road towards Fayoum. Even an hour out makes a huge difference.", []],
    ["stargazer_lina", "Check the moon phase first. New moon nights are the best.", []],
  ]},

  // ---------- r/cats ----------
  { c: "cats", by: "sunset_sketches", type: "image", image: "cat", title: "Drew my cat staring at the window like she pays rent", hours: 1, pop: 0.95, comments: [
    ["mango_season", "The attitude is captured perfectly.", []],
    ["moonlit_mariam", "Every cat owner knows this exact pose.", [
      ["sunset_sketches", "She does this for hours. Watching birds she will never catch.", []],
    ]],
  ]},
  { c: "cats", by: "mango_season", type: "text", title: "My cat knocks one thing off the table every morning at 6am", body: "Not two things. Not zero. Exactly one. It's her alarm clock for me.", hours: 18, pop: 0.85, comments: [
    ["quiet_keyboard", "She's training you and it's working.", []],
    ["breadcrumb_boy", "Mine does the same thing with my water glass.", []],
  ]},
  { c: "cats", by: "lofi_loops", type: "text", title: "Adopted a street kitten. First-time cat owner tips?", body: "She's about 2 months old and very shy. What should I buy first and how do I get her to trust me?", hours: 62, pop: 0.75, comments: [
    ["sunset_sketches", "Give her a small quiet room first. Let her come to you.", []],
    ["mango_season", "Take her to a vet for vaccines and deworming early.", [
      ["lofi_loops", "Booked for this week, thank you!", []],
    ]],
  ]},
  { c: "cats", by: "quiet_keyboard", type: "text", title: "My cat sits on my keyboard every time I open VS Code", body: "Only VS Code. Not the browser. She has opinions about my code.", hours: 145, pop: 0.8, comments: [
    ["karim_codes", "Pair programming.", []],
    ["bug_hunter_99", "She's looking for bugs. Literally.", []],
  ]},
];

module.exports = { communities, users, posts };
