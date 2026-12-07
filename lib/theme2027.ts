import { cdn } from "@/lib/cdn";

// Content for /edition-2027/theme. Images live in S3 under
// designpovindia.com/temp/2027/theme/ and are served through CloudFront.
const img = (file: string) => cdn(`/temp/2027/theme/${file}`);

export const THEME_2027 = {
  eyebrow: "Theme 2027",
  title: "The Middle Ground:",
  subtitle: "The Art and Beauty of the In-Between",
  // TODO: swap in the vase-and-rock hero once it is uploaded.
  heroImage: img("05-bombay-sapphire.webp"),
  intro: [
    "Think of the places in a building you remember longest. You don’t think of the grand rooms. They’re the verandah where you waited for the rain to ease, the landing where two staircases meet, or the doorway where a conversation happened. Spaces like these never belonged fully to one idea, and that’s why they stayed with you.",
    "To honour the non-binary nature of design and architecture, Design POV ‘27’s theme is Middle Ground.",
    "We know the phrase usually carries a faint apology, as if the middle were a place to settle. But we’re retiring that reading. A middle ground is where design asks for a sharper eye, a steadier hand, and a willingness to let two things that disagree share a space.",
  ],
};

export type ThemeVisual = {
  title: string;
  /** "Place | Architect" */
  credit: string;
  /** The pair of opposites the building holds, e.g. "Open and Closed". */
  pair: string;
  description: string[];
  src: string;
  /** Width/height of the photo, so the column keeps its natural proportions. */
  aspect: number;
};

