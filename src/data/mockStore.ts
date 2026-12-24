import type {
  Account,
  Category,
  Coupon,
  Database,
  Day,
  Game,
  Registration,
  Role,
} from "@/types/xenesis";

export const STORAGE_KEY = "xenesis:demo:2";
export const SESSION_KEY = "xenesis:account";
export const ARJUN = "22BECE30142";
const gameList: [
  string,
  string,
  Category,
  number,
  number,
  number,
  number,
  string,
  Day,
  string,
  string,
][] = [
  [
    "bgmi",
    "BGMI",
    "Esports",
    4,
    200,
    32,
    24,
    "IT Block • Lab 301",
    1,
    "09:30",
    "Four-player squads play three maps. Placement and finishes decide the standings. Mobile devices only.",
  ],
  [
    "free-fire",
    "Free Fire MAX",
    "Esports",
    4,
    200,
    32,
    26,
    "IT Block • Lab 302",
    1,
    "11:00",
    "Battle royale in four-player squads. Bring your own phone. Emulators and macros are prohibited.",
  ],
  [
    "cricket",
    "Mini Cricket",
    "Outdoor",
    6,
    300,
    24,
    18,
    "Main Ground",
    1,
    "09:00",
    "Five overs per side with a tennis ball. A bowler can deliver up to two overs. Ties go to a super over.",
  ],
  [
    "chess",
    "Chess",
    "Indoor",
    1,
    50,
    64,
    48,
    "Seminar Hall A",
    2,
    "10:00",
    "Swiss pairing with a 10+5 clock. Touch-move applies. Switch off electronic devices during play.",
  ],
  [
    "valorant",
    "Valorant",
    "Esports",
    5,
    250,
    16,
    12,
    "Computer Lab 1",
    1,
    "12:30",
    "Five versus five on institute PCs. Single elimination with a best-of-three final.",
  ],
  [
    "football",
    "Football",
    "Outdoor",
    5,
    250,
    16,
    11,
    "Sports Ground",
    2,
    "09:30",
    "Five-a-side with ten-minute halves. Wear shin guards. Draws go to penalties.",
  ],
  [
    "fc",
    "EA Sports FC",
    "Esports",
    1,
    100,
    32,
    19,
    "Activity Room",
    2,
    "10:30",
    "Play one-on-one with six-minute halves. Use standard team settings.",
  ],
  [
    "cod",
    "Call of Duty Mobile",
    "Esports",
    5,
    250,
    16,
    10,
    "IT Block • Lab 301",
    2,
    "10:00",
    "Best of three across Hardpoint, Domination and Search & Destroy. Phones only.",
  ],
  [
    "racing",
    "Asphalt Legends",
    "Esports",
    1,
    50,
    32,
    22,
    "IT Block • Lab 302",
    2,
    "13:00",
    "Race on the supplied tracks. Fastest combined time over three runs wins.",
  ],
  [
    "tt",
    "Table Tennis",
    "Indoor",
    1,
    50,
    32,
    24,
    "Sports Hall",
    1,
    "11:30",
    "Singles knockout. Best of three games to eleven with a two-point margin.",
  ],
  [
    "carrom",
    "Carrom",
    "Indoor",
    2,
    100,
    24,
    16,
    "Common Room",
    1,
    "10:00",
    "Doubles, best of three boards. Cover the queen on your next strike.",
  ],
  [
    "ludo",
    "Ludo",
    "Indoor",
    1,
    30,
    32,
    32,
    "Activity Room",
    1,
    "14:00",
    "Four per board. Bring all tokens home first to advance. Three consecutive sixes end a turn.",
  ],
  [
    "cube",
    "Speed Cubing",
    "Indoor",
    1,
    50,
    32,
    14,
    "Seminar Hall B",
    2,
    "11:30",
    "Bring a 3×3 cube. Average of five timed attempts with fifteen seconds of inspection.",
  ],
  [
    "pool",
    "8-Ball Pool",
    "Indoor",
    1,
    80,
    16,
    12,
    "Club Room",
    2,
    "14:00",
    "Call the pocket for the eight ball. Single elimination with a race to two frames.",
  ],
  [
    "basket",
    "Basketball 3×3",
    "Outdoor",
    3,
    150,
    16,
    9,
    "Basketball Court",
    1,
    "15:00",
    "Half-court games to 21 points or ten minutes. Clear the arc after every change of possession.",
  ],
  [
    "volleyball",
    "Volleyball",
    "Outdoor",
    6,
    300,
    16,
    8,
    "Volleyball Court",
    2,
    "11:00",
    "Six players on court. Best of three sets to fifteen. Rotate after winning back service.",
  ],
  [
    "badminton",
    "Badminton",
    "Outdoor",
    2,
    100,
    32,
    26,
    "Badminton Court",
    2,
    "08:30",
    "Doubles knockout. Games to 21 points. Bring your own rackets.",
  ],
  [
    "sprint",
    "100 m Sprint",
    "Outdoor",
    1,
    40,
    48,
    30,
    "Athletics Track",
    1,
    "08:30",
    "Stay in your assigned lane. Top eight qualifying times advance to the final.",
  ],
  [
    "tug",
    "Tug of War",
    "Fun Zone",
    6,
    180,
    16,
    13,
    "Central Lawn",
    1,
    "16:00",
    "Six per side. Best of three pulls. Do not wrap the rope around your hands.",
  ],
  [
    "hunt",
    "Treasure Hunt",
    "Fun Zone",
    4,
    120,
    32,
    21,
    "Library Plaza",
    2,
    "09:00",
    "Follow clues in order as a team. Stay within the marked campus zones.",
  ],
  [
    "darts",
    "Darts",
    "Fun Zone",
    1,
    30,
    40,
    22,
    "Central Lawn",
    2,
    "12:30",
    "Three rounds of three throws. Highest total wins. Wait behind the safety line.",
  ],
  [
    "toss",
    "Ring Toss",
    "Fun Zone",
    1,
    20,
    48,
    29,
    "Central Lawn",
    1,
    "12:00",
    "Five rings per attempt. Each target scores the value marked on its stand.",
  ],
  [
    "mime",
    "Dumb Charades",
    "Fun Zone",
    3,
    90,
    24,
    15,
    "Open Air Stage",
    2,
    "15:00",
    "One actor and two guessers. No words or lip reading. Each round lasts sixty seconds.",
  ],
  [
    "tower",
    "Jenga",
    "Fun Zone",
    1,
    30,
    32,
    18,
    "Activity Room",
    2,
    "15:30",
    "Move one block at a time with one hand. The player who topples the tower is eliminated.",
  ],
];
const person = (
  id: string,
  name: string,
  role: Role,
  department: string,
  gameId?: string,
): Account => ({
  id,
  name,
  role,
  department,
  gameId,
  email: id.toLowerCase() + "@ldrp.demo",
});
export const demoAccounts: Account[] = [
  person(ARJUN, "Arjun Patel", "student", "Computer Engineering"),
  person("ORG01", "Riya Shah", "organizer", "Esports", "bgmi"),
  person("ORG02", "Dev Mehta", "organizer", "Esports", "free-fire"),
  person("ORG03", "Dhruv Desai", "organizer", "Sports", "cricket"),
  person("ORG04", "Isha Trivedi", "organizer", "Indoor", "chess"),
  person("FAC01", "Dr. Neha Joshi", "teacher", "Faculty"),
  person("ADMIN", "Aditi Shah", "admin", "Event committee"),
];
export const demoTitles = [
  "Student",
  "PUBG / BGMI Organizer",
  "Free Fire MAX Organizer",
  "Mini Cricket Organizer",
  "Chess Organizer",
  "Teacher / Faculty",
  "Super Admin",
];
export const departments = [
  "Computer Engineering",
  "Information Technology",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electronics & Communication",
  "Other",
];
const first =
  "Aarav Kavya Dhruv Isha Rohan Diya Krish Aanya Vivaan Meera Harsh Mahi Om Ananya Dev Sana Ishaan Jiya Parth Nisha Jay Kiara Yash Nidhi Karan Zara Aryan Riddhi Veer Disha Rudra Tanvi Meet Khushi Sai Vani Aditya Hetvi".split(
    " ",
  );
