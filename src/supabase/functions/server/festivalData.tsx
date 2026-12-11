// Complete festival dataset with 25 festivals across India

export const allFestivals = [
  {
    id: '1',
    name: 'Bihu',
    region: 'Northeast',
    state: 'Assam',
    description: 'The harvest festival of Assam marking the Assamese New Year, celebrated with traditional dance, music, and feasting.',
    dates: 'April 14-15, 2025',
    location: { lat: 26.2006, lng: 92.9376, place: 'Guwahati, Assam' },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1590906424086-3dbc808fd54b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBmZXN0aXZhbCUyMGNlbGVicmF0aW9ufGVufDF8fHx8MTc2MzQ0OTYxNHww&ixlib=rb-4.1.0&q=80&w=1080',
    verified: true,
    aiConfidence: 98,
    culturalContext: {
      folkStory: 'According to Assamese folklore, Bihu celebrates the union of Lord Shiva and Goddess Parvati.',
      historicalImportance: 'Bihu has been celebrated for over 1,500 years.',
      ritualSignificance: 'The Bihu dance performed during the festival symbolizes fertility and prosperity.',
      etiquette: ['Remove shoes before entering traditional homes', 'Accept offered paan with right hand'],
      regionalPhrases: [
        { phrase: 'Bohag Bihu-r subhechha', translation: 'Happy Bihu greetings', pronunciation: 'bo-HAG BEE-hoo' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-1'
  },
  {
    id: '2',
    name: 'Hornbill Festival',
    region: 'Northeast',
    state: 'Nagaland',
    description: 'A celebration of Nagaland\'s tribal heritage showcasing traditional arts, dances, and warrior ceremonies of 17 indigenous tribes.',
    dates: 'December 1-10, 2025',
    location: { lat: 25.6747, lng: 94.1078, place: 'Kisama Heritage Village, Nagaland' },
    category: 'Cultural Heritage',
    imageUrl: 'https://images.unsplash.com/photo-1679841665700-2c962e7e652a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYSUyMHRlbXBsZSUyMHRyYWRpdGlvbmFsfGVufDF8fHx8MTc2MzQ3NzczMXww&ixlib=rb-4.1.0&q=80&w=1080',
    verified: true,
    aiConfidence: 95,
    culturalContext: {
      folkStory: 'Named after the sacred Hornbill bird revered in Naga folklore.',
      historicalImportance: 'Consolidates ancient tribal harvest celebrations.',
      ritualSignificance: 'Traditional war cries and ceremonial warrior regalia.',
      etiquette: ['Do not touch ceremonial weapons', 'Respect photography restrictions'],
      regionalPhrases: [
        { phrase: 'Khrienuo', translation: 'Welcome (Angami tribe)', pronunciation: 'KHREE-noo-o' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-2'
  },
  {
    id: '3',
    name: 'Theyyam',
    region: 'South',
    state: 'Kerala',
    description: 'An ancient ritual art form where performers embody deities through elaborate costumes, face painting, and trance-like dances in sacred groves.',
    dates: 'November - March (Seasonal)',
    location: { lat: 11.8745, lng: 75.3704, place: 'Kannur District, Kerala' },
    category: 'Ritual Performance',
    imageUrl: 'https://images.unsplash.com/photo-1756625105713-a23921601ff3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBmb2xrJTIwYXJ0JTIwY3VsdHVyZXxlbnwxfHx8fDE3NjM0Nzc3MzF8MA&ixlib=rb-4.1.0&q=80&w=1080',
    verified: true,
    aiConfidence: 92,
    culturalContext: {
      folkStory: 'Theyyam is believed to be over 1,500 years old.',
      historicalImportance: 'One of the oldest surviving ritual theater traditions in India.',
      ritualSignificance: 'The performer undergoes a sacred transformation.',
      etiquette: ['Maintain silence during pronouncements', 'Do not cross in front of performer'],
      regionalPhrases: [
        { phrase: 'Theyyam kaanum', translation: 'I want to see the Theyyam', pronunciation: 'they-YAM kaa-NUM' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-3'
  },
  {
    id: '4',
    name: 'Rann Utsav',
    region: 'West',
    state: 'Gujarat',
    description: 'A full moon celebration in the white desert of Kutch, featuring folk dances, traditional crafts, and the spectacular landscape of the salt marsh.',
    dates: 'November 20 - February 28, 2026',
    location: { lat: 23.8336, lng: 69.6650, place: 'Dhordo, Kutch, Gujarat' },
    category: 'Desert Festival',
    imageUrl: 'https://images.unsplash.com/photo-1761046937463-d3345e9895b4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBoZXJpdGFnZSUyMHJpdHVhbHxlbnwxfHx8fDE3NjM0Nzc3MzF8MA&ixlib=rb-4.1.0&q=80&w=1080',
    verified: true,
    aiConfidence: 89,
    culturalContext: {
      folkStory: 'The Rann of Kutch is said to have been formed by an earthquake.',
      historicalImportance: 'Showcases centuries-old crafts like Kutchi embroidery.',
      ritualSignificance: 'Festival coincides with the full moon.',
      etiquette: ['Respect the fragile desert ecosystem', 'Dress warmly for cold nights'],
      regionalPhrases: [
        { phrase: 'Kem cho', translation: 'How are you?', pronunciation: 'kem CHO' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-4'
  },
  {
    id: '5',
    name: 'Losar',
    region: 'North',
    state: 'Ladakh',
    description: 'The Tibetan New Year celebrated in the high-altitude monasteries with masked dances, prayer ceremonies, and traditional archery competitions.',
    dates: 'February 10-12, 2026',
    location: { lat: 34.1526, lng: 77.5771, place: 'Leh, Ladakh' },
    category: 'New Year Festival',
    imageUrl: 'https://images.unsplash.com/photo-1590906424086-3dbc808fd54b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBmZXN0aXZhbCUyMGNlbGVicmF0aW9ufGVufDF8fHx8MTc2MzQ0OTYxNHww&ixlib=rb-4.1.0&q=80&w=1080',
    verified: true,
    aiConfidence: 94,
    culturalContext: {
      folkStory: 'Losar marks the victory of good over evil.',
      historicalImportance: 'Celebrated for over 1,000 years in Ladakh.',
      ritualSignificance: 'Monasteries perform Cham dances.',
      etiquette: ['Remove shoes before entering monasteries', 'Walk clockwise around stupas'],
      regionalPhrases: [
        { phrase: 'Losar tashi delek', translation: 'Happy New Year', pronunciation: 'LOH-sar TA-shi DEH-lek' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-5'
  },
  {
    id: '6',
    name: 'Wangala Festival',
    region: 'Northeast',
    state: 'Meghalaya',
    description: 'The harvest festival of the Garo tribe, featuring the hundred drums dance and offerings to the deity Saljong.',
    dates: 'November 8-10, 2025',
    location: { lat: 25.5400, lng: 90.2200, place: 'Asananggre, Meghalaya' },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1679841665700-2c962e7e652a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYSUyMHRlbXBsZSUyMHRyYWRpdGlvbmFsfGVufDF8fHx8MTc2MzQ3NzczMXww&ixlib=rb-4.1.0&q=80&w=1080',
    verified: true,
    aiConfidence: 91,
    culturalContext: {
      folkStory: 'Wangala honors Saljong, the sun god.',
      historicalImportance: 'Ancient agrarian festival of the Garo people.',
      ritualSignificance: 'The synchronized hundred drums dance.',
      etiquette: ['Participate in communal beer drinking only if comfortable', 'Respect matrilineal customs'],
      regionalPhrases: [
        { phrase: 'Kurim kukure', translation: 'Welcome', pronunciation: 'KOO-rim koo-KOO-ray' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-6'
  },
  {
    id: '7',
    name: 'Durga Puja',
    region: 'East',
    state: 'West Bengal',
    description: 'A grand celebration of the goddess Durga\'s victory over the demon Mahishasura, featuring artistic pandals and dhunuchi dance.',
    dates: '2025-09-28',
    location: { lat: 22.5726, lng: 88.3639, place: 'Kolkata, West Bengal' },
    category: 'Religious Festival',
    imageUrl: 'https://images.unsplash.com/photo-1569243530596-55f3c5462805',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Celebrates Durga\'s victory over evil.',
      historicalImportance: 'One of the most important festivals in Bengal.',
      ritualSignificance: 'Symbolizes the victory of good over evil.',
      etiquette: ['Dress in new clothes', 'Do not touch the idols'],
      regionalPhrases: [
        { phrase: 'Shubho Mahalaya', translation: 'Auspicious Mahalaya', pronunciation: 'SHOO-bho ma-ha-LAY-a' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-7'
  },
  {
    id: '8',
    name: 'Pushkar Camel Fair',
    region: 'West',
    state: 'Rajasthan',
    description: 'One of the world\'s largest cattle fairs held around the holy Pushkar lake, featuring cultural events and camel trading.',
    dates: '2025-11-01',
    location: { lat: 26.4886, lng: 74.5509, place: 'Pushkar, Rajasthan' },
    category: 'Cultural Fair',
    imageUrl: 'https://images.unsplash.com/photo-1572438372893-8e0c0e33039d',
    verified: true,
    aiConfidence: 93,
    culturalContext: {
      folkStory: 'Ancient trading fair at the holy lake.',
      historicalImportance: 'One of the world\'s largest cattle fairs.',
      ritualSignificance: 'Pilgrims take a holy dip in the Pushkar Lake.',
      etiquette: ['Respect the trading animals', 'No alcohol or meat'],
      regionalPhrases: [
        { phrase: 'Khamma Ghani', translation: 'Greetings', pronunciation: 'KHAM-ma GHA-ni' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-8'
  },
  {
    id: '9',
    name: 'Hampi Utsav',
    region: 'South',
    state: 'Karnataka',
    description: 'A cultural extravaganza set against the backdrop of the Vijayanagara ruins, reviving the glory of the empire.',
    dates: '2026-01-09',
    location: { lat: 15.3350, lng: 76.4600, place: 'Hampi, Karnataka' },
    category: 'Heritage Festival',
    imageUrl: 'https://images.unsplash.com/photo-1600666615762-98b59f1e44b9',
    verified: true,
    aiConfidence: 96,
    culturalContext: {
      folkStory: 'Reviving the glory of Vijayanagara Empire.',
      historicalImportance: 'Celebrates the UNESCO World Heritage Site.',
      ritualSignificance: 'Celebrates the bygone era of the Vijayanagara Empire.',
      etiquette: ['Do not climb on ruins', 'Respect the performers'],
      regionalPhrases: [
        { phrase: 'Namaskara', translation: 'Hello', pronunciation: 'na-mas-KA-ra' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-9'
  },
  {
    id: '10',
    name: 'Hemis Festival',
    region: 'North',
    state: 'Ladakh',
    description: 'Dedicated to Guru Padmasambhava, featuring the famous Cham masked dances by monks.',
    dates: '2025-07-05',
    location: { lat: 33.9127, lng: 77.7076, place: 'Hemis Monastery, Ladakh' },
    category: 'Buddhist Festival',
    imageUrl: 'https://images.unsplash.com/photo-1566804970238-5e5c31d6b87f',
    verified: true,
    aiConfidence: 94,
    culturalContext: {
      folkStory: 'Dedicated to Guru Padmasambhava.',
      historicalImportance: 'One of the most important Buddhist festivals.',
      ritualSignificance: 'The mask dances represent the triumph of good over evil.',
      etiquette: ['Silence during prayers', 'No flash photography'],
      regionalPhrases: [
        { phrase: 'Julley', translation: 'Hello/Thanks', pronunciation: 'JOO-lay' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-10'
  },
  {
    id: '11',
    name: 'Khajuraho Dance Festival',
    region: 'Central',
    state: 'Madhya Pradesh',
    description: 'Classical dance performances against the backdrop of the magnificent Khajuraho temples.',
    dates: '2026-02-20',
    location: { lat: 24.8318, lng: 79.9199, place: 'Khajuraho, MP' },
    category: 'Art Festival',
    imageUrl: 'https://images.unsplash.com/photo-1590437505618-1b7c7d7c4d46',
    verified: true,
    aiConfidence: 97,
    culturalContext: {
      folkStory: 'Tribute to Indian classical dance forms.',
      historicalImportance: 'Showcases India\'s rich dance heritage.',
      ritualSignificance: 'Tribute to Indian classical dance forms.',
      etiquette: ['Be seated before performance', 'Applaud appropriately'],
      regionalPhrases: [
        { phrase: 'Swagat', translation: 'Welcome', pronunciation: 'swa-GAT' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-11'
  },
  {
    id: '12',
    name: 'Ziro Festival of Music',
    region: 'Northeast',
    state: 'Arunachal Pradesh',
    description: 'India\'s premier outdoor music festival hosted by the Apatani tribe in the lush Ziro valley.',
    dates: '2025-09-25',
    location: { lat: 27.5678, lng: 93.8140, place: 'Ziro Valley, Arunachal' },
    category: 'Music Festival',
    imageUrl: 'https://images.unsplash.com/photo-1533174072545-e8d4aa97edf9',
    verified: true,
    aiConfidence: 91,
    culturalContext: {
      folkStory: 'India\'s premier outdoor music festival.',
      historicalImportance: 'Promotes eco-tourism and Apatani culture.',
      ritualSignificance: 'Promotes eco-tourism and Apatani culture.',
      etiquette: ['Bring reusable bottles', 'Respect tribal customs'],
      regionalPhrases: [
        { phrase: 'Aja', translation: 'Come/Welcome', pronunciation: 'A-ja' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-12'
  },
  {
    id: '13',
    name: 'Hola Mohalla',
    region: 'North',
    state: 'Punjab',
    description: 'A display of martial arts, swordsmanship, and horse riding by the Nihang Sikhs.',
    dates: '2026-03-06',
    location: { lat: 31.2350, lng: 76.4983, place: 'Anandpur Sahib, Punjab' },
    category: 'Martial Festival',
    imageUrl: 'https://images.unsplash.com/photo-1584455559701-0c97678a0c94',
    verified: true,
    aiConfidence: 95,
    culturalContext: {
      folkStory: 'Display of martial arts by Nihang Sikhs.',
      historicalImportance: 'Established by Guru Gobind Singh.',
      ritualSignificance: 'Demonstration of martial skills established by Guru Gobind Singh.',
      etiquette: ['Cover your head', 'No tobacco'],
      regionalPhrases: [
        { phrase: 'Sat Sri Akal', translation: 'God is Truth', pronunciation: 'SAT sri a-KAL' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-13'
  },
  {
    id: '14',
    name: 'Onam',
    region: 'South',
    state: 'Kerala',
    description: 'The biggest festival of Kerala featuring boat races, tiger dances, and flower carpets.',
    dates: '2025-09-05',
    location: { lat: 10.8505, lng: 76.2711, place: 'Kerala (Statewide)' },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1630311776979-434655626456',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Welcoming the spirit of King Mahabali.',
      historicalImportance: 'The most important festival of Kerala.',
      ritualSignificance: 'Welcoming the spirit of King Mahabali.',
      etiquette: ['Participate in Sadhya', 'Remove shoes for Pookalam'],
      regionalPhrases: [
        { phrase: 'Onam Ashamsakal', translation: 'Happy Onam', pronunciation: 'OH-nam a-sham-sa-KAL' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-14'
  },
  {
    id: '15',
    name: 'Konark Dance Festival',
    region: 'East',
    state: 'Odisha',
    description: 'Classical dance performances at the open-air auditorium of the Sun Temple.',
    dates: '2025-12-01',
    location: { lat: 19.8876, lng: 86.0945, place: 'Konark Sun Temple, Odisha' },
    category: 'Art Festival',
    imageUrl: 'https://images.unsplash.com/photo-1543611681-31f6d6a918c1',
    verified: true,
    aiConfidence: 92,
    culturalContext: {
      folkStory: 'Paying tribute to the Sun God through dance.',
      historicalImportance: 'Showcases classical Indian dance at UNESCO heritage site.',
      ritualSignificance: 'Paying tribute to the Sun God through dance.',
      etiquette: ['Maintain silence', 'Respect heritage'],
      regionalPhrases: [
        { phrase: 'Namaskar', translation: 'Hello', pronunciation: 'na-mas-KAR' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-15'
  },
  {
    id: '16',
    name: 'Ganesh Chaturthi',
    region: 'West',
    state: 'Maharashtra',
    description: 'A spectacular 10-day festival honoring Lord Ganesha with massive idols and immersion processions.',
    dates: '2025-08-27',
    location: { lat: 19.0760, lng: 72.8777, place: 'Mumbai, Maharashtra' },
    category: 'Religious Festival',
    imageUrl: 'https://images.unsplash.com/photo-1567591414240-e88436b12246',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Celebrates the birth of Ganesha.',
      historicalImportance: 'Major festival across Maharashtra and India.',
      ritualSignificance: 'Celebrates the birth of Ganesha.',
      etiquette: ['Chant Ganpati Bappa Morya', 'Dress modestly'],
      regionalPhrases: [
        { phrase: 'Ganpati Bappa Morya', translation: 'Hail Lord Ganesha', pronunciation: 'GAN-pa-ti BAP-pa MOR-ya' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-16'
  },
  {
    id: '17',
    name: 'Kumbh Mela',
    region: 'North',
    state: 'Uttar Pradesh',
    description: 'The largest peaceful gathering of pilgrims on earth for holy dips in the Ganges.',
    dates: '2025-01-13',
    location: { lat: 25.4358, lng: 81.8463, place: 'Prayagraj, Uttar Pradesh' },
    category: 'Religious Gathering',
    imageUrl: 'https://images.unsplash.com/photo-1625577427893-7d307268374a',
    verified: true,
    aiConfidence: 98,
    culturalContext: {
      folkStory: 'Cleansing of sins through holy dip.',
      historicalImportance: 'Largest peaceful gathering on Earth.',
      ritualSignificance: 'Cleansing of sins through holy dip.',
      etiquette: ['Respect holy men', 'Do not pollute river'],
      regionalPhrases: [
        { phrase: 'Har Har Gange', translation: 'Hail the Ganges', pronunciation: 'HAR HAR GAN-ge' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-17'
  },
  {
    id: '18',
    name: 'Goa Carnival',
    region: 'West',
    state: 'Goa',
    description: 'A vibrant celebration of Goan heritage with floats, music, and masks before Lent.',
    dates: '2026-02-14',
    location: { lat: 15.2993, lng: 74.1240, place: 'Panaji, Goa' },
    category: 'Cultural Carnival',
    imageUrl: 'https://images.unsplash.com/photo-1516820692248-36133825d82c',
    verified: true,
    aiConfidence: 90,
    culturalContext: {
      folkStory: 'Pre-Lent festivities.',
      historicalImportance: 'Unique blend of Portuguese and Indian cultures.',
      ritualSignificance: 'Pre-Lent festivities.',
      etiquette: ['Dance responsibly', 'Respect locals'],
      regionalPhrases: [
        { phrase: 'Viva Carnival', translation: 'Long live Carnival', pronunciation: 'VEE-va car-ni-VAL' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-18'
  },
  {
    id: '19',
    name: 'Baisakhi',
    region: 'North',
    state: 'Punjab',
    description: 'Harvest festival and the Sikh New Year, commemorating the formation of the Khalsa.',
    dates: '2025-04-13',
    location: { lat: 31.6340, lng: 74.8723, place: 'Amritsar, Punjab' },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1617916153861-1187333c0c50',
    verified: true,
    aiConfidence: 96,
    culturalContext: {
      folkStory: 'Formation of Khalsa Panth.',
      historicalImportance: 'Marks the Sikh New Year.',
      ritualSignificance: 'Formation of Khalsa Panth.',
      etiquette: ['Cover head in Gurudwara', 'Community service'],
      regionalPhrases: [
        { phrase: 'Balle Balle', translation: 'Joyful exclamation', pronunciation: 'BAL-le BAL-le' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-19'
  },
  {
    id: '20',
    name: 'Chhath Puja',
    region: 'East',
    state: 'Bihar',
    description: 'An ancient Vedic festival dedicated to the Sun God, performed at river banks.',
    dates: '2025-10-27',
    location: { lat: 25.5941, lng: 85.1376, place: 'Patna, Bihar' },
    category: 'Religious Festival',
    imageUrl: 'https://images.unsplash.com/photo-1605179587850-84c2c1719338',
    verified: true,
    aiConfidence: 97,
    culturalContext: {
      folkStory: 'Thanksgiving to Sun God for life.',
      historicalImportance: 'Ancient Vedic festival.',
      ritualSignificance: 'Thanksgiving to Sun God for life.',
      etiquette: ['Keep river clean', 'Respect fasting devotees'],
      regionalPhrases: [
        { phrase: 'Jai Chhathi Maiya', translation: 'Hail Mother Chhath', pronunciation: 'JAI chha-THI mai-YA' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-20'
  },
  {
    id: '21',
    name: 'Pongal',
    region: 'South',
    state: 'Tamil Nadu',
    description: 'Thanksgiving to the Sun God for harvest, featuring Jallikattu and Kolam art.',
    dates: '2026-01-14',
    location: { lat: 13.0827, lng: 80.2707, place: 'Chennai, Tamil Nadu' },
    category: 'Harvest Festival',
    imageUrl: 'https://images.unsplash.com/photo-1579162801457-48a60df1a539',
    verified: true,
    aiConfidence: 98,
    culturalContext: {
      folkStory: 'Celebrating the harvest and sun.',
      historicalImportance: 'Major harvest festival of Tamil Nadu.',
      ritualSignificance: 'Celebrating the harvest and sun.',
      etiquette: ['Discard old items responsibly', 'Share Pongal dish'],
      regionalPhrases: [
        { phrase: 'Pongalo Pongal', translation: 'Hail the overflowing pot', pronunciation: 'PON-ga-lo PON-gal' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-21'
  },
  {
    id: '22',
    name: 'Rath Yatra',
    region: 'East',
    state: 'Odisha',
    description: 'The massive Chariot Festival of Lord Jagannath in Puri.',
    dates: '2025-06-27',
    location: { lat: 19.8134, lng: 85.8312, place: 'Puri, Odisha' },
    category: 'Religious Festival',
    imageUrl: 'https://images.unsplash.com/photo-1624719313929-e22c7d297428',
    verified: true,
    aiConfidence: 99,
    culturalContext: {
      folkStory: 'Deities visiting their aunt\'s temple.',
      historicalImportance: 'One of the most important Hindu festivals.',
      ritualSignificance: 'Deities visiting their aunt\'s temple.',
      etiquette: ['Do not climb chariots without permission', 'Crowd safety'],
      regionalPhrases: [
        { phrase: 'Jai Jagannath', translation: 'Hail Lord of Universe', pronunciation: 'JAI ja-gan-NATH' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-22'
  },
  {
    id: '23',
    name: 'Mewar Festival',
    region: 'West',
    state: 'Rajasthan',
    description: 'Welcoming spring with Rajasthani folk music, dance, and fireworks in Udaipur.',
    dates: '2025-03-31',
    location: { lat: 24.5854, lng: 73.7125, place: 'Udaipur, Rajasthan' },
    category: 'Cultural Festival',
    imageUrl: 'https://images.unsplash.com/photo-1614848958553-011d47393998',
    verified: true,
    aiConfidence: 93,
    culturalContext: {
      folkStory: 'Welcoming the spring season.',
      historicalImportance: 'Traditional festival of Mewar region.',
      ritualSignificance: 'Welcoming the spring season.',
      etiquette: ['Dress colorfully', 'Respect processions'],
      regionalPhrases: [
        { phrase: 'Ram Ram', translation: 'Greetings', pronunciation: 'RAM RAM' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-23'
  },
  {
    id: '24',
    name: 'Camel Festival Bikaner',
    region: 'West',
    state: 'Rajasthan',
    description: 'A lively procession of decorated camels, folk performances, and desert sports.',
    dates: '2026-01-11',
    location: { lat: 28.0229, lng: 73.3119, place: 'Bikaner, Rajasthan' },
    category: 'Cultural Fair',
    imageUrl: 'https://images.unsplash.com/photo-1610058010365-2c46420233b0',
    verified: true,
    aiConfidence: 91,
    culturalContext: {
      folkStory: 'Celebrating the ship of the desert.',
      historicalImportance: 'Showcases Rajasthani desert culture.',
      ritualSignificance: 'Celebrating the ship of the desert.',
      etiquette: ['Do not tease animals', 'Stay hydrated'],
      regionalPhrases: [
        { phrase: 'Padharo Mhare Des', translation: 'Welcome to my land', pronunciation: 'pa-DHA-ro MHA-re DES' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-24'
  },
  {
    id: '25',
    name: 'Sonepur Mela',
    region: 'East',
    state: 'Bihar',
    description: 'Asia\'s largest cattle fair located at the confluence of the Ganges and Gandak rivers.',
    dates: '2025-11-05',
    location: { lat: 25.6937, lng: 85.1605, place: 'Sonepur, Bihar' },
    category: 'Cattle Fair',
    imageUrl: 'https://images.unsplash.com/photo-1544718531-9481d58472b3',
    verified: true,
    aiConfidence: 88,
    culturalContext: {
      folkStory: 'Holy dip on Kartik Purnima.',
      historicalImportance: 'Asia\'s largest cattle fair.',
      ritualSignificance: 'Holy dip on Kartik Purnima.',
      etiquette: ['Respect traders', 'Crowd caution'],
      regionalPhrases: [
        { phrase: 'Pranam', translation: 'Greetings', pronunciation: 'PRA-nam' }
      ]
    },
    audioGuideUrl: 'mock-audio-guide-25'
  }
];
