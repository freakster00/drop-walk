/* =====================================================================
   EXPO CONTENT: edit this file to change the exhibition.
   No game code here. Save, refresh, done.

   Everything below is SAMPLE content with made-up names. Replace it with
   real stalls and delete the "sample: true" line of each one you replace
   (that line shows the small "Sample listing" tag in the profile).

   Each stall:
     id       unique short name, no spaces (keep it stable: visitors' stamps use it)
     type     "student" or "partner"
     zone     "main" (entrance avenue), "auto" (vehicle zone), "partners", "any" (rest of the map)
     display  "vehicle" = big turntable display. Leave out for a normal stall
     model    3D item on show. Vehicles: car suv scooter motorbike ebike rickshaw charger
              Others: drone robotarm rover solar laptop turbine printer bridge
                      board vr plant tank phone cup books tower card bag
     color    main stall colour          icon   one emoji
     name, tagline, by (team, department or company), about
     points   list of short highlights   specs  { "Label": "Value" }
     team     list of names
     links    [{ label: "Website", url: "https://..." }]
              https:, mailto: and tel: work. A link with an empty url is hidden.
     image    optional picture, e.g. "public/my-photo.jpg"
     gallery  optional list of more pictures
     ad       optional: text for the big screens { title: "...", text: "..." }

   Stalls fill each zone in the order written here, starting at the entrance.
   ===================================================================== */
