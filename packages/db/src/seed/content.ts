import type { StayTypeType } from '@calator/schemas/constants';

/**
 * The seed's content, authored rather than generated.
 *
 * Twenty-four stays and their summaries are what a reviewer actually reads. A
 * generator gives you "Gorgeous Cotton Chair" and visible lorem; curated pools give
 * you something that looks like a product. The PRNG still decides which pieces pair
 * up, how many reviews a stay gets and where its blocked ranges fall — that is the
 * part randomness is good at.
 *
 * See `docs/decisions.md` — "Deviation logged: no faker in the seed".
 */

export interface CityFixture {
  city: string;
  country: string;
  lat: number;
  lng: number;
}

export const CITIES = {
  lisbon: { city: 'Lisbon', country: 'Portugal', lat: 38.7223, lng: -9.1393 },
  brasov: { city: 'Brașov', country: 'Romania', lat: 45.6579, lng: 25.6012 },
  porto: { city: 'Porto', country: 'Portugal', lat: 41.1579, lng: -8.6291 },
  ljubljana: { city: 'Ljubljana', country: 'Slovenia', lat: 46.0569, lng: 14.5058 },
  galway: { city: 'Galway', country: 'Ireland', lat: 53.2707, lng: -9.0568 },
  bergen: { city: 'Bergen', country: 'Norway', lat: 60.3913, lng: 5.3221 },
} as const satisfies Record<string, CityFixture>;

export type CityKeyType = keyof typeof CITIES;

export interface StayFixture {
  slug: string;
  name: string;
  type: StayTypeType;
  cityKey: CityKeyType;
  description: string;
  nightlyPriceCents: number;
  cleaningFeeCents: number;
  maxGuests: number;
  /**
   * Non-empty tuples, not plain arrays. The seed picks one at random to compose a
   * summary sentence, and `rng.pick` refuses an array it cannot promise an element
   * from — so "every stay has at least one amenity" is checked where the fixtures are
   * written rather than asserted with a cast where they are read.
   */
  amenities: [string, ...string[]];
  vibeTags: [string, ...string[]];
}

/**
 * Prices are integer cents, deliberately spread across a wide range so the price
 * filter and both sort directions have something real to do.
 */
