import { Festival, Submission, CommunityUser } from '../types';

export function getFestivalRating(festival: Festival): { stars: number; rating: number } {
  if (festival.stars && festival.rating) {
    return { stars: festival.stars, rating: festival.rating };
  }
  const rating = Number(((festival.aiConfidence || 92) / 10).toFixed(1));
  const stars = rating >= 9.5 ? 5 : rating >= 8.5 ? 4 : 3;
  return { stars, rating };
}

export const mockCommunityUsers: CommunityUser[] = [
  {
    id: 'u1',
    name: 'Ananya Bora',
    role: 'Oral Historian & Bihu Archivist',
    img: '/avatars/ananya-bora.svg',
    location: 'Guwahati, Assam',
    bio: 'Documenting agrarian folk songs, Husori carols, and bamboo instruments across the Brahmaputra valley and Northeast hills.',
    following: 412,
    followers: 2748,
    photos: 94,
    days: 32,
    checkedInAt: 'Kisama Heritage Village, Nagaland',
    trips: ['Bihu', 'Hornbill Festival', 'Wangala Festival', 'Ziro Festival of Music'],
    online: true,
    schedule: [
      {
        day: 'Day 1 • Dawn',
        activity:
          'Arrival at the sacred Namghar courtyard: recorded elder drummers tuning the Dhol and Pepa buffalo-horn pipes before Goru Bihu.'
      },
      {
        day: 'Day 2 • Afternoon',
        activity:
          'Joined local weavers to archive handloom Mekhela Chador motifs and gathered community etiquette notes for visiting travelers.'
      }
    ]
  },
  {
    id: 'u2',
    name: 'Karthik Nair',
    role: 'Sacred Grove Researcher',
    img: '/avatars/karthik-nair.svg',
    location: 'Kannur, Kerala',
    bio: 'Ethnomusicologist mapping pre-Vedic Kavu sacred groves, Theyyam Thottam Pattu invocations, and temple percussion across Malabar.',
    following: 195,
    followers: 1420,
    photos: 68,
    days: 24,
    checkedInAt: 'Parassinikkadavu Kavu, Kannur',
    trips: ['Theyyam', 'Onam', 'Hampi Utsav', 'Pongal'],
    online: true,
    schedule: [
      {
        day: 'Night Vigil • 11 PM',
        activity:
          'Documented the 4-hour Mukhathezhuthu natural pigment face-painting ritual with shrine elders before the Thottam invocation.'
      },
      {
        day: 'Dawn • 5 AM',
        activity:
          'Recorded Chenda percussion rhythms and translated Malayalam oracle blessings for the CultureLens Local Narrator.'
      }
    ]
  },
  {
    id: 'u3',
    name: 'Tsering Dolma',
    role: 'Himalayan Cultural Guardian',
    img: '/avatars/tsering-dolma.svg',
    location: 'Leh, Ladakh',
    bio: 'Preserving monastic Cham masked dance lineages, Bhoti oral legends, and winter Losar hearth traditions across high-altitude Ladakh.',
    following: 310,
    followers: 1890,
    photos: 52,
    days: 19,
    checkedInAt: 'Hemis Monastery Courtyard, Ladakh',
    trips: ['Losar', 'Hemis Festival', 'Hola Mohalla', 'Baisakhi'],
    online: true,
    schedule: [
      {
        day: 'Day 1 • Morning',
        activity:
          'Prepared traditional Skyin barley-dough ibex offerings with village elders and documented clockwise Chorten etiquette.'
      },
      {
        day: 'Day 2 • Dusk',
        activity:
          'Archived the Metho torchlight procession chants and recorded Bhoti pronunciation guides for travelers.'
      }
    ]
  },
  {
    id: 'u4',
    name: 'Devendra Rathore',
    role: 'Desert Folk & Craft Curator',
    img: '/avatars/devendra-rathore.svg',
    location: 'Udaipur, Rajasthan',
    bio: 'Working with pastoral Raika communities, Kalbelia dancers, and Kutch Rogan artisans to keep desert fairs and ballads thriving.',
    following: 530,
    followers: 2150,
    photos: 81,
    days: 28,
    checkedInAt: 'Gangaur Ghat, Lake Pichola',
    trips: ['Rann Utsav', 'Pushkar Camel Fair', 'Mewar Festival', 'Bikaner Camel Festival'],
    online: false,
    schedule: [
      {
        day: 'Kartik Ekadashi',
        activity:
          'Walked the dunes with Raika pastoralists at sunrise and recorded Marwari folk ballads around the evening campfire.'
      },
      {
        day: 'Kartik Purnima',
        activity:
          'Coordinated lakeside Deepdaan etiquette guidelines at the 52 Pushkar Ghats with local community volunteers.'
      }
    ]
  }
];

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export const mockFestivals: Festival[] = [
  {
    id: '1',
    name: 'Bihu',
    region: 'Northeast',
    state: 'Assam',
    description: 'The harvest festival of Assam marking the Assamese New Year, celebrated with traditional dance, music, and feasting across the Brahmaputra valley.',
    dates: 'April 14-15, 2026',
    location: {
      lat: 26.2006,
      lng: 92.9376,
      place: 'Guwahati, Assam'
    },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1590906424086-3dbc808fd54b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    verified: true,
    aiConfidence: 98,
    culturalContext: {
      folkStory: 'According to Assamese folklore, Bohag Bihu celebrates the awakening of nature and the union of earth and sky with the spring rains. It marks the beginning of the agricultural cycle when farmers prepare the fields for cultivation.',
      historicalImportance: 'Bihu has been celebrated for over 1,500 years, evolving from ancient agrarian fertility rites of indigenous Tibeto-Burman and Tai-Ahom communities into the defining cultural emblem of Assam.',
      ritualSignificance: 'On the first day (Goru Bihu), cattle are bathed in rivers with turmeric and black gram. Young men and women wear traditional handwoven Mekhela Chador and Dhoti-Gamosa, dancing to the rhythmic beats of Dhol, Pepa (buffalo horn pipe), and Gogona.',
      etiquette: [
        'Remove shoes before entering traditional homes (Namghar or household courtyards) during feasts',
        'Accept offered Xorai of Tamul-Paan (betel nut and leaf) or Gamosa with both hands as a sign of respect',
        'Seek permission before photographing Husori carol groups in family courtyards',
        'Enjoy traditional Pitha (rice cakes) and Laru offered by hosts'
      ],
      regionalPhrases: [
        { phrase: 'Bohag Bihu-r subhechha', translation: 'Happy Bihu greetings', pronunciation: 'bo-HAG BEE-hoo sub-HAYCH-cha' },
        { phrase: 'Ketiya nuwa boshor ahibo', translation: 'When will the new year arrive', pronunciation: 'keh-tee-ya NOO-wa bo-SHOR a-hee-bo' },
        { phrase: 'Dhonnobad', translation: 'Thank you', pronunciation: 'DHON-no-bad' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-1'
  },
  {
    id: '2',
    name: 'Hornbill Festival',
    region: 'Northeast',
    state: 'Nagaland',
    description: 'A celebration of Nagaland\'s tribal heritage showcasing traditional arts, log drum rhythms, and warrior ceremonies of 17 indigenous Naga tribes.',
    dates: 'December 1-10, 2025',
    location: {
      lat: 25.6747,
      lng: 94.1078,
      place: 'Kisama Heritage Village, Nagaland'
    },
    category: 'Cultural Heritage',
    imageUrl: 'https://images.unsplash.com/photo-1679841665700-2c962e7e652a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    verified: true,
    aiConfidence: 95,
    culturalContext: {
      folkStory: 'Named after the sacred Great Indian Hornbill bird revered across Naga folklore for its grandeur and fidelity, the festival brings together 17 major tribes at the Kisama Morung amphitheater.',
      historicalImportance: 'Established in 2000 to preserve inter-tribal oral histories, it consolidates ancient agricultural and warrior festivals (such as Moatsu, Sekrenyi, and Aoleang) that date back centuries.',
      ritualSignificance: 'Each tribe constructs an authentic Morung (youth dormitory) and performs resonant wooden log drum beatings, folk ballads, and ceremonial warrior dances symbolizing valor and community solidarity.',
      etiquette: [
        'Do not touch ceremonial Dao weapons, hornbill feathers, or Morung totems without permission',
        'Ask tribal elders before entering inner Morung hearths',
        'Purchase woven shawls and beadwork directly from tribal artisans',
        'Avoid wearing sacred warrior insignia reserved for initiated clan members'
      ],
      regionalPhrases: [
        { phrase: 'Khrienuo', translation: 'Welcome (Angami tribe)', pronunciation: 'KHREE-noo-o' },
        { phrase: 'Yimchungrü', translation: 'Good health to you (Ao tribe)', pronunciation: 'yim-CHUNG-roo' },
        { phrase: 'Mhonthonuo', translation: 'Thank you (Sumi tribe)', pronunciation: 'mhon-THO-noo-o' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-2'
  },
  {
    id: '3',
    name: 'Theyyam',
    region: 'South',
    state: 'Kerala',
    description: 'An ancient ritual art form where performers embody deities through elaborate costumes, intricate Mukhathezhuthu face painting, and trance-like dances in sacred groves.',
    dates: 'November 15 - March 30 (Seasonal)',
    location: {
      lat: 11.8745,
      lng: 75.3704,
      place: 'Kannur District, Kerala'
    },
    category: 'Ritual Performance',
    imageUrl: 'https://images.unsplash.com/photo-1756625105713-a23921601ff3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    verified: true,
    aiConfidence: 92,
    culturalContext: {
      folkStory: 'Theyyam (from Daivam, meaning God) is over 1,500 years old, originating from Dravidian ancestor and nature spirit worship across North Malabar (Kolathunadu). Over 400 distinct Theyyam deities exist.',
      historicalImportance: 'Unlike orthodox temple worship, Theyyam reverses social hierarchies: performers from indigenous communities become living gods who bless and counsel all villagers equally inside sacred biodiversity groves (Kavus).',
      ritualSignificance: 'After hours of facial painting and Thottam Pattu (ritual invocation songs), the performer gazes into a mirror (Mukhadarshanam) and enters a divine trance, walking through glowing embers and offering individual blessings (uriyattu).',
      etiquette: [
        'Maintain reverent silence when the Theyyam speaks oracular blessings to devotees',
        'Never cross directly in front of the performer during the trance or fire-leaping rituals',
        'Remove footwear well before stepping onto the Kavu sacred grove grounds',
        'Ask shrine elders before using flash photography during nighttime performances'
      ],
      regionalPhrases: [
        { phrase: 'Theyyam kaanum', translation: 'I wish to witness the Theyyam', pronunciation: 'they-YAM kaa-NUM' },
        { phrase: 'Kavu', translation: 'Sacred forest grove', pronunciation: 'KAA-vu' },
        { phrase: 'Nanni', translation: 'Thank you (Malayalam)', pronunciation: 'NUN-nee' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-3'
  },
  {
    id: '4',
    name: 'Rann Utsav',
    region: 'West',
    state: 'Gujarat',
    description: 'A full moon celebration in the white salt desert of Kutch, featuring Kutchi folk music, Rogan art, Bhunga architecture, and moonlit salt marsh vistas.',
    dates: 'November 20, 2025 - February 28, 2026',
    location: {
      lat: 23.8336,
      lng: 69.6650,
      place: 'Dhordo, Kutch, Gujarat'
    },
    category: 'Desert Festival',
    imageUrl: 'https://images.unsplash.com/photo-1761046937463-d3345e9895b4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    verified: true,
    aiConfidence: 89,
    culturalContext: {
      folkStory: 'The Great Rann of Kutch is a vast seasonal salt marsh shaped by tectonic shifts and ancient seas. Local pastoral communities (Maldharis, Meghwals, and Mutwas) turned the harsh desert into a canvas of vibrant textiles and music.',
      historicalImportance: 'Situated near Dholavira of the Indus Valley Civilization, Kutch has been a maritime and desert crossroads for millennia, preserving rare crafts like Rogan castor-oil painting and Ajrakh block printing.',
      ritualSignificance: 'On Sharad Purnima and winter full moons, the salt crystals reflect silver moonlight while Sufi Fakirani Jats and folk musicians play the Jodia Pawa (double flute) and Morchang.',
      etiquette: [
        'Respect the fragile salt crust ecosystem—never leave plastic or litter on the White Rann',
        'Carry warm layers as desert temperatures drop sharply after sunset',
        'Ask permission before photographing women artisans in surrounding Banni villages',
        'Buy embroidery and leatherwork directly from village cooperatives in Hodka and Nirona'
      ],
      regionalPhrases: [
        { phrase: 'Kutchdo bacho', translation: 'Welcome to Kutch (Kutchi)', pronunciation: 'KUTCH-do BA-cho' },
        { phrase: 'Kem cho', translation: 'How are you? (Gujarati)', pronunciation: 'kem CHO' },
        { phrase: 'Aabhar', translation: 'Thank you', pronunciation: 'aa-BHAAR' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-4'
  },
  {
    id: '5',
    name: 'Losar',
    region: 'North',
    state: 'Ladakh',
    description: 'The Ladakhi & Tibetan New Year celebrated in high-altitude Himalayan monasteries with Cham masked dances, Metho fire processions, and Ibex dough offerings.',
    dates: 'February 10-12, 2026',
    location: {
      lat: 34.1526,
      lng: 77.5771,
      place: 'Leh, Ladakh'
    },
    category: 'New Year Festival',
    imageUrl: 'https://images.unsplash.com/photo-1590906424086-3dbc808fd54b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    verified: true,
    aiConfidence: 94,
    culturalContext: {
      folkStory: 'Ladakhi Losar is celebrated two months ahead of Tibetan Losar, dating back to King Jamyang Namgyal in the 17th century who advanced the New Year celebrations before leading a winter expedition.',
      historicalImportance: 'Blending ancient Bon mountain-spirit reverence with Vajrayana Buddhism, Losar reflects Ladakh\'s heritage as a cultural bridge along the trans-Himalayan Silk Route.',
      ritualSignificance: 'Families fashion Skyin (ibex figures made of barley dough) to honor auspicious mountain spirits, paint sun and moon symbols with flour on kitchen walls, and carry flaming torches (Metho) to banish the old year\'s negativities.',
      etiquette: [
        'Remove shoes and hats before entering monastery prayer halls (Gompas)',
        'Always walk clockwise around Chortens (stupas), Mani walls, and prayer wheels',
        'Accept Gur-Gur Cha (salted butter tea) and Chhang with both hands',
        'Acclimatize at 3,500m+ altitude before attending high monastery ceremonies'
      ],
      regionalPhrases: [
        { phrase: 'Losar Tashi Delek', translation: 'Auspicious New Year greetings', pronunciation: 'LOH-sar TA-shi DEH-lek' },
        { phrase: 'Julley', translation: 'Hello / Thank you / Goodbye', pronunciation: 'JOO-lay' },
        { phrase: 'Khamzang in-le', translation: 'Are you well?', pronunciation: 'kham-ZANG in-lay' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-5'
  },
  {
    id: '6',
    name: 'Wangala Festival',
    region: 'Northeast',
    state: 'Meghalaya',
    description: 'The post-harvest thanksgiving festival of the Garo tribe, featuring the resonant Hundred Drums (Dama) dance and offerings to Saljong, the Sun God of fertility.',
    dates: 'November 8-10, 2025',
    location: {
      lat: 25.5400,
      lng: 90.2200,
      place: 'Asananggre, Tura, Meghalaya'
    },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1679841665700-2c962e7e652a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    verified: true,
    aiConfidence: 91,
    culturalContext: {
      folkStory: 'According to Garo Songsarek mythology, Misi Saljong (the Sun God) taught humanity how to cultivate rice in Jhum fields, asking only that they honor him each autumn when the harvest is gathered.',
      historicalImportance: 'Preserves the indigenous Songsarek agrarian worldview and the matrilineal social heritage of the Achik (Garo) people in the Garo Hills.',
      ritualSignificance: 'Begins with Rugala (pouring of Chu rice beer offering by the Nokma village chief) and Sasat Soa (burning sacred incense indoors to mimic rain clouds), culminating in 100 long oval drums beating in unison while dancers wear Kotip headbands crowned with hornbill feathers.',
      etiquette: [
        'Do not interrupt the Nokma and Kamal (priest) during the sacred Rugala and Sasat Soa rituals',
        'Respect Garo matrilineal customs and household elders',
        'Politely accept or decline traditional Chu (rice beer) with a warm smile',
        'Ask permission before stepping onto raised bamboo Nokpante structures'
      ],
      regionalPhrases: [
        { phrase: 'Rimchakso', translation: 'Welcome (Garo)', pronunciation: 'rim-CHAK-so' },
        { phrase: 'Mitela', translation: 'Thank you', pronunciation: 'mee-TEH-la' },
        { phrase: 'Wangala-ni nama salko on\'china', translation: 'Warm wishes for Wangala', pronunciation: 'wang-GA-la-ni NA-ma SAL-ko' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-6'
  },
  {
    id: '7',
    name: 'Durga Puja',
    region: 'East',
    state: 'West Bengal',
    description: 'UNESCO Intangible Cultural Heritage celebration of Goddess Durga\'s homecoming and triumph over Mahishasura, transforming Kolkata into a living public art gallery.',
    dates: 'October 18-22, 2026',
    location: {
      lat: 22.5726,
      lng: 88.3639,
      place: 'Kolkata, West Bengal'
    },
    category: 'Religious Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/%E0%A6%AC%E0%A6%BE%E0%A6%97%E0%A6%AC%E0%A6%BE%E0%A6%9C%E0%A6%BE%E0%A6%B0_%E0%A6%B8%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%9C%E0%A6%A8%E0%A7%80%E0%A6%A8_%E0%A6%A6%E0%A7%81%E0%A6%B0%E0%A7%8D%E0%A6%97%E0%A7%8B%E0%A7%8E%E0%A6%B8%E0%A6%AC_%E0%A7%A8%E0%A7%A6%E0%A7%A7%E0%A7%AE.jpg/330px-%E0%A6%AC%E0%A6%BE%E0%A6%97%E0%A6%AC%E0%A6%BE%E0%A6%9C%E0%A6%BE%E0%A6%B0_%E0%A6%B8%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%9C%E0%A6%A8%E0%A7%80%E0%A6%A8_%E0%A6%A6%E0%A7%81%E0%A6%B0%E0%A7%8D%E0%A6%97%E0%A7%8B%E0%A7%8E%E0%A6%B8%E0%A6%AC_%E0%A7%A8%E0%A7%A6%E0%A7%A7%E0%A7%AE.jpg',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Celebrates both the warrior Goddess Durga slaying the buffalo-demon Mahishasura and the tender autumn homecoming of daughter Uma (Parvati) with her four children to her maternal home.',
      historicalImportance: 'Inscribed on the UNESCO Representative List of Intangible Cultural Heritage of Humanity in 2021, evolving from 16th-century Bonedi Bari (manor house) pujas to community-led Sarbojanin art installations.',
      ritualSignificance: 'From dawn Chandi Path broadcasts on Mahalaya to Kumartuli clay-sculpting (using sacred river silt), Sandhi Puja with 108 lotus lamps, Dhunuchi incense dancing to Dhak drums, and Sindoor Khela on Dashami.',
      etiquette: [
        'Follow pedestrian queues calmly when visiting themed community Pandals',
        'Remove footwear before entering the inner sanctum during Pushpanjali (floral offerings)',
        'Do not touch fragile clay idols or artisanal bamboo/paper installations',
        'Ask women participants before photographing Sindoor Khela on Bijoya Dashami'
      ],
      regionalPhrases: [
        { phrase: 'Shubho Sharodiya', translation: 'Happy Autumn Festival greetings', pronunciation: 'SHOO-bho sha-ro-DEE-ya' },
        { phrase: 'Asche bochor aabar hobe', translation: 'It will happen again next year!', pronunciation: 'AASH-che BO-chor AA-bar HO-be' },
        { phrase: 'Shubho Bijoya', translation: 'Blessed Victory Day greetings', pronunciation: 'SHOO-bho bee-JOY-a' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-7'
  },
  {
    id: '8',
    name: 'Pushkar Camel Fair',
    region: 'West',
    state: 'Rajasthan',
    description: 'An ancient Kartik Purnima convergence of pastoral nomads, decorated camels, folk musicians, and sacred lake pilgrims on the edge of the Thar Desert.',
    dates: 'November 1-5, 2025',
    location: {
      lat: 26.4886,
      lng: 74.5509,
      place: 'Pushkar, Rajasthan'
    },
    category: 'Cultural Fair',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/%28A%29_Camel_Pushkar_fair.jpg/330px-%28A%29_Camel_Pushkar_fair.jpg',
    verified: true,
    aiConfidence: 93,
    culturalContext: {
      folkStory: 'According to the Padma Purana, Lord Brahma dropped a lotus flower on earth, creating the sacred Pushkar Lake. During the Kartik full moon, all gods are believed to gather at its 52 ghats.',
      historicalImportance: 'For centuries, Raika and Rabari pastoralists have traveled across Rajasthan to trade livestock during the auspicious lunar window while families perform sacred dips.',
      ritualSignificance: 'Combines vibrant desert campfires, Kalbelia dance, and camel adornment contests during the early days with deep spiritual Maha Aarti and floating leaf-lamps (Deepdaan) on Kartik Purnima night.',
      etiquette: [
        'Pushkar is a strictly sacred vegetarian and alcohol-free town—avoid meat, eggs, and alcohol',
        'Remove shoes at the top of the steps before descending onto any of the 52 lake Ghats',
        'Keep a safe, respectful distance from camel herds and ask pastoralists before taking close portraits',
        'Beware of unauthorized lakeside priests demanding large donations for flower offerings'
      ],
      regionalPhrases: [
        { phrase: 'Khamma Ghani', translation: 'Respectful Rajasthani greeting', pronunciation: 'KHAM-ma GHA-ni' },
        { phrase: 'Padharo Mhare Des', translation: 'Welcome to our land', pronunciation: 'pa-DHA-ro MHA-re DES' },
        { phrase: 'Ghano Dhanyavaad', translation: 'Many thanks', pronunciation: 'GHA-no dhan-ya-VAAD' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-8'
  },
  {
    id: '9',
    name: 'Hampi Utsav',
    region: 'South',
    state: 'Karnataka',
    description: 'Vijaya Utsav cultural celebration set amidst the monumental boulder-strewn ruins of the 14th-century Vijayanagara Empire.',
    dates: 'January 9-11, 2026',
    location: {
      lat: 15.3350,
      lng: 76.4600,
      place: 'Hampi, Vijayanagara, Karnataka'
    },
    category: 'Heritage Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Wide_angle_of_Galigopuram_of_Virupaksha_Temple%2C_Hampi_%2804%29_%28cropped%29.jpg/330px-Wide_angle_of_Galigopuram_of_Virupaksha_Temple%2C_Hampi_%2804%29_%28cropped%29.jpg',
    verified: true,
    aiConfidence: 96,
    culturalContext: {
      folkStory: 'Known historically as Vijaya Utsav since the reign of Emperor Krishnadevaraya, the festival revives the royal courtly arts, Dollu Kunitha drum dances, and puppetry along the ancient Virupaksha Bazaar street.',
      historicalImportance: 'Held across the UNESCO World Heritage landscape of Hampi on the banks of the Tungabhadra River, once one of the richest and largest medieval cities in the world.',
      ritualSignificance: 'Features Janapada Kalavahini folk processions, illumination of the Stone Chariot and Vittala Temple musical pillars, and classical Carnatic and Bharatanatyam recitals under the stars.',
      etiquette: [
        'Never climb or sit upon carved temple plinths, mandapas, or monolithic sculptures',
        'Remove footwear when entering the active Virupaksha Temple complex',
        'Carry reusable water containers to protect the heritage zone from single-use plastic',
        'Respect local coracle boatmen along the Tungabhadra river crossings'
      ],
      regionalPhrases: [
        { phrase: 'Namaskara', translation: 'Respectful greeting (Kannada)', pronunciation: 'na-mas-KAA-ra' },
        { phrase: 'Chennagide', translation: 'It is wonderful', pronunciation: 'chen-na-GEE-de' },
        { phrase: 'Dhanyavadagalu', translation: 'Thank you', pronunciation: 'dhan-ya-VAA-da-ga-lu' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-9'
  },
  {
    id: '10',
    name: 'Hemis Festival',
    region: 'North',
    state: 'Ladakh',
    description: 'Sacred monastic celebration honoring Guru Padmasambhava\'s birth anniversary with mystical Cham masked dances and giant thangka unveilings.',
    dates: 'July 5-6, 2026',
    location: {
      lat: 33.9127,
      lng: 77.7076,
      place: 'Hemis Monastery, Ladakh'
    },
    category: 'Buddhist Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Hemis_Monastery_02.jpg/330px-Hemis_Monastery_02.jpg',
    verified: true,
    aiConfidence: 94,
    culturalContext: {
      folkStory: 'Commemorates the 8th-century tantric master Guru Rinpoche (Padmasambhava), who established Vajrayana Buddhism across the Himalayas and subdued local obstructor spirits into Dharma protectors.',
      historicalImportance: 'Hosted in the 17th-century Drukpa Kagyu monastery of Hemis, tucked inside a mountain gorge along the Indus valley.',
      ritualSignificance: 'Monks dressed in brocade robes and hand-painted papier-mâché masks perform the Chhams dance to the deep blast of Dungchen (long horns) and cymbals, culminating in the destruction of the storma effigy of ignorance.',
      etiquette: [
        'Do not step into the central courtyard ring reserved for the masked monk dancers',
        'Keep silence during sacred horn invocations and mantra chants',
        'Never use flash photography inside dark temple shrines containing ancient murals',
        'Dress modestly covering shoulders and knees inside the monastery grounds'
      ],
      regionalPhrases: [
        { phrase: 'Julley', translation: 'Hello / Blessings / Thank you', pronunciation: 'JOO-lay' },
        { phrase: 'Tashi Delek', translation: 'Auspicious blessings', pronunciation: 'TA-shi DEH-lek' },
        { phrase: 'Gompa', translation: 'Monastery', pronunciation: 'GOM-pa' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-10'
  },
  {
    id: '11',
    name: 'Khajuraho Dance Festival',
    region: 'Central',
    state: 'Madhya Pradesh',
    description: 'A week-long celebration of Indian classical dance forms—Kathak, Bharatanatyam, Odissi, Kuchipudi, and Manipuri—staged before illuminated 10th-century Chandela temples.',
    dates: 'February 20-26, 2026',
    location: {
      lat: 24.8318,
      lng: 79.9199,
      place: 'Khajuraho, Madhya Pradesh'
    },
    category: 'Art Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/1_Khajuraho.jpg/330px-1_Khajuraho.jpg',
    verified: true,
    aiConfidence: 97,
    culturalContext: {
      folkStory: 'The Chandela dynasty built the Khajuraho temples between 950 and 1050 CE as stone hymns to cosmic creation, where celestial dancers (Apsaras and Surasundaris) appear frozen in sandstone.',
      historicalImportance: 'Brings the sculpted postures of the UNESCO World Heritage Western Group of Temples (Kandariya Mahadeva and Chitragupta) back to life through living classical mastery.',
      ritualSignificance: 'In Indian aesthetics (Natya Shastra), classical dance is an offering of devotion (Bhakti) and cosmic rhythm (Tandava and Lasya) connecting earthly space with the divine.',
      etiquette: [
        'Take your seat before the invocation item begins and avoid walking in front of the stage during recitals',
        'Silence mobile phones so ankle-bell (Ghungroo) rhythms and live accompaniment remain undisturbed',
        'Explore the Bundeli craft mela (Hunar) to support local stone and metal carvers',
        'Respect Archaeological Survey of India rules inside the monument zone'
      ],
      regionalPhrases: [
        { phrase: 'Ram Ram Sa', translation: 'Warm Bundeli greeting', pronunciation: 'RAM RAM saa' },
        { phrase: 'Swagat hai', translation: 'You are welcome', pronunciation: 'SWAA-gat hai' },
        { phrase: 'Bahut Sundar', translation: 'Very beautiful', pronunciation: 'ba-HUT SUN-dar' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-11'
  },
  {
    id: '12',
    name: 'Ziro Festival of Music',
    region: 'Northeast',
    state: 'Arunachal Pradesh',
    description: 'India\'s pioneering eco-friendly outdoor music and cultural gathering hosted by the indigenous Apatani community amidst terraced pine-ringed paddy fields.',
    dates: 'September 25-28, 2026',
    location: {
      lat: 27.5678,
      lng: 93.8140,
      place: 'Ziro Valley, Arunachal Pradesh'
    },
    category: 'Music Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/A_cross_section_of_luch_green_valley_of_Ziro.jpg/330px-A_cross_section_of_luch_green_valley_of_Ziro.jpg',
    verified: true,
    aiConfidence: 91,
    culturalContext: {
      folkStory: 'Hosted in the high-altitude Ziro plateau where the Apatani tribe practices unique wet-rice cultivation integrated with fish farming without draft animals or machines.',
      historicalImportance: 'Constructed entirely out of locally harvested bamboo by Apatani artisans, blending Northeast folk ensembles with independent artists from across India.',
      ritualSignificance: 'Showcases traditional Apatani Daminda and Pakhu Itu folk dances alongside zero-waste community living in harmony with sacred bamboo and pine groves.',
      etiquette: [
        'Obtain your Inner Line Permit (ILP) or Protected Area Permit (PAP) before entering Arunachal Pradesh',
        'Strictly carry reusable water bottles—single-use plastic is banned on the festival grounds',
        'Never photograph elderly Apatani women wearing traditional Yaping Hullo nose plugs without explicit consent',
        'Do not disturb sacred Babo wooden totems in Hong, Hari, or Bulla villages'
      ],
      regionalPhrases: [
        { phrase: 'Aja Dolyang', translation: 'Warm welcome (Apatani)', pronunciation: 'AA-ja dol-YANG' },
        { phrase: 'Mela Kapa', translation: 'Thank you / Well done', pronunciation: 'MEH-la KAA-pa' },
        { phrase: 'Apong', translation: 'Traditional millet/rice brew', pronunciation: 'aa-PONG' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-12'
  },
  {
    id: '13',
    name: 'Hola Mohalla',
    region: 'North',
    state: 'Punjab',
    description: 'A thunderous three-day Sikh martial and spiritual gathering established by Guru Gobind Singh, featuring Gatka swordsmanship, tent-pegging, and Langar community kitchens.',
    dates: 'March 5-7, 2026',
    location: {
      lat: 31.2350,
      lng: 76.4983,
      place: 'Anandpur Sahib, Punjab'
    },
    category: 'Martial Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Still_From_Hola_Mohalla.jpg/330px-Still_From_Hola_Mohalla.jpg',
    verified: true,
    aiConfidence: 95,
    culturalContext: {
      folkStory: 'Founded in 1701 CE by the tenth Sikh Guru, Guru Gobind Singh Ji, at Takht Sri Kesgarh Sahib to instill courage, chivalry (Miri-Piri), and readiness to defend the oppressed.',
      historicalImportance: 'Held the day after Holi, transforming playful color-throwing into disciplined martial drills, Kirtan poetry recitals, and egalitarian service where hundreds of thousands dine together.',
      ritualSignificance: 'The Nihang Singhs (traditional Khalsa warriors) clad in electric-blue robes and towering Dumala turbans demonstrate bareback horsemanship, archery, and Gatka martial arts.',
      etiquette: [
        'Keep your head covered with a scarf or rumal at all times in Anandpur Sahib and Gurudwaras',
        'Strictly no tobacco, alcohol, or intoxicants anywhere near the town',
        'Stay behind safety barriers during high-speed Nihang horse-riding charges (Nezabazi)',
        'Sit on the floor in equal rows (Pangat) when partaking in Gurudwara Langar'
      ],
      regionalPhrases: [
        { phrase: 'Waheguru Ji Ka Khalsa, Waheguru Ji Ki Fateh', translation: 'The Khalsa belongs to God, Victory belongs to God', pronunciation: 'wa-hey-GU-ru jee ka KHAL-sa' },
        { phrase: 'Sat Sri Akal', translation: 'God is the Ultimate Truth', pronunciation: 'SAT sri a-KAAL' },
        { phrase: 'Chardi Kala', translation: 'Ever-rising optimistic spirit', pronunciation: 'CHAR-dee ka-LAA' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-13'
  },
  {
    id: '14',
    name: 'Onam',
    region: 'South',
    state: 'Kerala',
    description: 'Kerala\'s grand 10-day harvest festival welcoming the mythical golden reign of King Mahabali with intricate Pookalam floral carpets, Vallam Kali snake-boat races, and 26-course Sadya feasts.',
    dates: 'August 26 - September 5, 2026',
    location: {
      lat: 10.5276,
      lng: 76.2144,
      place: 'Thrissur & Alappuzha, Kerala'
    },
    category: 'Harvest Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Onapookkalam.jpg/330px-Onapookkalam.jpg',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Celebrates the annual homecoming of the benevolent Asura King Mahabali (Maveli), whose reign in Kerala was so just and prosperous that he was granted permission by Lord Vamana to visit his beloved people once every year.',
      historicalImportance: 'Documented in Sangam literature and 9th-century temple inscriptions from Thiruvalla, Onam unites all Keralites across faiths in celebrating agrarian abundance.',
      ritualSignificance: 'Ten days from Atham to Thiruvonam feature expanding concentric Pookalam flower mandalas, Pulikali (tiger body-paint dancers in Thrissur), Chundan Vallam (100-oar snake boats), and the banana-leaf Onasadya.',
      etiquette: [
        'Remove footwear before stepping near courtyard Pookalam floral carpets',
        'Eat traditional Onasadya seated cross-legged using your right hand; fold the banana leaf inward toward yourself when finished',
        'Wear traditional cream-and-gold Kasavu Mundu or Saree if invited to a family celebration',
        'Arrive early at backwater banks for Vallam Kali boat races'
      ],
      regionalPhrases: [
        { phrase: 'Onam Ashamsakal', translation: 'Happy Onam greetings', pronunciation: 'OH-nam aa-SHAM-sa-kal' },
        { phrase: 'Maveli Naadu Vaneedum Kaalam', translation: 'When King Mahabali ruled the land (classic folk song)', pronunciation: 'maa-VEH-li NAA-du vaa-NEE-dum KAA-lam' },
        { phrase: 'Adipoli', translation: 'Awesome / Fantastic', pronunciation: 'a-di-PO-li' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-14'
  },
  {
    id: '15',
    name: 'Konark Dance Festival',
    region: 'East',
    state: 'Odisha',
    description: 'Classical Odissi and Indian dance festival held in an open-air auditorium beneath the 13th-century stone chariot wheels of the Konark Sun Temple.',
    dates: 'December 1-5, 2025',
    location: {
      lat: 19.8876,
      lng: 86.0945,
      place: 'Konark Sun Temple, Odisha'
    },
    category: 'Art Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Konarka_Temple.jpg/330px-Konarka_Temple.jpg',
    verified: true,
    aiConfidence: 92,
    culturalContext: {
      folkStory: 'Built by King Narasimhadeva I in 1250 CE as a colossal chariot for Surya (the Sun God) drawn by seven horses on 24 carved stone wheels that function as sundials.',
      historicalImportance: 'Revived in 1986 by Odissi guru Gangadhar Pradhan, paired with the International Sand Art Festival on nearby Chandrabhaga Beach.',
      ritualSignificance: 'Odissi\'s graceful Tribhangi (three-bend posture) and Chauka stances directly mirror the Natamandira stone carvings of the Sun Temple.',
      etiquette: [
        'Maintain quiet during live Pakhawaj drum and flute recitals in the open-air amphitheater',
        'Do not touch or lean on the delicate chlorite stone carvings of the Konark wheels',
        'Visit nearby Raghurajpur heritage crafts village to support Pattachitra scroll painters',
        'Keep Chandrabhaga Beach clean during the simultaneous Sand Art exhibition'
      ],
      regionalPhrases: [
        { phrase: 'Namaskar', translation: 'Respectful greeting (Odia)', pronunciation: 'na-mas-KAAR' },
        { phrase: 'Kemiti achanti', translation: 'How are you?', pronunciation: 'ke-MEE-ti a-CHAN-ti' },
        { phrase: 'Dhanyabad', translation: 'Thank you', pronunciation: 'DHAN-ya-baad' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-15'
  },
  {
    id: '16',
    name: 'Ganesh Chaturthi',
    region: 'West',
    state: 'Maharashtra',
    description: 'A vibrant 10-day community festival honoring Lord Ganesha with eco-clay idols, resonant Dhol-Tasha ensembles, Modak offerings, and Anant Chaturdashi processions.',
    dates: 'September 14-24, 2026',
    location: {
      lat: 19.0760,
      lng: 72.8777,
      place: 'Mumbai & Pune, Maharashtra'
    },
    category: 'Religious Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Ganesh_pundal.jpg/330px-Ganesh_pundal.jpg',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Celebrates the birth of Lord Ganesha, the remover of obstacles (Vighnaharta) and patron of wisdom and arts. In 1893, Lokmanya Bal Gangadhar Tilak transformed household worship into a unifying public Sarvajanik festival.',
      historicalImportance: 'Played a pivotal role in India\'s freedom movement by bringing all castes and communities together through public cultural mandals in Pune and Mumbai.',
      ritualSignificance: 'Begins with Pranapratishtha (invoking life into the clay murti), offerings of 21 Durva grass blades and steamed Ukadiche Modak, and concludes with Visarjan symbolizing the cycle of creation and dissolution.',
      etiquette: [
        'Remove footwear before stepping onto Sarvajanik Mandal stages for Darshan',
        'Support eco-friendly Shadu Mati (natural clay) idols and artificial immersion tanks',
        'Follow volunteer directions during crowded Dhol-Tasha and Visarjan processions',
        'Accept Prasad (Modak or pedha) with your right hand'
      ],
      regionalPhrases: [
        { phrase: 'Ganpati Bappa Morya', translation: 'Hail Lord Ganesha!', pronunciation: 'GAN-pa-ti BAP-pa MOR-ya' },
        { phrase: 'Pudhchya Varshi Lavkar Ya', translation: 'Come back early next year!', pronunciation: 'pudh-CHYA var-SHI lav-KAR yaa' },
        { phrase: 'Abhar', translation: 'Thank you (Marathi)', pronunciation: 'aa-BHAAR' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-16'
  },
  {
    id: '17',
    name: 'Magh & Kumbh Mela',
    region: 'North',
    state: 'Uttar Pradesh',
    description: 'The sacred confluence gathering at Triveni Sangam in Prayagraj, where millions of pilgrims, Kalpvasis, and Akhara ascetics bathe at dawn.',
    dates: 'January 14 - February 26, 2026',
    location: {
      lat: 25.4358,
      lng: 81.8463,
      place: 'Triveni Sangam, Prayagraj, UP'
    },
    category: 'Religious Gathering',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Third_Shahi_Snan_in_Hari_Ki_Pauri.jpg/330px-Third_Shahi_Snan_in_Hari_Ki_Pauri.jpg',
    verified: true,
    aiConfidence: 98,
    culturalContext: {
      folkStory: 'Rooted in the Samudra Manthan (churning of the cosmic ocean), when drops of Amrita (nectar of immortality) fell at four sacred riverbanks: Prayagraj, Haridwar, Ujjain, and Nashik.',
      historicalImportance: 'Chronicled by the 7th-century Chinese traveler Xuanzang during Emperor Harshavardhana\'s reign and recognized by UNESCO as Intangible Cultural Heritage of Humanity.',
      ritualSignificance: 'Pilgrims (Kalpvasis) camp on the river sands for an entire lunar month practicing austerity, charity, and dawn Snan (sacred bath) at the confluence of the Ganga, Yamuna, and mythical Saraswati.',
      etiquette: [
        'Never photograph bathing pilgrims or Naga Sadhus without explicit consent',
        'Do not use soap, detergent, or plastic near the sacred Triveni Sangam waters',
        'Follow pontoon bridge one-way traffic rules strictly on major Snan days',
        'Remove footwear before entering Akhara discourse tents'
      ],
      regionalPhrases: [
        { phrase: 'Har Har Gange', translation: 'Hail Mother Ganga', pronunciation: 'HAR HAR GAN-ge' },
        { phrase: 'Sangam Snan', translation: 'Sacred bath at the confluence', pronunciation: 'SAN-gam SNAAN' },
        { phrase: 'Sitaram', translation: 'Traditional Awadhi greeting', pronunciation: 'see-taa-RAAM' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-17'
  },
  {
    id: '18',
    name: 'Goa Carnival (Intruz)',
    region: 'West',
    state: 'Goa',
    description: 'A vibrant four-day pre-Lenten celebration of Goan Indo-Portuguese heritage led by King Momo, featuring brass bands, Khell Tiatr street plays, and colorful parades.',
    dates: 'February 14-17, 2026',
    location: {
      lat: 15.4909,
      lng: 73.8278,
      place: 'Panaji & Margao, Goa'
    },
    category: 'Cultural Carnival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/en/thumb/1/1f/Goa_Carnaval.jpg/330px-Goa_Carnaval.jpg',
    verified: true,
    aiConfidence: 90,
    culturalContext: {
      folkStory: 'Known locally in Konkani as Intruz (from Entrudo), the carnival is presided over by the mythical King Momo who decrees four days of music, feasting, and joy ("Kha, Piye aani Majja Kar") before the solemnity of Lent.',
      historicalImportance: 'Introduced in the 18th century and uniquely indigenized with Konkani folk theater (Khell Tiatr), Mandó songs, and village satirical performances in Salcete.',
      ritualSignificance: 'Ends on Shrove Tuesday evening with the historic Red-and-Black Dance at Clube Nacional in Panaji before Ash Wednesday begins.',
      etiquette: [
        'Join street celebrations respectfully and follow local parade marshals',
        'Experience authentic village Khell Tiatr folk plays in South Goa alongside the main float parade',
        'Keep heritage Latin Quarter streets (Fontainhas) clean and quiet after hours',
        'Support local Goan bakeries and traditional brass musicians'
      ],
      regionalPhrases: [
        { phrase: 'Viva Carnaval!', translation: 'Long live the Carnival!', pronunciation: 'VEE-va car-na-VAL' },
        { phrase: 'Dev Borem Korun', translation: 'May God bless you / Thank you (Konkani)', pronunciation: 'DEV bo-REM ko-RUN' },
        { phrase: 'Maka Goem Zai', translation: 'I love Goa', pronunciation: 'MA-ka GO-em ZAI' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-18'
  },
  {
    id: '19',
    name: 'Baisakhi',
    region: 'North',
    state: 'Punjab',
    description: 'The golden rabi harvest celebration and commemoration of the birth of the Khalsa Panth in 1699, marked by Kirtan processions, Bhangra, and Giddha.',
    dates: 'April 13-14, 2026',
    location: {
      lat: 31.6200,
      lng: 74.8765,
      place: 'Amritsar, Punjab'
    },
    category: 'Harvest Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/The_Golden_Temple_of_Amrithsar_7.jpg/330px-The_Golden_Temple_of_Amrithsar_7.jpg',
    verified: true,
    aiConfidence: 96,
    culturalContext: {
      folkStory: 'On Vaisakhi in 1699, Guru Gobind Singh Ji called upon the congregation at Anandpur Sahib and initiated the Panj Pyare (Five Beloved Ones), establishing the egalitarian Khalsa brotherhood.',
      historicalImportance: 'Simultaneously celebrates the ripening of winter wheat crops across Punjab and commemorates the martyrs of nearby Jallianwala Bagh (April 13, 1919).',
      ritualSignificance: 'Devotees take early morning dips in the Amrit Sarovar around Harmandir Sahib (Golden Temple), join Nagar Kirtan processions led by the Guru Granth Sahib, and celebrate the harvest with Dhol beats.',
      etiquette: [
        'Cover your head, remove shoes, and wash your feet before entering the Golden Temple complex',
        'Participate in Seva (voluntary service) at the Langar hall or shoe-keeping counters',
        'Never sit with your back or feet pointing toward the Guru Granth Sahib',
        'Dress modestly and refrain from carrying any tobacco products'
      ],
      regionalPhrases: [
        { phrase: 'Vaisakhi diyan lakh lakh vadhaiyan', translation: 'Millions of congratulations on Baisakhi', pronunciation: 'vai-SAA-khi dee-yan LAKH LAKH va-DHAI-yan' },
        { phrase: 'Jee Aayan Nu', translation: 'Warm welcome (Punjabi)', pronunciation: 'JEE aa-YAAN noo' },
        { phrase: 'Shukriya / Dhanvaad', translation: 'Thank you', pronunciation: 'dhan-VAAD' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-19'
  },
  {
    id: '20',
    name: 'Chhath Puja',
    region: 'East',
    state: 'Bihar',
    description: 'An ancient four-day Vedic eco-spiritual festival dedicated to Surya (the Sun God) and Chhathi Maiya, offering Arghya to both the setting and rising sun.',
    dates: 'October 27-30, 2025',
    location: {
      lat: 25.5941,
      lng: 85.1376,
      place: 'Patna Ghats, Bihar'
    },
    category: 'Religious Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/JanakpurChhathParvaFestival.jpg/330px-JanakpurChhathParvaFestival.jpg',
    verified: true,
    aiConfidence: 97,
    culturalContext: {
      folkStory: 'Traced to the Rigveda and the Mahabharata (where Draupadi and Karna worshiped the Sun), Chhath is the only major festival that worships both the setting sun (Sandhya Arghya) and the rising sun (Usha Arghya).',
      historicalImportance: 'Practiced without any idol or priestly intermediary—devotees (Parvaitins) commune directly with nature, water, and solar energy along cleaned riverbanks.',
      ritualSignificance: 'Involves a rigorous 36-hour waterless fast (Nirjala Vrat) and offerings of seasonal fruits, sugarcane, and handmade Thekua in woven bamboo winnowing baskets (Soop and Daura) crafted by local communities.',
      etiquette: [
        'Maintain utmost cleanliness on river ghats and streets leading to the water—communities scrub roads barehanded for devotees',
        'Never step over bamboo Daura baskets or offerings laid out along the ghats',
        'Accept Thekua prasad with both hands after the morning Usha Arghya concludes',
        'Give right of way to fasting devotees performing Dandavat (prostration) toward the river'
      ],
      regionalPhrases: [
        { phrase: 'Jai Chhathi Maiya', translation: 'Hail Mother Chhathi!', pronunciation: 'JAI chha-THI mai-YA' },
        { phrase: 'Kosi bharai', translation: 'Ceremonial sugarcane canopy lamp ritual', pronunciation: 'KO-see bha-RAI' },
        { phrase: 'Rauwa sab ke Pranam', translation: 'Respectful greetings to all (Bhojpuri)', pronunciation: 'RAU-wa sab ke pra-NAAM' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-20'
  },
  {
    id: '21',
    name: 'Pongal',
    region: 'South',
    state: 'Tamil Nadu',
    description: 'Tamil Nadu\'s four-day harvest thanksgiving honoring the Sun, Mother Earth, and farm cattle with overflowing clay pots of sweet rice and intricate Kolam rice-flour art.',
    dates: 'January 14-17, 2026',
    location: {
      lat: 9.9252,
      lng: 78.1198,
      place: 'Madurai & Thanjavur, Tamil Nadu'
    },
    category: 'Harvest Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Pongal_fest.jpg/330px-Pongal_fest.jpg',
    verified: true,
    aiConfidence: 98,
    culturalContext: {
      folkStory: 'Marks the auspicious Uttarayana (northward journey of the sun) at the start of the Tamil month of Thai ("Thai Pirandhal Vazhi Pirakkum"—the birth of Thai paves the way for new opportunities).',
      historicalImportance: 'Celebrated for over 2,000 years since the Sangam era across Tamil agrarian heartlands.',
      ritualSignificance: 'Freshly harvested rice, milk, and jaggery are boiled outdoors in a turmeric-tied clay pot until it foams over while families cheer "Pongalo Pongal!". Day 3 (Mattu Pongal) honors indigenous cattle breeds.',
      etiquette: [
        'Be careful not to step on freshly drawn Pulli Kolam rice-flour patterns at household thresholds',
        'Stand only in designated spectator galleries if attending traditional Jallikattu events near Madurai',
        'Accept Sakkarai Pongal (sweet jaggery rice) and sugarcane with your right hand',
        'Remove footwear when visiting courtyard cooking ceremonies'
      ],
      regionalPhrases: [
        { phrase: 'Pongalo Pongal!', translation: 'May abundance overflow!', pronunciation: 'PON-ga-lo PON-gal' },
        { phrase: 'Iniya Pongal Nalvazhthukkal', translation: 'Happy Pongal wishes', pronunciation: 'i-NEE-ya PON-gal naal-VAAZH-thuk-kal' },
        { phrase: 'Thai Pirandhal Vazhi Pirakkum', translation: 'The dawn of Thai opens new paths', pronunciation: 'THAI pi-ran-DHAAL va-ZHI pi-rak-KUM' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-21'
  },
  {
    id: '22',
    name: 'Rath Yatra',
    region: 'East',
    state: 'Odisha',
    description: 'The monumental Chariot Festival of Lord Jagannath, Balabhadra, and Subhadra in Puri, where three towering wooden chariots are pulled along the Bada Danda avenue.',
    dates: 'July 16, 2026',
    location: {
      lat: 19.8134,
      lng: 85.8312,
      place: 'Puri, Odisha'
    },
    category: 'Religious Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Shri_Jagannath_temple.jpg/330px-Shri_Jagannath_temple.jpg',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Once a year in the month of Ashadha, Lord Jagannath steps out of the 12th-century sanctum with his brother Balabhadra and sister Subhadra so every person—regardless of caste, creed, or origin—can behold the deities on the grand street.',
      historicalImportance: 'The sheer scale of Puri\'s 45-foot Nandighosha chariot inspired the English word "juggernaut". Each year, new chariots are constructed from scratch using specific forest timber without a single metal nail.',
      ritualSignificance: 'The Gajapati King of Puri performs Chhera Pahanra—sweeping the chariot floors with a golden-handled broom—signifying that even the monarch is a humble servant before the divine.',
      etiquette: [
        'Follow crowd safety advisories along the Bada Danda (Grand Avenue) and stay hydrated',
        'Note that only Hindus are permitted inside the inner Jagannath Temple, making Rath Yatra the special occasion where all visitors can witness the deities outdoors',
        'Do not attempt to climb onto the chariots; pulling the sacred ropes (Badadanda) is guided by temple Sevayats',
        'Taste traditional Mahaprasad from Ananda Bazaar respectfully seated'
      ],
      regionalPhrases: [
        { phrase: 'Jai Jagannath!', translation: 'Hail the Lord of the Universe!', pronunciation: 'JAI ja-gan-NAATH' },
        { phrase: 'Bada Danda', translation: 'The Grand Processional Avenue', pronunciation: 'BA-da DAN-da' },
        { phrase: 'Mahaprasad', translation: 'Sacred consecrated temple feast', pronunciation: 'ma-HAA-pra-saad' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-22'
  },
  {
    id: '23',
    name: 'Mewar Festival',
    region: 'West',
    state: 'Rajasthan',
    description: 'Udaipur\'s joyful spring festival coinciding with Gangaur, featuring royal boat processions on Lake Pichola, Ghoomar dances, and painted Isar-Gangaur effigies.',
    dates: 'March 21-23, 2026',
    location: {
      lat: 24.5854,
      lng: 73.7125,
      place: 'Gangaur Ghat, Udaipur, Rajasthan'
    },
    category: 'Cultural Festival',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Gangore_Nritya_Malwa_India.jpg/330px-Gangore_Nritya_Malwa_India.jpg',
    verified: true,
    aiConfidence: 93,
    culturalContext: {
      folkStory: 'Celebrates the marital devotion of Goddess Gauri (Parvati) and Lord Isar (Shiva) as well as the arrival of spring across the historic kingdom of Mewar.',
      historicalImportance: 'One of India\'s oldest living royal and community traditions, centered at the 18th-century Gangaur Ghat on the shores of Lake Pichola.',
      ritualSignificance: 'Women dressed in crimson and saffron Bandhani sarees carry hand-carved wooden images of Isar and Gangaur on their heads in musical processions to Lake Pichola for ceremonial boat processions.',
      etiquette: [
        'Keep the stone steps of Gangaur Ghat clear for women carrying sacred Gangaur idols',
        'Ask permission before photographing close-up portraits of women in traditional Mewari attire',
        'Respect heritage havelis and lakeside temples around Jagdish Chowk',
        'Support local miniature painters and wooden toy makers (Kavad artisans)'
      ],
      regionalPhrases: [
        { phrase: 'Khamma Ghani Hukum', translation: 'Respectful Mewari greeting', pronunciation: 'KHAM-ma GHA-ni hu-KUM' },
        { phrase: 'Gangaur Mata ki Jai', translation: 'Hail Goddess Gangaur', pronunciation: 'gan-GAUR MAA-ta ki JAI' },
        { phrase: 'Padharo Sa', translation: 'Please come / Welcome', pronunciation: 'pa-DHAA-ro saa' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-23'
  },
  {
    id: '24',
    name: 'Bikaner Camel Festival',
    region: 'West',
    state: 'Rajasthan',
    description: 'A winter desert spectacle against the red sandstone walls of Junagarh Fort, celebrating the Ship of the Desert with camel fur-cutting art, fire dances, and folk ballads.',
    dates: 'January 11-12, 2026',
    location: {
      lat: 28.0229,
      lng: 73.3119,
      place: 'Bikaner, Rajasthan'
    },
    category: 'Cultural Fair',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/India_Bikaner_Junagarh_Fort.jpg/330px-India_Bikaner_Junagarh_Fort.jpg',
    verified: true,
    aiConfidence: 91,
    culturalContext: {
      folkStory: 'Bikaner is home to the only camel breeding region of its kind in India, where Rao Bika founded the desert kingdom in 1488 CE relying on the hardy Bikaneri camel.',
      historicalImportance: 'Highlights the centuries-old symbiotic bond between Thar desert communities and their camels, including intricate fur-clipping geometric patterns (Jatt Katrai) practiced by pastoralists.',
      ritualSignificance: 'Includes camel dances to dhol beats, and the awe-inspiring Jasnathji Agni Nritya—where Siddha devotees dance barefoot on glowing charcoal embers to devotional drum rhythms.',
      etiquette: [
        'Never startle or touch decorated camels without the handler\'s guidance',
        'Maintain a respectful distance from the sacred fire pit during Jasnathji Agni Nritya',
        'Try local camel-milk sweets (pedha and kulfi) from pastoral cooperatives',
        'Carry sun protection for daytime desert events and warm shawls for evening concerts'
      ],
      regionalPhrases: [
        { phrase: 'Ram Ram Sa', translation: 'Traditional Marwari greeting', pronunciation: 'RAM RAM saa' },
        { phrase: 'Chokho Lage', translation: 'It feels wonderful', pronunciation: 'CHO-kho LAA-ge' },
        { phrase: 'Ghano Aabhar', translation: 'Heartfelt thanks', pronunciation: 'GHA-no aa-BHAAR' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-24'
  },
  {
    id: '25',
    name: 'Sonepur Mela',
    region: 'East',
    state: 'Bihar',
    description: 'Harihar Kshetra Mela—Asia\'s historic riverside fair held on Kartik Purnima at the sacred confluence of the Ganga and Gandak rivers.',
    dates: 'November 5-25, 2025',
    location: {
      lat: 25.6937,
      lng: 85.1605,
      place: 'Sonepur, Saran, Bihar'
    },
    category: 'Cattle Fair',
    imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Sonepur_Famous_Fair.jpeg/330px-Sonepur_Famous_Fair.jpeg',
    verified: true,
    aiConfidence: 88,
    culturalContext: {
      folkStory: 'According to puranic legend, this is the exact site of Gajendra Moksha—where Lord Vishnu (Hari) rescued the elephant king Gajendra from the jaws of the crocodile Makara in the Gandak River.',
      historicalImportance: 'Dating back over 2,300 years to Emperor Chandragupta Maurya, who procured war elephants and horses along these riverbanks.',
      ritualSignificance: 'Begins at dawn on Kartik Purnima with millions taking a holy dip at Konhara Ghat and offering prayers at the Hariharnath Temple (dedicated jointly to Vishnu and Shiva).',
      etiquette: [
        'Exercise caution around Konhara Ghat during early morning Kartik Purnima bathing crowds',
        'Respect wildlife protection laws—modern Sonepur focuses on agricultural heritage, folk theater (Nautanki), and handicrafts',
        'Remove shoes before entering the ancient Hariharnath Temple',
        'Support local Madhubani and Sikki grass craft stalls at the fairgrounds'
      ],
      regionalPhrases: [
        { phrase: 'Pranam', translation: 'Respectful greeting', pronunciation: 'pra-NAAM' },
        { phrase: 'Harihar Nath ki Jai', translation: 'Hail Lord Hariharnath', pronunciation: 'ha-ri-HAR naath ki JAI' },
        { phrase: 'Badhiya ba', translation: 'It is very good (Bhojpuri)', pronunciation: 'ba-DHI-ya baa' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-25'
  }
];

export const mockSubmissions: Submission[] = [
  {
    id: 's1',
    contributorName: 'Ramesh Kumar Mahato',
    festivalName: 'Purulia Chhau Utsav',
    region: 'East',
    submissionType: 'audio',
    language: 'Bengali',
    submittedAt: '2025-11-15T10:30:00Z',
    aiConfidence: 91,
    status: 'pending',
    extractedData: {
      name: 'Purulia Chhau Dance Festival',
      date: 'April 13-15, 2026',
      location: 'Charida, Purulia, West Bengal',
      description: 'Acrobatic martial masked dance depicting episodes from the Ramayana and Mahabharata, accompanied by Dhamsa drums and Shehnai.'
    }
  },
  {
    id: 's2',
    contributorName: 'Lakshmi Devi Rao',
    festivalName: 'Bathukamma',
    region: 'South',
    submissionType: 'image',
    language: 'Telugu',
    submittedAt: '2025-11-14T15:45:00Z',
    aiConfidence: 95,
    status: 'verified',
    extractedData: {
      name: 'Bathukamma Floral Festival',
      date: 'October 9-17, 2026',
      location: 'Warangal & Hyderabad, Telangana',
      description: 'Nine-day floral stack festival celebrating Goddess Maha Gauri and the ecological bond between medicinal seasonal flowers, women, and water tanks.'
    }
  },
  {
    id: 's3',
    contributorName: 'Thounaojam Arjun Meitei',
    festivalName: 'Lai Haraoba',
    region: 'Northeast',
    submissionType: 'audio',
    language: 'Manipuri',
    submittedAt: '2025-11-16T08:20:00Z',
    aiConfidence: 88,
    status: 'pending',
    extractedData: {
      name: 'Lai Haraoba (Merrymaking of the Gods)',
      date: 'May 10-20, 2026',
      location: 'Imphal & Moirang, Manipur',
      description: 'Ancient Meitei ritual re-enactment of the creation of the universe led by Maibis (priestesses) and Pena bowed lute musicians honoring Umang Lai forest deities.'
    }
  },
  {
    id: 's4',
    contributorName: 'Priya Nair',
    festivalName: 'Thrissur Pooram',
    region: 'South',
    submissionType: 'text',
    language: 'Malayalam',
    submittedAt: '2025-11-13T12:10:00Z',
    aiConfidence: 96,
    status: 'verified',
    extractedData: {
      name: 'Thrissur Pooram',
      date: 'April 26, 2026',
      location: 'Vadakkunnathan Temple, Thrissur, Kerala',
      description: 'Spectacular temple gathering featuring Ilanjithara Melam percussion symphony of 250 artists and Kudamattam ceremonial parasol exchanges.'
    }
  },
  {
    id: 's5',
    contributorName: 'Dawa Norbu Sherpa',
    festivalName: 'Pang Lhabsol',
    region: 'Northeast',
    submissionType: 'audio',
    language: 'Sikkimese (Bhutia)',
    submittedAt: '2025-11-18T09:15:00Z',
    aiConfidence: 90,
    status: 'pending',
    extractedData: {
      name: 'Pang Lhabsol',
      date: 'August 28, 2026',
      location: 'Tsuklakhang Palace & Rabdentse, Sikkim',
      description: 'Unique Sikkimese festival honoring Mount Khangchendzonga as the guardian deity of the land and commemorating the historic blood-brotherhood treaty between Lepchas and Bhutias.'
    }
  }
];