window.EXPO = {
  event: {
    name: "Campus Digital Expo",
    tagline: "Walk the avenue, meet the makers, test the future.",
    // Brand on all stall exteriors, ad screens and colours. "redbull" loads sponsor-redbull.js.
    // Set to "" to go back to each stall's own colours and ads.
    sponsor: "redbull",
    // Votes for student projects. maxVotes = votes per visitor. Set open to false to stop voting.
    voting: { open: true, maxVotes: 3 },
    // Shown on empty stalls. Put your own booking link or mailto: here.
    bookLinks: [{ label: "Book this stall", url: "" }],
    // Extra slides for the big screens, not tied to a stall
    ads: [
      { title: "Welcome to the Expo", text: "Tap any stall to open its profile", icon: "🎉", color: "#5b2be0" },
      { title: "Your ad here", text: "Big screens are open for partners", icon: "📣", color: "#0f7b6c" }
    ]
  },

  stalls: [
    /* ---------- MAIN AVENUE ---------- */
    { id: "red-bull", type: "partner", zone: "main", display: "vehicle", model: "can", color: "#00162b", icon: "🥤", kind: "Title partner (proposed)",
      name: "Red Bull", tagline: "Vitalizes Body and Mind®.", by: "Pitch concept, not affiliated with Red Bull",
      about: "This is how the expo could look with Red Bull as title partner: every stall front, every screen and the avenue itself.",
      points: ["Branding on every stall exterior", "Ads on every digital screen", "Logo on the live voting screens", "Giant cans and the bull mascot along the route"],
      links: [{ label: "Visit redbull.com", url: "https://www.redbull.com" }] },
    { id: "volt-one", type: "partner", zone: "main", display: "vehicle", model: "car", color: "#e11d48", icon: "🚗", sample: true,
      name: "Volta One", tagline: "The city EV, reimagined", by: "Volta Motors",
      about: "A compact electric hatchback made for city streets and hill roads. Walk around it, check the numbers and book a test drive.",
      points: ["Fast charging", "Hill-start assist", "Connected dashboard"], specs: { "Range": "320 km", "Power": "100 kW", "Fast charge": "40 min", "Seats": "5" },
      links: [{ label: "Book a test drive", url: "https://example.com" }, { label: "Brochure", url: "https://example.com" }],
      ad: { title: "Volta One", text: "Go electric. Go everywhere." } },
    { id: "agri-drone", type: "student", zone: "main", model: "drone", color: "#2563eb", icon: "🛸", sample: true,
      name: "Agri Drone", tagline: "Crop health from the sky", by: "Electronics Engineering",
      about: "A quadcopter that photographs fields and marks stressed crops on a map, so farmers know where to look first.",
      points: ["Autonomous flight path", "Crop stress map", "Swappable battery"], specs: { "Flight time": "22 min", "Coverage": "3 ha per flight" },
      team: ["Student one", "Student two", "Student three"], links: [{ label: "Project page", url: "https://example.com" }, { label: "Source code", url: "https://example.com" }],
      ad: { title: "Agri Drone", text: "Student built. Field ready." } },
    { id: "sort-arm", type: "student", zone: "main", model: "robotarm", color: "#f97316", icon: "🦾", sample: true,
      name: "SortArm", tagline: "A robot that sorts waste", by: "Mechanical Engineering",
      about: "A low-cost robotic arm that uses a camera to tell plastic, paper and metal apart, then drops each into the right bin.",
      points: ["Camera based detection", "3D printed joints", "Runs on a small computer"], specs: { "Joints": "5", "Payload": "500 g" },
      team: ["Student one", "Student two"], links: [{ label: "Watch demo", url: "https://example.com" }] },
    { id: "sun-track", type: "student", zone: "main", model: "solar", color: "#ca8a04", icon: "☀️", sample: true,
      name: "SunTrack", tagline: "Solar panels that follow the sun", by: "Electrical Engineering",
      about: "A dual-axis tracker that turns a panel toward the sun through the day to collect more energy.",
      points: ["Dual-axis motion", "Storm-safe position", "Live output display"], specs: { "Panel": "150 W", "Axes": "2" }, team: ["Student one", "Student two"],
      links: [{ label: "Report", url: "https://example.com" }] },
    { id: "campus-ai", type: "student", zone: "main", model: "laptop", color: "#7c3aed", icon: "🤖", sample: true,
      name: "Campus Helper", tagline: "Ask anything about campus", by: "Computer Engineering",
      about: "A chat assistant that answers questions on routines, rooms and forms in Nepali and English.",
      points: ["Two languages", "Works on any phone", "Built on public notices"], team: ["Student one", "Student two", "Student three"],
      links: [{ label: "Try it", url: "https://example.com" }, { label: "Source code", url: "https://example.com" }] },
    { id: "chiya-stop", type: "partner", zone: "main", model: "cup", color: "#b45309", icon: "☕", sample: true,
      name: "Chiya Stop", tagline: "Fresh tea for busy minds", by: "Food partner",
      about: "Milk tea, lemon tea and snacks. Show this profile at the counter for the expo offer.",
      points: ["Expo combo", "Order ahead"], links: [{ label: "See menu", url: "https://example.com" }], ad: { title: "Chiya Stop", text: "Take a break. Have a chiya." } },
    { id: "terra-rover", type: "student", zone: "main", model: "rover", color: "#dc2626", icon: "🛰️", sample: true,
      name: "Terra Rover", tagline: "Built for landslide zones", by: "Mechanical Engineering",
      about: "A six-wheel rover that carries sensors and a camera into places that are not safe for people.",
      points: ["Six-wheel suspension", "Live video", "Gas and tilt sensors"], specs: { "Weight": "9 kg", "Control range": "800 m" }, team: ["Student one", "Student two", "Student three"],
      links: [{ label: "Watch demo", url: "https://example.com" }] },
    { id: "micro-hydro", type: "student", zone: "main", model: "turbine", color: "#0891b2", icon: "💧", sample: true,
      name: "Micro Hydro Kit", tagline: "Power from small streams", by: "Civil Engineering",
      about: "A portable turbine for homes near small streams. Enough power for lights, phones and a radio.",
      points: ["Carried by two people", "No dam needed"], specs: { "Output": "300 W", "Head": "3 m" }, team: ["Student one", "Student two"], links: [{ label: "Report", url: "https://example.com" }] },
    { id: "quake-bridge", type: "student", zone: "main", model: "bridge", color: "#475569", icon: "🌉", sample: true,
      name: "QuakeSafe Bridge", tagline: "A truss that shakes, not breaks", by: "Civil Engineering",
      about: "A scale model bridge with simple dampers, tested on a shake table to compare movement with and without them.",
      points: ["Shake table tested", "Low-cost dampers"], team: ["Student one", "Student two"], links: [{ label: "Test results", url: "https://example.com" }] },
    { id: "print-lab", type: "student", zone: "main", model: "printer", color: "#db2777", icon: "🖨️", sample: true,
      name: "RePrint Lab", tagline: "3D printing from old bottles", by: "Industrial Engineering",
      about: "A desktop printer and filament maker that turns used plastic bottles into new parts.",
      points: ["Recycled filament", "Open design"], specs: { "Bed": "220 x 220 mm" }, team: ["Student one", "Student two"], links: [{ label: "Build guide", url: "https://example.com" }] },
    { id: "air-sense", type: "student", zone: "main", model: "board", color: "#059669", icon: "🌫️", sample: true,
      name: "AirSense", tagline: "Know the air on your street", by: "Electronics Engineering",
      about: "Small sensor boxes that share live air quality on a public map.",
      points: ["Low power", "Public dashboard"], specs: { "Sensors": "PM2.5, CO2, temperature" }, team: ["Student one", "Student two"], links: [{ label: "Live map", url: "https://example.com" }] },
    { id: "heritage-vr", type: "student", zone: "main", model: "vr", color: "#9333ea", icon: "🥽", sample: true,
      name: "Heritage VR", tagline: "Step inside old temples", by: "Architecture",
      about: "A virtual walk through heritage sites, rebuilt from drawings and photographs.",
      points: ["Works on phones", "Guided audio"], team: ["Student one", "Student two", "Student three"], links: [{ label: "Start the tour", url: "https://example.com" }] },
    { id: "pay-pocket", type: "partner", zone: "main", model: "card", color: "#16a34a", icon: "💳", sample: true,
      name: "PayPocket", tagline: "Scan, pay, done", by: "Payments partner",
      about: "A student wallet with zero-fee transfers between friends.", points: ["Student account", "QR payments"],
      links: [{ label: "Open an account", url: "https://example.com" }], ad: { title: "PayPocket", text: "Zero fee transfers for students" } },
    { id: "hydro-farm", type: "student", zone: "main", model: "plant", color: "#65a30d", icon: "🌱", sample: true,
      name: "Rooftop Farm", tagline: "Vegetables without soil", by: "Agricultural Engineering",
      about: "A rooftop growing tower with automatic water and nutrient control.", points: ["Uses less water", "Phone alerts"], team: ["Student one", "Student two"], links: [{ label: "Project page", url: "https://example.com" }] },
    { id: "clean-water", type: "student", zone: "main", model: "tank", color: "#0284c7", icon: "🚰", sample: true,
      name: "ClearDrop", tagline: "Safe water, simple filter", by: "Chemical Engineering",
      about: "A gravity water filter made with local materials, with a sensor that says when to clean it.", points: ["No electricity to filter", "Clean-me alert"], team: ["Student one", "Student two"],
      links: [{ label: "Lab results", url: "https://example.com" }] },
    { id: "sign-glove", type: "student", zone: "main", model: "phone", color: "#e879f9", icon: "🧤", sample: true,
      name: "SignSpeak", tagline: "Sign language to speech", by: "Computer Engineering",
      about: "A glove and phone app that turn hand signs into spoken words.", points: ["Offline app", "Learns new signs"], team: ["Student one", "Student two"], links: [{ label: "Watch demo", url: "https://example.com" }] },
    { id: "smart-bin", type: "student", zone: "main", model: "board", color: "#0d9488", icon: "🗑️", sample: true,
      name: "BinSmart", tagline: "Bins that call the truck", by: "Electronics Engineering",
      about: "Fill-level sensors and a route planner that sends trucks only to full bins.", points: ["Year-long battery", "Route planner"], team: ["Student one"], links: [{ label: "Dashboard", url: "https://example.com" }] },
    { id: "exam-app", type: "student", zone: "main", model: "laptop", color: "#4f46e5", icon: "📚", sample: true,
      name: "StudyCircle", tagline: "Notes and past papers, together", by: "Computer Engineering",
      about: "A shared library where students rate notes and solve past questions together.", points: ["Search by subject", "Offline reading"], team: ["Student one", "Student two"], links: [{ label: "Open app", url: "https://example.com" }] },

    /* ---------- AUTO ZONE ---------- */
    { id: "trail-ev", type: "partner", zone: "auto", display: "vehicle", model: "suv", color: "#0f766e", icon: "🚙", sample: true,
      name: "Trail E", tagline: "Electric SUV for the hills", by: "Himal Auto",
      about: "High ground clearance, all-wheel drive and space for the whole family.", points: ["All-wheel drive", "Power outlet for camping"], specs: { "Range": "450 km", "Power": "160 kW", "Clearance": "210 mm", "Seats": "5" },
      links: [{ label: "Book a test drive", url: "https://example.com" }, { label: "Compare models", url: "https://example.com" }], ad: { title: "Trail E", text: "Silent power for steep roads" } },
    { id: "zip-scooter", type: "partner", zone: "auto", display: "vehicle", model: "scooter", color: "#2563eb", icon: "🛵", sample: true,
      name: "Zip S", tagline: "The smart electric scooter", by: "Zip Mobility",
      about: "A light electric scooter with a removable battery you can charge at your desk.", points: ["Removable battery", "Phone as key", "Under-seat storage"], specs: { "Range": "95 km", "Top speed": "65 km/h", "Charge": "3.5 h" },
      links: [{ label: "Book a test ride", url: "https://example.com" }, { label: "See prices", url: "https://example.com" }], ad: { title: "Zip S", text: "Charge at your desk. Ride home." } },
    { id: "storm-bike", type: "partner", zone: "auto", display: "vehicle", model: "motorbike", color: "#111827", icon: "🏍️", sample: true,
      name: "Storm R", tagline: "Electric street bike", by: "Storm Motorcycles",
      about: "Instant torque, a low seat and a quiet ride.", points: ["Three ride modes", "Dual-channel ABS"], specs: { "Range": "150 km", "Top speed": "120 km/h", "0 to 60": "3.2 s" },
      links: [{ label: "Book a test ride", url: "https://example.com" }], ad: { title: "Storm R", text: "Feel the torque" } },
    { id: "plug-point", type: "partner", zone: "auto", display: "vehicle", model: "charger", color: "#16a34a", icon: "🔌", sample: true,
      name: "PlugPoint", tagline: "Charging across the city", by: "PlugPoint Energy",
      about: "Find, book and pay for a charger from one app.", points: ["Live availability", "Pay by QR"], specs: { "Fast charger": "60 kW", "Home charger": "7 kW" },
      links: [{ label: "Find a charger", url: "https://example.com" }], ad: { title: "PlugPoint", text: "Your next charge is close" } },
    { id: "pedal-plus", type: "partner", zone: "auto", display: "vehicle", model: "ebike", color: "#ea580c", icon: "🚲", sample: true,
      name: "Pedal Plus", tagline: "The bike with a boost", by: "Pedal Plus Cycles",
      about: "A pedal-assist city bike that makes hills feel flat.", points: ["Five assist levels", "Student discount"], specs: { "Assist range": "60 km", "Weight": "19 kg" }, links: [{ label: "Reserve one", url: "https://example.com" }] },
    { id: "e-rick", type: "partner", zone: "auto", display: "vehicle", model: "rickshaw", color: "#ca8a04", icon: "🛺", sample: true,
      name: "CityRick E", tagline: "Clean last-mile rides", by: "CityRick",
      about: "An electric three-wheeler for passengers and small deliveries.", points: ["Swappable battery", "Low running cost"], specs: { "Range": "110 km", "Seats": "4" }, links: [{ label: "Dealer enquiry", url: "https://example.com" }] },

    /* ---------- PARTNER STREET ---------- */
    { id: "net-wave", type: "partner", zone: "partners", model: "tower", color: "#4f46e5", icon: "📶", sample: true,
      name: "NetWave", tagline: "Fibre internet for hostels", by: "Internet partner", about: "Student plans for shared rooms, with one bill split between friends.", points: ["Split billing", "Free router"],
      links: [{ label: "Check coverage", url: "https://example.com" }], ad: { title: "NetWave Fibre", text: "One room, one bill, full speed" } },
    { id: "code-camp", type: "partner", zone: "partners", model: "laptop", color: "#0891b2", icon: "💻", sample: true,
      name: "CodeCamp", tagline: "From student to developer", by: "Training partner", about: "Evening courses with real projects and mentor feedback.", points: ["Evening classes", "Job support"], links: [{ label: "View courses", url: "https://example.com" }] },
    { id: "book-nook", type: "partner", zone: "partners", model: "books", color: "#be123c", icon: "📖", sample: true,
      name: "Book Nook", tagline: "Engineering books for less", by: "Bookstore partner", about: "New and second-hand textbooks, delivered to campus.", points: ["Sell your old books", "Campus pickup"], links: [{ label: "Shop books", url: "https://example.com" }] },
    { id: "gear-shop", type: "partner", zone: "partners", model: "phone", color: "#7c3aed", icon: "📱", sample: true,
      name: "Gadget Hub", tagline: "Phones, laptops, repairs", by: "Electronics partner", about: "Student prices on devices, with same-day repair.", points: ["Exchange offer", "Same-day repair"], links: [{ label: "See offers", url: "https://example.com" }], ad: { title: "Gadget Hub", text: "Student prices on every device" } },
    { id: "pack-co", type: "partner", zone: "partners", model: "bag", color: "#c2410c", icon: "🎒", sample: true,
      name: "PackCo", tagline: "Bags made for campus", by: "Lifestyle partner", about: "Tough backpacks with laptop sleeves and rain covers.", points: ["Two-year warranty"], links: [{ label: "Shop bags", url: "https://example.com" }] },
    { id: "career-desk", type: "partner", zone: "partners", model: "books", color: "#1d4ed8", icon: "💼", sample: true,
      name: "Career Desk", tagline: "Internships for engineers", by: "Hiring partner", about: "Leave your CV and get matched with internships.", points: ["CV review", "Mock interviews"], links: [{ label: "Submit your CV", url: "https://example.com" }], ad: { title: "Career Desk", text: "Find your first internship" } }
  ]
};