export const STAYS: readonly StayFixture[] = [
  /* --- Lisbon ----------------------------------------------------------- */
  {
    slug: 'alfama-tile-house',
    name: 'Alfama Tile House',
    type: 'apartment',
    cityKey: 'lisbon',
    description:
      'A restored two-bedroom on one of Alfama\u2019s stepped lanes, with the original azulejo tiling kept and the rest stripped back to lime plaster. The kitchen window frames the river; the tram passes close enough to hear and far enough not to wake you.',
    nightlyPriceCents: 14_500,
    cleaningFeeCents: 4_000,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Air conditioning', 'River view'],
    vibeTags: ['historic', 'central', 'quiet mornings'],
  },
  {
    slug: 'graca-rooftop-studio',
    name: 'Graça Rooftop Studio',
    type: 'apartment',
    cityKey: 'lisbon',
    description:
      'A top-floor studio with its own square of roof terrace, one flight above the Graça miradouro. Small inside, generous outside — the terrace is where you will spend the evening, and the sunset does most of the work.',
    nightlyPriceCents: 9_800,
    cleaningFeeCents: 3_000,
    maxGuests: 2,
    amenities: ['Wi-Fi', 'Terrace', 'Kitchenette', 'Air conditioning'],
    vibeTags: ['sunsets', 'compact', 'romantic'],
  },
  {
    slug: 'hotel-praca-do-comercio',
    name: 'Hotel Praça do Comércio',
    type: 'hotel',
    cityKey: 'lisbon',
    description:
      'A thirty-room hotel on the arcaded side of the square, with high ceilings, tall shutters and a breakfast room that opens at seven for people catching early trains. Ask for a room on the courtyard if you sleep lightly.',
    nightlyPriceCents: 21_000,
    cleaningFeeCents: 0,
    maxGuests: 3,
    amenities: ['Wi-Fi', 'Breakfast included', 'Air conditioning', '24h reception', 'Elevator'],
    vibeTags: ['classic', 'central', 'service'],
  },
  {
    slug: 'cais-do-sodre-loft',
    name: 'Cais do Sodré Loft',
    type: 'apartment',
    cityKey: 'lisbon',
    description:
      'A converted print workshop near the ferry terminal: concrete floors, black steel, and six-metre windows facing west. Nightlife is two streets away, which is either the point or the problem depending on the night.',
    nightlyPriceCents: 17_500,
    cleaningFeeCents: 5_000,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Workspace', 'Air conditioning'],
    vibeTags: ['industrial', 'nightlife', 'spacious'],
  },

  /* --- Brașov ----------------------------------------------------------- */
  {
    slug: 'tampa-forest-cabin',
    name: 'Tâmpa Forest Cabin',
    type: 'cabin',
    cityKey: 'brasov',
    description:
      'A timber cabin on the shoulder of Tâmpa, twenty minutes on foot above the old town and entirely surrounded by beech. Wood stove, deep windows, and no through road — the loudest thing at night is the stove settling.',
    nightlyPriceCents: 11_000,
    cleaningFeeCents: 3_500,
    maxGuests: 5,
    amenities: ['Wi-Fi', 'Wood stove', 'Kitchen', 'Free parking', 'Mountain view'],
    vibeTags: ['forest', 'quiet', 'hiking'],
  },
  {
    slug: 'council-square-apartment',
    name: 'Council Square Apartment',
    type: 'apartment',
    cityKey: 'brasov',
    description:
      'First floor on the square itself, with three windows over the fountain and the Black Church a short walk behind. Thick walls keep it cool in August; the market below starts early on Saturdays.',
    nightlyPriceCents: 8_500,
    cleaningFeeCents: 2_500,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Heating'],
    vibeTags: ['central', 'historic', 'good value'],
  },
  {
    slug: 'schei-guesthouse',
    name: 'Șchei Guesthouse',
    type: 'hotel',
    cityKey: 'brasov',
    description:
      'Eight rooms in a family house in the Șchei quarter, run by the family that lives on the ground floor. Breakfast is whatever the market had that morning, and it is the reason people come back.',
    nightlyPriceCents: 6_900,
    cleaningFeeCents: 0,
    maxGuests: 3,
    amenities: ['Wi-Fi', 'Breakfast included', 'Free parking', 'Heating', 'Garden'],
    vibeTags: ['family-run', 'homely', 'good value'],
  },
  {
    slug: 'poiana-observatory',
    name: 'The Poiana Observatory',
    type: 'unique',
    cityKey: 'brasov',
    description:
      'A decommissioned amateur observatory above Poiana Brașov, converted to sleep two under the original rotating dome. The telescope stays. On a clear night you will not go to bed at a sensible hour.',
    nightlyPriceCents: 19_500,
    cleaningFeeCents: 6_000,
    maxGuests: 2,
    amenities: ['Wi-Fi', 'Wood stove', 'Kitchenette', 'Free parking', 'Telescope'],
    vibeTags: ['one of a kind', 'stargazing', 'remote'],
  },

  /* --- Porto ------------------------------------------------------------ */
  {
    slug: 'ribeira-riverfront-rooms',
    name: 'Ribeira Riverfront Rooms',
    type: 'hotel',
    cityKey: 'porto',
    description:
      'Twelve rooms in a narrow six-storey house on the quay, each one a different shape because the building refused to be regular. The top two have the bridge view; the lower ones have the quiet.',
    nightlyPriceCents: 16_000,
    cleaningFeeCents: 0,
    maxGuests: 2,
    amenities: ['Wi-Fi', 'Breakfast included', 'River view', 'Air conditioning'],
    vibeTags: ['riverside', 'views', 'central'],
  },
  {
    slug: 'cedofeita-artist-flat',
    name: 'Cedofeita Artist Flat',
    type: 'apartment',
    cityKey: 'porto',
    description:
      'A working painter\u2019s flat let out between residencies — north light, a wall of books, and a kitchen table that has clearly hosted long dinners. Galleries and record shops on the same street.',
    nightlyPriceCents: 10_500,
    cleaningFeeCents: 3_000,
    maxGuests: 3,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Workspace', 'Heating'],
    vibeTags: ['creative', 'neighbourhood', 'light'],
  },
  {
    slug: 'gaia-cellar-loft',
    name: 'Gaia Cellar Loft',
    type: 'apartment',
    cityKey: 'porto',
    description:
      'The upper floor of a former port lodge across the river, with the barrel hoists still bolted to the beams. Ten minutes over the bridge to the old town, and a much better view back at it.',
    nightlyPriceCents: 13_500,
    cleaningFeeCents: 4_000,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'River view', 'Air conditioning', 'Elevator'],
    vibeTags: ['views', 'historic', 'spacious'],
  },
  {
    slug: 'bolhao-market-studio',
    name: 'Bolhão Market Studio',
    type: 'apartment',
    cityKey: 'porto',
    description:
      'A compact studio directly above the market hall. You will be woken by crates at six and eating extremely well by eight. Best for one or two people who came to eat.',
    nightlyPriceCents: 7_200,
    cleaningFeeCents: 2_500,
    maxGuests: 2,
    amenities: ['Wi-Fi', 'Kitchenette', 'Air conditioning'],
    vibeTags: ['food', 'compact', 'good value'],
  },

  /* --- Ljubljana -------------------------------------------------------- */
  {
    slug: 'ljubljanica-canal-house',
    name: 'Ljubljanica Canal House',
    type: 'apartment',
    cityKey: 'ljubljana',
    description:
      'Two floors of a pastel house on the river, with a balcony over the water and the Sunday flea market directly below. Everything in the centre is a ten-minute walk, including the funicular.',
    nightlyPriceCents: 12_000,
    cleaningFeeCents: 3_500,
    maxGuests: 5,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Balcony', 'Heating'],
    vibeTags: ['riverside', 'central', 'family'],
  },
  {
    slug: 'metelkova-art-hotel',
    name: 'Metelkova Art Hotel',
    type: 'hotel',
    cityKey: 'ljubljana',
    description:
      'A former barracks where each room was given to a different artist and none of them agreed on anything. Loud in the best sense, and quieter than its reputation suggests once the doors close.',
    nightlyPriceCents: 9_500,
    cleaningFeeCents: 0,
    maxGuests: 3,
    amenities: ['Wi-Fi', 'Breakfast included', 'Bar', 'Heating'],
    vibeTags: ['creative', 'unusual', 'social'],
  },
  {
    slug: 'tivoli-park-cottage',
    name: 'Tivoli Park Cottage',
    type: 'cabin',
    cityKey: 'ljubljana',
    description:
      'A gardener\u2019s cottage at the quiet end of Tivoli Park, with a wood stove and a hedge that hides it from the path. Fifteen minutes from the centre and it may as well be another country.',
    nightlyPriceCents: 14_000,
    cleaningFeeCents: 4_500,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Wood stove', 'Kitchen', 'Free parking', 'Garden'],
    vibeTags: ['garden', 'quiet', 'green'],
  },
  {
    slug: 'the-dragon-water-tower',
    name: 'The Dragon Water Tower',
    type: 'unique',
    cityKey: 'ljubljana',
    description:
      'Three circular rooms stacked inside a nineteenth-century water tower, joined by the original iron stair. The top room is all window. There is no lift, and the climb is the point.',
    nightlyPriceCents: 22_500,
    cleaningFeeCents: 6_500,
    maxGuests: 2,
    amenities: ['Wi-Fi', 'Kitchenette', 'City view', 'Heating'],
    vibeTags: ['one of a kind', 'views', 'romantic'],
  },

  /* --- Galway ----------------------------------------------------------- */
  {
    slug: 'claddagh-quay-cottage',
    name: 'Claddagh Quay Cottage',
    type: 'cabin',
    cityKey: 'galway',
    description:
      'A whitewashed fisherman\u2019s cottage at the mouth of the Corrib, low-ceilinged and warm, with a half-door onto the quay. Swans in the morning, and the Latin Quarter over the bridge.',
    nightlyPriceCents: 13_000,
    cleaningFeeCents: 4_000,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'Fireplace', 'Washer', 'Sea view'],
    vibeTags: ['coastal', 'cosy', 'walkable'],
  },
  {
    slug: 'shop-street-townhouse',
    name: 'Shop Street Townhouse',
    type: 'apartment',
    cityKey: 'galway',
    description:
      'Above a bookshop in the middle of everything, up a stair that has been there since 1840. Music from the street until late — bring the earplugs in the drawer or, better, go down and join it.',
    nightlyPriceCents: 11_500,
    cleaningFeeCents: 3_500,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Heating'],
    vibeTags: ['central', 'music', 'lively'],
  },
  {
    slug: 'salthill-sea-rooms',
    name: 'Salthill Sea Rooms',
    type: 'hotel',
    cityKey: 'galway',
    description:
      'A twenty-room house on the promenade facing straight out at the bay, with a drying room for wetsuits and a kettle in reception that is never off. Walk the prom, kick the wall, come back for tea.',
    nightlyPriceCents: 15_500,
    cleaningFeeCents: 0,
    maxGuests: 3,
    amenities: ['Wi-Fi', 'Breakfast included', 'Sea view', 'Free parking', 'Heating'],
    vibeTags: ['coastal', 'family', 'restful'],
  },
  {
    slug: 'connemara-lightkeepers-house',
    name: "Connemara Lightkeeper's House",
    type: 'unique',
    cityKey: 'galway',
    description:
      'The keeper\u2019s house beside a working light on the Connemara coast, an hour out of the city and considerably further in every other sense. Weather comes in sideways; the stove is up to it.',
    nightlyPriceCents: 24_000,
    cleaningFeeCents: 7_000,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Wood stove', 'Kitchen', 'Free parking', 'Sea view'],
    vibeTags: ['one of a kind', 'remote', 'wild'],
  },

  /* --- Bergen ----------------------------------------------------------- */
  {
    slug: 'bryggen-wharf-apartment',
    name: 'Bryggen Wharf Apartment',
    type: 'apartment',
    cityKey: 'bergen',
    description:
      'Inside the old Hanseatic wharf, where the floors slope and the beams are four hundred years old and entirely honest about it. Double glazing keeps the harbour out; the view keeps it in.',
    nightlyPriceCents: 20_000,
    cleaningFeeCents: 5_500,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Harbour view', 'Heating'],
    vibeTags: ['historic', 'harbour', 'central'],
  },
  {
    slug: 'floyen-slope-cabin',
    name: 'Fløyen Slope Cabin',
    type: 'cabin',
    cityKey: 'bergen',
    description:
      'A black-stained cabin partway up Fløyen, reached on foot from the funicular\u2019s middle stop. Drying rack by the stove, boots by the door, and the whole city laid out below the front window.',
    nightlyPriceCents: 17_000,
    cleaningFeeCents: 5_000,
    maxGuests: 5,
    amenities: ['Wi-Fi', 'Wood stove', 'Kitchen', 'City view', 'Heating'],
    vibeTags: ['hiking', 'views', 'cosy'],
  },
  {
    slug: 'nordnes-harbour-rooms',
    name: 'Nordnes Harbour Rooms',
    type: 'hotel',
    cityKey: 'bergen',
    description:
      'A small hotel on the Nordnes peninsula, five minutes from the fish market and away from the coach traffic. Sea baths at the end of the street, open year round for the brave.',
    nightlyPriceCents: 18_500,
    cleaningFeeCents: 0,
    maxGuests: 2,
    amenities: ['Wi-Fi', 'Breakfast included', 'Harbour view', 'Heating', 'Elevator'],
    vibeTags: ['harbour', 'quiet', 'service'],
  },
  {
    slug: 'the-fjord-boathouse',
    name: 'The Fjord Boathouse',
    type: 'unique',
    cityKey: 'bergen',
    description:
      'A red naust on stilts over the water, half an hour north of the city, with the original slipway still running under the floor. You can fish from the bedroom window, and people do.',
    nightlyPriceCents: 26_000,
    cleaningFeeCents: 7_500,
    maxGuests: 4,
    amenities: ['Wi-Fi', 'Wood stove', 'Kitchen', 'Free parking', 'Fjord view'],
    vibeTags: ['one of a kind', 'waterfront', 'remote'],
  },
];

