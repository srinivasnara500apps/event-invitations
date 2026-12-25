/**
 * SAMPLE wedding, loaded into the database by `npm run db:seed`.
 * Names, contacts and places are fictional; the WhatsApp numbers are deliberately invalid.
 *
 * The object has the same shape as a record in the `weddings` collection:
 *   slug     the public link (lower-case words joined by hyphens, unique)
 *   status   draft | review | published | archived  (only published weddings are visible to guests)
 *   content  everything the invitation shows; this is what the guest API returns, plus the slug
 */
export default {
  slug: 'sai-krishna-weds-sri-lakshmi',
  status: 'published',

  content: {
    locale: 'en-IN',
    timeZone: 'Asia/Kolkata',
    timeZoneLabel: 'IST',

    meta: {
      title: 'Sai Krishna weds Sri Lakshmi · Wedding Invitation',
      description:
        'With the blessings of our elders, we invite you to the wedding of Sai Krishna and Sri Lakshmi on Friday, 26 February 2027 at Vijayawada.',
      // Link-preview image for WhatsApp and other apps: JPEG or PNG, about 1200×630, under 300 KB (SVG is not shown).
      image: {
        src: '/images/sample/share-card.jpg',
        width: 1200,
        height: 630,
        alt: 'Wedding invitation of Sai Krishna and Sri Lakshmi',
      },
    },

    entrance: {
      welcomeTelugu: 'శుభ స్వాగతం',
      heading: 'A Beautiful Celebration Awaits You',
      cta: 'Tap to Open the Invitation',
    },

    blessings: {
      deityTelugu: 'శ్రీ గణేశాయ నమః',
      deity: 'Sri Ganeshaya Namaha',
      auspiciousTelugu: 'శ్రీరస్తు  ॥  శుభమస్తు  ॥  అవిఘ్నమస్తు',
      auspicious: 'Srirastu · Subhamastu · Avighnamastu',
    },

    slokam: {
      title: 'Ganesha Prarthana',
      // One line per pada (quarter verse), the traditional way to set a slokam.
      telugu: ['వక్రతుండ మహాకాయ', 'సూర్యకోటి సమప్రభ ।', 'నిర్విఘ్నం కురు మే దేవ', 'సర్వకార్యేషు సర్వదా ॥'],
      transliteration: ['Vakratunda Mahakaya', 'Suryakoti Samaprabha', 'Nirvighnam Kuru Me Deva', 'Sarvakaryeshu Sarvada'],
      meaning:
        'O Lord of the curved trunk and mighty form, radiant as a million suns, remove every obstacle from all our endeavours, always.',
    },

    invitation: {
      titleTelugu: 'శుభలేఖ',
      title: 'Wedding Invitation',
      intro:
        'With the divine blessings of Lord Venkateswara and the love of our elders, we joyfully request the honour of your presence at the auspicious wedding of',
    },

    groom: {
      role: 'groom',
      prefix: 'Chi.',
      displayName: 'Sai Krishna',
      fullName: 'Venkata Sai Krishna',
      nameTelugu: 'చి. వెంకట సాయి కృష్ణ',
      qualification: 'B.Tech, M.S.',
      profession: 'Senior Software Engineer, Hyderabad',
      relation: 'Son of',
      parents: {
        father: 'Sri Kanuri Ramachandra Rao',
        mother: 'Smt. Padmavathi',
      },
      grandparents: 'Grandson of Late Sri Kanuri Venkataiah & Smt. Seethamma',
      hometown: 'Vijayawada',
      photo: {
        src: '/images/sample/groom-portrait.svg',
        alt: 'Portrait of the groom, Sai Krishna',
      },
    },

    bride: {
      role: 'bride',
      prefix: 'Chi. La. Sow.',
      displayName: 'Sri Lakshmi',
      fullName: 'Sri Lakshmi Priya',
      nameTelugu: 'చి. ల. సౌ. శ్రీ లక్ష్మీ ప్రియ',
      qualification: 'M.B.B.S., M.D.',
      profession: 'Paediatrician, Guntur',
      relation: 'Daughter of',
      parents: {
        father: 'Sri Vemuri Suryanarayana Murthy',
        mother: 'Smt. Annapurna',
      },
      grandparents: 'Granddaughter of Sri Vemuri Narasimha Rao & Smt. Kamala',
      hometown: 'Guntur',
      photo: {
        src: '/images/sample/bride-portrait.svg',
        alt: 'Portrait of the bride, Sri Lakshmi',
      },
    },

    muhurtham: {
      label: 'Sumuhurtham',
      labelTelugu: 'సుముహూర్తం',
      datetime: '2027-02-26T10:42:00+05:30',
      durationMinutes: 150,
      lagnam: 'Vrishabha Lagnam',
      samvatsaram: 'Sri Parabhava Nama Samvatsaram',
      ritual: 'Jeelakarra Bellam & Mangalya Dharana',
      note: 'Kindly be seated by 10:15 AM. Talambralu and the wedding lunch will follow the muhurtham.',
      mantra: {
        telugu: ['మాంగల్యం తంతునానేన', 'మమ జీవన హేతునా ।', 'కంఠే బధ్నామి సుభగే', 'త్వం జీవ శరదాం శతమ్ ॥'],
        meaning:
          'With this sacred thread, the very reason of my life, I bind us together. O auspicious one, may you live a hundred autumns.',
      },
    },

    functions: [
      {
        id: 'pellikuthuru',
        name: 'Pellikuthuru & Pellikoduku',
        nameTelugu: 'పెళ్ళికూతురు & పెళ్ళికొడుకు',
        icon: 'turmeric',
        start: '2027-02-24T10:00:00+05:30',
        end: '2027-02-24T13:00:00+05:30',
        venue: 'Bride’s & groom’s family homes',
        description:
          'Mangala snanam and haldi as the bride and groom are adorned with turmeric, sandalwood and the blessings of sumangalis.',
        dressCode: 'Yellow & green',
      },
      {
        id: 'gorintaku-sangeet',
        name: 'Gorintaku & Sangeet',
        nameTelugu: 'గోరింటాకు & సంగీత్',
        icon: 'henna',
        start: '2027-02-24T18:30:00+05:30',
        end: '2027-02-24T22:30:00+05:30',
        venue: 'Lawns, Sri Venkateswara Kalyana Vedika',
        description: 'An evening of henna, folk songs, kolatam and dance with both families.',
        dressCode: 'Festive colours',
      },
      {
        id: 'snathakam',
        name: 'Snathakam & Kasi Yatra',
        nameTelugu: 'స్నాతకం & కాశీ యాత్ర',
        icon: 'umbrella',
        start: '2027-02-26T07:30:00+05:30',
        end: '2027-02-26T09:30:00+05:30',
        venue: 'Main Hall, Sri Venkateswara Kalyana Vedika',
        description:
          'The groom sets out on his playful pilgrimage to Kasi, until the bride’s brother persuades him to stay and marry.',
      },
      {
        id: 'muhurtham',
        name: 'Sumuhurtham',
        nameTelugu: 'సుముహూర్తం',
        icon: 'kalash',
        highlight: true,
        start: '2027-02-26T10:42:00+05:30',
        end: '2027-02-26T13:30:00+05:30',
        venue: 'Main Hall, Sri Venkateswara Kalyana Vedika',
        description: 'Jeelakarra Bellam, Mangalya Dharana and Talambralu, followed by a traditional lunch on banana leaf.',
        dressCode: 'Traditional attire',
      },
      {
        id: 'reception',
        name: 'Wedding Reception',
        nameTelugu: 'విందు & ఆశీర్వాదం',
        icon: 'diya',
        start: '2027-02-27T19:00:00+05:30',
        end: '2027-02-27T22:30:00+05:30',
        venue: 'Grand Ballroom, Sri Venkateswara Kalyana Vedika',
        description: 'Dinner and blessings for the newly married couple.',
        dressCode: 'Indo-western / formal',
      },
    ],

    venue: {
      name: 'Sri Venkateswara Kalyana Vedika',
      addressLines: ['MG Road, near Benz Circle', 'Vijayawada, Andhra Pradesh 520010'],
      landmark: 'Five minutes from Benz Circle flyover',
      coordinates: { lat: 16.4991, lng: 80.6563 },
      // Optional overrides. If omitted, links are generated from the coordinates or address.
      mapsUrl: '',
      directionsUrl: '',
      mapEmbedUrl: '',
      showMapPreview: true,
      notes: ['Valet parking is available at the main gate.', 'The hall is wheelchair accessible.'],
    },

    gallery: [
      {
        id: 'couple-1',
        category: 'couple',
        src: '/images/sample/couple-1.svg',
        alt: 'Couple portrait under a temple arch',
        caption: 'Together, under one sky',
        width: 800,
        height: 1000,
      },
      {
        id: 'bride-1',
        category: 'bride',
        src: '/images/sample/bride-1.svg',
        alt: 'Bridal portrait in a Kanchi pattu saree',
        caption: 'The bride, Sri Lakshmi',
        width: 800,
        height: 1000,
      },
      {
        id: 'groom-1',
        category: 'groom',
        src: '/images/sample/groom-1.svg',
        alt: 'Groom portrait in traditional pancha and kanduva',
        caption: 'The groom, Sai Krishna',
        width: 800,
        height: 1000,
      },
      {
        id: 'prewedding-araku',
        category: 'prewedding',
        src: '/images/sample/prewedding-araku.svg',
        alt: 'Pre-wedding shoot among the coffee hills of Araku Valley',
        caption: 'Araku Valley mornings',
        width: 800,
        height: 1000,
      },
      {
        id: 'couple-2',
        category: 'couple',
        src: '/images/sample/couple-2.svg',
        alt: 'Couple portrait at the engagement ceremony',
        caption: 'The day we said yes',
        width: 800,
        height: 1000,
      },
      {
        id: 'prewedding-vizag',
        category: 'prewedding',
        src: '/images/sample/prewedding-vizag.svg',
        alt: 'Pre-wedding shoot at sunrise on the Visakhapatnam beach',
        caption: 'Sunrise by the Vizag shore',
        width: 800,
        height: 1000,
      },
      {
        id: 'prewedding-gandikota',
        category: 'prewedding',
        src: '/images/sample/prewedding-gandikota.svg',
        alt: 'Pre-wedding shoot at the Gandikota canyon',
        caption: 'Gandikota, where the river bends',
        width: 800,
        height: 1000,
      },
      {
        id: 'family-groom',
        category: 'family',
        src: '/images/sample/family-1.svg',
        alt: 'The groom with his family',
        caption: 'The Kanuri family',
        width: 800,
        height: 1000,
      },
      {
        id: 'family-bride',
        category: 'family',
        src: '/images/sample/family-2.svg',
        alt: 'The bride with her family',
        caption: 'The Vemuri family',
        width: 800,
        height: 1000,
      },
    ],

    familyMessage: {
      heading: 'With Love & Blessings',
      headingTelugu: 'ఆత్మీయ ఆహ్వానం',
      message:
        'Our families are joining together in joy. Your presence and blessings will make this sacred day complete, so please come, celebrate with us, and bless the couple as they begin their life together.',
      hosts: [
        {
          side: 'Groom’s Family',
          names: ['Sri Kanuri Ramachandra Rao', 'Smt. Padmavathi'],
          place: 'Vijayawada',
        },
        {
          side: 'Bride’s Family',
          names: ['Sri Vemuri Suryanarayana Murthy', 'Smt. Annapurna'],
          place: 'Guntur',
        },
      ],
      compliments: 'With best compliments from near & dear relatives and friends',
    },

    rsvp: {
      heading: 'Kindly RSVP',
      message: 'Let us know if you can join us, so we can welcome you and your family properly.',
      deadline: '2027-02-15T23:59:00+05:30',
      // Replace with real WhatsApp numbers, including the country code and digits only (e.g. 9198xxxxxxxx).
      contacts: [
        { id: 'bride-family', label: 'Bride’s Family', name: 'Vemuri family', whatsapp: '910000000001' },
        { id: 'groom-family', label: 'Groom’s Family', name: 'Kanuri family', whatsapp: '910000000002' },
      ],
    },

    closing: {
      telugu: 'సకుటుంబ సపరివార సమేతంగా విచ్చేసి వధూవరులను ఆశీర్వదించగలరు',
      translation: 'We request you to come with your family and bless the bride and groom.',
      signoff: 'Awaiting your gracious presence',
      hashtag: '#SaiWedsLakshmi',
    },

    music: {
      // Placeholder: an original composition generated by scripts/generate-placeholder-audio.mjs.
      // Replace with a track you hold the rights to.
      src: '/audio/mangala-vadyam-placeholder.mp3',
      title: 'Mangala Vadyam (placeholder)',
      volume: 0.55,
    },
  },
}