/* =====================================================================
   MORE STALLS, short form. These fill the rest of the map.
   One line per stall:
     [ id, name, tagline, department or company, 3D model, icon ]
   To give one of them a full profile (links, photos, team), delete its line
   here and write it in the long form above with zone: "any".
   All of these are SAMPLES too.
   ===================================================================== */
(function () {
  const colors = ["#2563eb", "#dc2626", "#059669", "#7c3aed", "#d97706", "#0891b2", "#db2777", "#4f46e5", "#65a30d", "#0f766e"];
  const add = (type, rows, extra) => rows.forEach(([id, name, tagline, by, model, icon], i) => window.EXPO.stalls.push(Object.assign(
    { id, type, zone: "any", name, tagline, by, model, icon, color: colors[i % colors.length], sample: true, about: tagline + ". Full details will be added by the team.", links: [] }, extra)));

  add("student", [
    ["flood-watch", "FloodWatch", "River level alerts by SMS", "Civil Engineering", "tower", "🌊"],
    ["quake-alert", "QuakeAlert", "Early shake warning for schools", "Electronics Engineering", "board", "📳"],
    ["bio-gas", "BioGas Mini", "Kitchen waste to cooking gas", "Chemical Engineering", "tank", "🔥"],
    ["eco-brick", "EcoBrick", "Building blocks from plastic waste", "Civil Engineering", "books", "🧱"],
    ["line-bot", "LineBot", "A line follower that carries parts", "Mechanical Engineering", "rover", "🤖"],
    ["med-drone", "MediDrone", "Medicine delivery to hill villages", "Electronics Engineering", "drone", "🚁"],
    ["smart-cane", "SmartCane", "A cane that senses obstacles", "Computer Engineering", "phone", "🦯"],
    ["bus-track", "BusTrack", "Live campus bus map", "Computer Engineering", "phone", "🚌"],
    ["wind-mini", "WindMini", "Rooftop wind power", "Mechanical Engineering", "turbine", "🌬️"],
    ["sun-cook", "SunCook", "A solar cooker for camps", "Mechanical Engineering", "solar", "🍲"],
    ["plant-doc", "PlantDoc", "Photo check for leaf disease", "Computer Engineering", "plant", "🍃"],
    ["maze-solver", "MazeSolver", "Micro robot that maps a maze", "Electronics Engineering", "rover", "🧩"],
    ["foam-bridge", "ArchLab", "Paper bridges, real loads", "Civil Engineering", "bridge", "🏗️"],
    ["voice-nep", "NepVoice", "Nepali voice typing", "Computer Engineering", "laptop", "🎙️"],
    ["smart-grid", "GridSense", "Find power loss in the lines", "Electrical Engineering", "tower", "⚡"],
    ["bms-pack", "CellGuard", "Safer battery packs", "Electrical Engineering", "board", "🔋"],
    ["prosthetic", "GripHand", "Low-cost bionic hand", "Mechanical Engineering", "robotarm", "✋"],
    ["weld-bot", "WeldBot", "Steady welds by robot", "Industrial Engineering", "robotarm", "🛠️"],
    ["cargo-trike", "CargoKit", "Turn any cycle into a carrier", "Mechanical Engineering", "bag", "📦"],
    ["rain-store", "RainStore", "Rooftop rain harvesting", "Civil Engineering", "tank", "🌧️"],
    ["aqua-farm", "AquaFarm", "Fish and greens together", "Agricultural Engineering", "plant", "🐟"],
    ["seed-bot", "SeedBot", "Plants seeds in straight rows", "Agricultural Engineering", "rover", "🌾"],
    ["cold-box", "ColdBox", "Solar cooling for vegetables", "Mechanical Engineering", "solar", "🧊"],
    ["attend-ai", "QuickRoll", "Attendance in one scan", "Computer Engineering", "phone", "🙋"],
    ["code-kids", "CodeKids", "Coding blocks for children", "Computer Engineering", "laptop", "🧒"],
    ["ar-lab", "AR Lab", "Lab practicals in 3D", "Computer Engineering", "vr", "🔬"],
    ["fire-drone", "FireScout", "Spots forest fires early", "Electronics Engineering", "drone", "🌲"],
    ["noise-map", "NoiseMap", "City noise on a live map", "Electronics Engineering", "board", "🔊"],
    ["park-easy", "ParkEasy", "Find a free parking spot", "Computer Engineering", "phone", "🅿️"],
    ["steel-joint", "BoltFree", "Joints that build without bolts", "Civil Engineering", "bridge", "🔩"],
    ["soil-check", "SoilCheck", "Pocket soil tester", "Agricultural Engineering", "board", "🪱"],
    ["print-home", "PrintHome", "Printed concrete rooms", "Architecture", "printer", "🏠"],
    ["bamboo-lab", "BambooLab", "Strong frames from bamboo", "Architecture", "bridge", "🎍"],
    ["light-wall", "LightWall", "Walls that let daylight in", "Architecture", "books", "🪟"],
    ["temple-scan", "TempleScan", "3D records of heritage", "Geomatics Engineering", "vr", "🛕"],
    ["trail-map", "TrailMap", "Safer trekking routes", "Geomatics Engineering", "tower", "🗺️"],
    ["slide-sense", "SlideSense", "Landslide movement sensors", "Geomatics Engineering", "board", "⛰️"],
    ["sat-ground", "GroundStation", "Listen to satellites", "Electronics Engineering", "tower", "📡"],
    ["cube-sat", "CubeLab", "A satellite in a shoebox", "Aerospace Engineering", "solar", "🛰️"],
    ["jet-model", "JetBench", "A desk-size jet engine test", "Aerospace Engineering", "turbine", "✈️"],
    ["glider", "HillGlider", "Long flights, tiny battery", "Aerospace Engineering", "drone", "🪁"],
    ["clean-stove", "CleanStove", "Less smoke, less wood", "Mechanical Engineering", "cup", "🪵"],
    ["water-atm", "WaterPoint", "Refill bottles by QR", "Electrical Engineering", "tank", "💧"],
    ["exo-knee", "ExoKnee", "Support for tired knees", "Mechanical Engineering", "robotarm", "🦿"],
    ["mind-play", "MindPlay", "Games you control by focus", "Computer Engineering", "vr", "🧠"],
    ["safe-ride", "SafeRide", "A helmet that calls for help", "Electronics Engineering", "bag", "⛑️"],
    ["dairy-iot", "MilkCheck", "Milk quality in a minute", "Chemical Engineering", "cup", "🥛"],
    ["fuel-cell", "HydroCell", "Power from hydrogen", "Chemical Engineering", "turbine", "🧪"],
    ["loom-bot", "LoomBot", "Automatic pattern weaving", "Industrial Engineering", "printer", "🧵"],
    ["queue-less", "QueueLess", "Hospital tickets on your phone", "Computer Engineering", "phone", "🏥"]
  ]);
  add("partner", [
    ["snack-lane", "Snack Lane", "Momo, chatpate and more", "Food partner", "cup", "🥟"],
    ["juice-bar", "Juice Bar", "Pressed in front of you", "Food partner", "cup", "🧃"],
    ["fit-club", "Fit Club", "Student gym passes", "Fitness partner", "bag", "🏋️"],
    ["sound-lab", "Sound Lab", "Headphones to try on", "Audio partner", "phone", "🎧"],
    ["game-zone", "Game Zone", "Play the finals here", "Gaming partner", "vr", "🎮"],
    ["maker-store", "Maker Store", "Sensors, boards, motors", "Components partner", "board", "🧰"],
    ["print-pro", "PrintPro", "3D prints in a day", "Services partner", "printer", "🖨️"],
    ["cloud-desk", "Cloud Desk", "Free credits for projects", "Cloud partner", "laptop", "☁️"],
    ["study-out", "Study Out", "Plan your masters", "Education partner", "books", "🎓"],
    ["trek-gear", "Trek Gear", "Rent boots and bags", "Outdoor partner", "bag", "🥾"],
    ["solar-home", "SolarHome", "Panels for your rooftop", "Energy partner", "solar", "🔆"],
    ["safe-bank", "SafeBank", "Student savings account", "Banking partner", "card", "🏦"],
    ["ride-go", "RideGo", "Campus rides for less", "Mobility partner", "phone", "🚕"],
    ["pixel-cam", "Pixel Cam", "Cameras and drones", "Imaging partner", "drone", "📷"],
    ["design-hub", "Design Hub", "CAD software for students", "Software partner", "laptop", "📐"],
    ["blood-bank", "Give Blood", "Register as a donor", "Community partner", "card", "🩸"],
    ["start-fund", "StartFund", "Seed money for student ideas", "Investment partner", "card", "🚀"],
    ["tee-print", "TeePrint", "Print your team shirt", "Apparel partner", "bag", "👕"],
    ["ink-paper", "Ink & Paper", "Stationery at campus price", "Stationery partner", "books", "✏️"],
    ["eye-care", "Eye Care", "Free eye test at the stall", "Health partner", "card", "👓"]
  ]);
  add("partner", [
    ["volt-van", "CargoVolt", "An electric SUV that hauls", "Volta Motors", "suv", "🚐"],
    ["city-mini", "CityMini", "Small car, easy parking", "Mini Motors", "car", "🚘"],
    ["glide-x", "Glide X", "A scooter for two", "Glide Scooters", "scooter", "🛵"],
    ["ridge-bike", "Ridge 1", "Electric dirt fun", "Ridge Motorcycles", "motorbike", "🏍️"],
    ["fold-bike", "FoldRide", "Folds in ten seconds", "FoldRide Cycles", "ebike", "🚴"],
    ["tuk-cargo", "TukCargo", "Three wheels, big loads", "Tuk Works", "rickshaw", "🛺"],
    ["fast-charge", "ChargeHub", "Ten minutes to go", "ChargeHub Energy", "charger", "⚡"]
  ], { display: "vehicle" });
})();