/* -------------------------------------------------------------------------- */
/* People                                                                      */
/* -------------------------------------------------------------------------- */

export interface UserFixture {
  id: string;
  name: string;
  email: string;
}

/**
 * The demo actor — the person a tester is impersonating the moment they land. Her
 * favourites and bookings are the ones the UI shows, so she is a constant, not a
 * random pick.
 */
export const DEMO_USER: UserFixture = {
  id: 'usr_maya',
  name: 'Maya Santos',
  email: 'maya@calator.demo',
};

export const REVIEW_AUTHORS: readonly [UserFixture, ...UserFixture[]] = [
  { id: 'usr_ana', name: 'Ana Ilie', email: 'ana@calator.demo' },
  { id: 'usr_tom', name: 'Tomás Ferreira', email: 'tomas@calator.demo' },
  { id: 'usr_niamh', name: 'Niamh Byrne', email: 'niamh@calator.demo' },
  { id: 'usr_lars', name: 'Lars Fjeldstad', email: 'lars@calator.demo' },
  { id: 'usr_petra', name: 'Petra Novak', email: 'petra@calator.demo' },
  { id: 'usr_dan', name: 'Dan Mureșan', email: 'dan@calator.demo' },
  { id: 'usr_ines', name: 'Inês Carvalho', email: 'ines@calator.demo' },
  { id: 'usr_ruth', name: 'Ruth Ó Conaill', email: 'ruth@calator.demo' },
  { id: 'usr_marek', name: 'Marek Zupan', email: 'marek@calator.demo' },
  { id: 'usr_sofia', name: 'Sofia Lund', email: 'sofia@calator.demo' },
  { id: 'usr_bogdan', name: 'Bogdan Pop', email: 'bogdan@calator.demo' },
  { id: 'usr_hannah', name: 'Hannah Reid', email: 'hannah@calator.demo' },
];