const last =
  "Shah Mehta Desai Patel Joshi Sharma Acharya Jain Pandya Singh Trivedi Verma Modi Gupta Thakkar Rathod Chauhan".split(
    " ",
  );
const nameFor = (i: number) =>
  first[i % first.length] +
  " " +
  last[(i * 7 + Math.floor(i / first.length)) % last.length];
const teams =
  "Phoenix Hydra Vector Velocity Neon Alpha Crimson Void Storm Royal Pixel Nova Iron Lunar Cyber Night Rebel Quantum Shadow Solar Titan Mystic Frost Apex Turbo Venom Silver Flash Phantom Dark Blue Rogue".split(
    " ",
  );
// Weighted daily traffic, with higher demand toward the end of registration.
function registrationDay(index: number) {
  const cumulative = [2, 3, 5, 7, 10, 14, 17, 20, 24, 29, 35, 43];
  return cumulative.findIndex((limit) => (index * 13) % 43 < limit);
}
export function seed(): Database {
  const games: Game[] = gameList.map(
    (
      [id, name, category, size, fee, capacity, filled, venue, day, time, rule],
      i,
    ) => ({
      id,
      name,
      category,
      minTeamSize: size,
      maxTeamSize: size,
      fee,
      capacity,
      filled,
      venue,
      day,
      time,
      registrationOpen: id !== "tower",
      announcementActive: false,
      art: "/art/game" + i + ".webp",
      rules: [
        rule,
        "Check in 20 minutes before your slot with a college ID.",
        "Only registered players may compete. The referee’s decision is final.",
      ],
    }),
  );
  const accounts = demoAccounts.map((a) => ({ ...a }));
  const registrations: Registration[] = [];
  const coupons: Coupon[] = [];
  const add = (p: Account, g: Game, j: number, i: number) => {
    const index = registrations.length,
      pending = index % 5 === 1,
      failed = index > 3 && index % 17 === 0;
    const payment = failed ? "Failed" : pending ? "Pending" : "Paid";
    registrations.push({
      id: "XEN-2026-" + (1001 + index),
      gameId: g.id,
      studentId: p.id,
      captain: p.name,
      phone: "98XXXX" + String(index + 1001),
      squad:
        g.maxTeamSize > 1
          ? teams[j % 32] +
            " " +
            ["Wolves", "Riders", "Knights", "Force", "Rush"][i % 5]
          : "",
      players: Array.from({ length: g.maxTeamSize - 1 }, (_, k) =>
        nameFor(800 + 6 * index + k),
      ),
      substitute: g.maxTeamSize > 1 && j % 3 === 0 ? nameFor(999 + index) : "",
      method: failed
        ? "Online"
        : pending || index % 3 === 2
          ? "Offline"
          : "Online",
      payment,
      status: payment === "Paid" && index % 9 !== 4 ? "Confirmed" : "Pending",
      amount: g.fee,
      date: new Date(
        Date.UTC(
          2026,
          11,
          10 + registrationDay(index),
          4 + (index % 10),
          index % 60,
        ),
      ).toISOString(),
    });
    coupons.push({
      id: "XEN-FOOD-" + (5001 + index),
      paymentVerified: payment === "Paid",
      studentId: p.id,
      name: p.name,
      payment,
      used:
        payment === "Paid" && index % 6 === 2
          ? {
              1: "2026-12-28T07:30:00.000Z",
              ...(index % 4 === 0 ? { 2: "2026-12-29T07:40:00.000Z" } : {}),
            }
          : {},
    });
  };
  // Keep all four demo organizer games available for the example student.
  const rosterOrder = [
    games.find((g) => g.id === "fc")!,
    ...games.filter((g) => g.id !== "fc"),
  ];
  rosterOrder.forEach((g, i) => {
    for (let j = 0; j < g.filled; j++) {
      const n = registrations.length;
      const p =
        n === 0
          ? accounts[0]
          : person(
              22 + (n % 3) + "BECE" + (30500 + n),
              nameFor(n),
              "student",
              departments[n % 6],
            );
      if (n) accounts.push(p);
      add(p, g, j, i);
    }
  });
  const announcements = [
    {
      title: "Squad check-in opens at 9 AM",
      body: "BGMI captains, bring your complete roster and student IDs to Lab 301 on Day 1.",
      date: "2026-12-20T08:30:00Z",
    },
    {
      title: "Collect lunch with your digital pass",
      body: "Open Food Coupons in your student portal. Show your QR at the central lawn counter between noon and 2 PM each day.",
      date: "2026-12-19T06:15:00Z",
    },
    {
      title: "Outdoor fixtures released",
      body: "Find your venue and reporting time in the event schedule. Report 20 minutes before your match.",
      date: "2026-12-18T10:00:00Z",
    },
  ].map((n, i) => ({ ...n, id: String(i) }));
  return {
    schemaVersion: 3,
    historicalPayments: [],
    accounts,
    games,
    registrations,
    coupons,
    announcements,
    settings: {
      date: "2026-12-28",
      contact: "xenesis@ldrp.demo",
      registrationOpen: true,
      isSiteLive: true,
      lockdownMessage: "",
    },
    scans: [],
    passwords: {},
  };
}