export const THEME_2027_VISUALS: ThemeVisual[] = [
  {
    title: "Iberê Camargo Foundation",
    credit: "Porto Alegre, Brazil | Álvaro Siza",
    pair: "Open and Closed",
    description: [
      "Siza gave the foundation a calm white concrete body on a scarp above Lake Guaíba, then let a stack of covered ramps emerge from its façade. The galleries are enclosed and the ramps are enclosed too, yet the ramps stand apart from the exhibition spaces and open to the city through small, carefully placed windows.",
      "The middle ground is that long passage between rooms. It is a place that is neither quite a gallery nor quite the street, where a visitor carries the memory of one room toward the next while glimpsing Porto Alegre and the water beyond. The building makes the act of moving between inside and outside part of how the art is seen.",
    ],
    src: img("01-ibere-camargo.webp"),
    aspect: 1777 / 2208,
  },
  {
    title: "Francis Kéré's Serpentine Pavilion",
    credit: "London, United Kingdom | Diébédo Francis Kéré",
    pair: "Fragile and Stable",
    description: [
      "A broad timber roof, carried on a slender steel framework, rises over a courtyard in Kensington Gardens. The pavilion stood for one summer only, yet it was modelled on the tree in Kéré's home village of Gando, a place where people have gathered for generations. Its walls of stacked timber are stained indigo, a colour of celebration in Burkina Faso, and an oculus in the roof turns London rain into a waterfall at the centre of the courtyard.",
      "The middle ground is the courtyard itself, a place built from light and temporary parts that still holds people together and lets the weather become part of the gathering.",
    ],
    src: img("02-serpentine-pavilion.jpg"),
    aspect: 1540 / 944,
  },
  {
    title: "Niterói Contemporary Art Museum",
    credit: "Niterói, Brazil | Oscar Niemeyer",
    pair: "Natural and Manmade",
    description: [
      "Niemeyer set a saucer-shaped museum on a rocky outcrop above Guanabara Bay and likened it to a flower growing out of the rock. A reflecting pool circles its slender base, and a red ramp, nearly a hundred metres long, curls up to the entrance. The form is an unmistakable invention, yet it seems to belong to the headland as much as the stone does.",
      "The middle ground is the ascent and the circular promenade at the top, where angled windows open onto Sugar Loaf Mountain and the bay, and landscape and architecture take turns leading the view.",
    ],
    src: img("03-niteroi-museum.jpg"),
    aspect: 547 / 365,
  },
  {
    title: "Church of the Light",
    credit: "Ibaraki, Osaka, Japan | Tadao Ando",
    pair: "Dark and Light",
    description: [
      "Ando built a plain concrete chapel and cut a cross into the wall behind the altar. Everything else in the room is kept spare and dim.",
      "The middle ground is the dimness itself, a quiet interval in which your eyes adjust and the cross slowly gains its full meaning. The darkness gives the cross its weight, and the cross gives the darkness its purpose. What the room offers is a state of attention that exists only between the two.",
    ],
    src: img("04-church-of-the-light.jpg"),
    aspect: 768 / 1024,
  },
  {
    title: "Bombay Sapphire Distillery, Laverstoke Mill",
    credit: "Hampshire, United Kingdom | Heatherwick Studio",
    pair: "Solid and Transparent",
    description: [
      "The mill had made paper beside the River Test for centuries, and by 2010 its buildings had grown crowded and its river sat hidden in a concrete channel. Heatherwick Studio refurbished the brick complex and opened the river out, widening it to make room for something new. Two curving glasshouses, one tropical and one Mediterranean, now reach toward the water, heated by warm air from the distilling process in the building behind them.",
      "The middle ground is the pipework that joins the two. Heat from the solid, working distillation hall travels into the transparent glasshouses, so the botanicals grow on the energy of the process that uses them. Brick and glass are kept in constant exchange rather than set against each other.",
    ],
    src: img("05-bombay-sapphire.webp"),
    aspect: 16 / 9,
  },
  {
    title: "The Dancing House",
    credit: "Prague, Czech Republic | Vlado Milunić and Frank Gehry",
    pair: "Curvilinear and Rectilinear",
    description: [
      "On a riverfront plot left vacant after the 1945 bombing, Milunić and Gehry placed two towers that lean into each other. One is a more upright, formal stone tower, and the other is a glass tower with a narrow waist that curves toward its partner. Their nickname comes from the dancers Fred Astaire and Ginger Rogers.",
      "The middle ground is the point where the two meet, where a curve rests against a straight line. The house stands out sharply among the older buildings around it, yet it also holds its place in the street and moves with it.",
    ],
    src: img("06-dancing-house.jpg"),
    aspect: 2560 / 1807,
  },
  {
    title: "Guggenheim Museum Bilbao",
    credit: "Bilbao, Spain | Frank Gehry",
    pair: "Fluid and Grounded",
    description: [
      "The museum sits on the edge of the Nervión, on a former docklands site that the city has since reclaimed. Nineteen galleries radiate from a central atrium more than fifty metres high. Ten follow a classic orthogonal plan clad in limestone, and nine swirl in titanium. From the river, the profile recalls a ship, a nod to the industrial past of the port.",
      "The middle ground is the pairing of the two languages in a single building, where steady stone blocks anchor the moving titanium forms, and a broad stairway brings visitors down from the city to the water.",
    ],
    src: img("07-guggenheim-bilbao.jpg"),
    aspect: 16 / 9,
  },
  {
    title: "Therme Vals",
    credit: "Vals, Switzerland | Peter Zumthor",
    pair: "Heavy and Ephemeral",
    description: [
      "Zumthor set the baths half buried in a hillside above the only thermal springs in the canton, built from tens of thousands of locally quarried quartzite slabs and covered by a grass roof. The result feels less like a pavilion and more like a quarry or a cave, a mass cut out of the mountain. Narrow slots in the roof and walls then let thin lines of light fall across the water, while steam, reflections, and the sound of water against stone fill the rooms.",
      "The middle ground is the bathing hall itself, where the weight of the stone is shaped to hold things that stay for a moment only: light, vapour, and sound. The bather, warm and still in the water, becomes part of that exchange.",
    ],
    src: img("08-therme-vals.webp"),
    aspect: 1600 / 2027,
  },
];