/* -------------------------------------------------------------------------- */
/* Review prose                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Reviews are composed from an opener, an observation and a closer, drawn from pools
 * banded by rating. Three short pools multiply out to enough variety that no two
 * reviews on a page read the same, without anything reading like filler.
 */
export const REVIEW_OPENERS = {
  high: [
    'One of the better places we have stayed in a long time.',
    'Exactly as described, which is rarer than it should be.',
    'We booked for three nights and immediately wished we had booked five.',
    'Genuinely lovely, and the photos undersell it.',
  ],
  mid: [
    'A good stay overall, with a couple of small caveats.',
    'Comfortable and well located, if not perfect.',
    'Solid value, and we would probably book again.',
  ],
  low: [
    'Fine, but not what we expected from the listing.',
    'It did the job, though there were a few things to sort out.',
  ],
} as const;

export const REVIEW_OBSERVATIONS = [
  'The bed was genuinely comfortable and the blackout curtains actually worked.',
  'Check-in instructions arrived the day before and everything was where it said it would be.',
  'Hot water was instant, which after a long walk counts for a lot.',
  'The kitchen had more than the usual two pans and a bottle opener.',
  'It is quieter than the location suggests once the windows are shut.',
  'Heating took a while to come up in the morning, but got there.',
  'The wifi held up for a full day of video calls.',
  'Stairs are steep — worth knowing if you are carrying a big case.',
  'The host answered a question about the trains within ten minutes.',
  'Everything was spotless, including the places people usually skip.',
  'The neighbourhood has three good places to eat within two minutes.',
  'The shower pressure was the one thing I would improve.',
] as const;

export const REVIEW_CLOSERS = {
  high: [
    'We would come back without hesitating.',
    'Recommended without reservation.',
    'Already looking for an excuse to return.',
  ],
  mid: [
    'Good value for what it is.',
    'Would book again, with realistic expectations.',
    'Worth it for the location alone.',
  ],
  low: ['Not bad, but I would look around first next time.', 'Adequate for a short stay.'],
} as const;

/** A handful of these are seeded so the moderation path has real data behind it. */
export const FLAGGED_REVIEW_BODIES = [
  'TOTAL SCAM DO NOT BOOK THIS PLACE EVER I WANT MY MONEY BACK NOW',
  'Make free money fast, click here https://not-a-real-site.example and https://also-not.example',
  'ABSOLUTELY THE WORST EXPERIENCE OF MY ENTIRE LIFE AND I HAVE TRAVELLED A LOT',
] as const;

/* -------------------------------------------------------------------------- */
/* Guest review prose (host voice about guests)                                */
/* -------------------------------------------------------------------------- */

/**
 * Host-voice reviews about guests. Weighted positive (hosts are polite), enough
 * variety that repeats are not obvious. These are read-only in the UI — seeded to
 * give the "About you" tab substance.
 */
export const GUEST_REVIEW_BODIES = [
  'Left the cabin spotless and followed the checkout instructions to the letter. Would happily host again.',
  'Great communication throughout. Checked in exactly when they said they would.',
  'Respectful guests who treated the space like their own. No issues whatsoever.',
  'Lovely people, and the place was cleaner when they left than when they arrived.',
  'Perfect guests — quiet, considerate, and left everything in excellent condition.',
  'Very easy to work with. Appreciated the heads-up about the late arrival.',
  'Took great care of the apartment. House rules were followed without needing to ask.',
  'Friendly and low-maintenance. Left the keys exactly where we agreed.',
  'Communicated well and respected the quiet hours. Would recommend to other hosts.',
  'Left a small thank-you note and a bottle of wine. Absolutely welcome back anytime.',
  'No complaints at all. The flat was exactly as we left it, maybe tidier.',
  'Very considerate with the bins and recycling. Appreciated the effort.',
  'Checked out on time and left the terrace furniture covered as requested. Thoughtful guests.',
  'Reported a faulty lightbulb on day one. Quick message, easy fix, appreciated the heads-up.',
  'Quiet stay, zero issues. Lockbox code was reset as promised.',
] as const;

/* -------------------------------------------------------------------------- */
/* Summaries                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Sentence frames for the "AI" stay summary. Composed from the stay's own facts so
 * the result is specific rather than generic — which is what makes it read like
 * something distilled from the reviews rather than something bolted on.
 */
export const SUMMARY_FRAMES = [
  'Guests consistently describe {name} as {vibe}. It is the kind of {type} in {city} that people book for the location and remember for the details, and one detail comes up more than any other: {amenity}. The {rating}-star average has held steady across {count} stays.',
  'Across {count} reviews, {name} reads as {vibe}. One thing gets mentioned unprompted almost every time: {amenity}. The guests who mark it down tend to be asking it to be something it never claimed to be. Averaging {rating} stars.',
  'Unmistakably {city}, and {vibe} with it. Reviewers of {name} agree on two things — the {type} is honest about what it is, and there is one obvious reason to book: {amenity}. {count} reviews, {rating} stars on average.',
] as const;

/**
 * Display nouns for `STAY_TYPE`. The enum value `unique` is an adjective and reads as
 * nonsense in a sentence ("the kind of unique in Lisbon"), and every frame below needs
 * the type to sit in a noun slot. Every placeholder is also positioned after a colon or
 * an article so that `{amenity}` values like `Wi-Fi` never need case-mangling to fit.
 */
export const TYPE_NOUN: Record<StayTypeType, string> = {
  hotel: 'hotel',
  apartment: 'apartment',
  cabin: 'cabin',
  unique: 'place',
};

export const HIGHLIGHT_POOL = [
  'Walkable to almost everything worth walking to',
  'Quieter inside than the address suggests',
  'Host replies within the hour',
  'Genuinely comfortable bed',
  'Well-equipped kitchen',
  'The view does the heavy lifting',
  'Spotless on arrival, every time',
  'Good coffee within two minutes',
  'Warm and dry whatever the weather',
  'Better in person than in the photos',
] as const;

/** Deterministic, and seeded per stay so the same stay always gets the same images. */
export function imagesForStay(slug: string, count = 5): string[] {
  return Array.from(
    { length: count },
    (_, index) => `https://picsum.photos/seed/calator-${slug}-${index + 1}/1200/800`,
  );
}

export function avatarForUser(id: string): string {
  return `https://picsum.photos/seed/calator-avatar-${id}/160/160`;
}
