// Everything the prospectus says. The words and facts come from www.crossmaze.in (what the school publishes
// there from the admin panel); `node prospectus/build.mjs --check` lists any that are no longer on the website.
export const SITE = 'https://www.crossmaze.in';

/** Photos, by the name the pages use: the files uploaded in the admin panel (Storage, site/uploads/…). */
export const photos = {
  hands: 'programs/1792922072160-1r9a9398.jpg',
  circle: 'programs/1792922880825-aks07652.jpg',
  paint: 'programs/1792923166738-1r9a9389.jpg',
  friends: 'programs/1792994490908-aks03574.jpg',
  props: 'programs/1791725427248-whatsapp-image-2025-04-17-at-12-52-28-f3.jpg',
  tunnel: 'home/1792994656647-aks07764.jpg',
  stageDance: 'about/1792996983961-aks02024-copy.jpg',
  stageFloor: 'about/1792997525410-aks08628.jpg',
  stageSpeech: 'about/1792996752381-aks01058.jpg',
  stageGarlands: 'home/1791725826770-5y5a1091.jpg',
  stageJungle: 'home/1791725792658-dsc07046.jpg',
  dream: 'branches/1791722127616-img-7629.jpg',
  kind: 'branches/1791722114420-img-1534.jpg',
  stars: 'branches/1791722118761-img-1539.jpg',
  nap: 'branches/1791722110921-sleeping-area.jpg',
  neoHall: 'branches/1791722131045-img-7638.jpg',
  neoPlay: 'branches/1791722103556-15-day-care-play-area-02.jpg',
  neoClass: 'branches/1791722108369-classrooms-3-.jpg',
  hubPlay: 'branches/1791708130685-play-area-04.jpg',
  hubHall: 'branches/1791708127924-play-area-03.jpg',
  hubClass: 'branches/1791708119875-classroom-03.jpg',
  hubClass2: 'branches/1791708114317-classroom-01.jpg',
  bayGarden: 'branches/1791721624114-gb-6-.jpg',
  bayMural: 'branches/1791721631386-gb-10-.jpg',
  bayClass: 'branches/1791721629846-gb-9-.jpg',
  bayPlay: 'branches/1791721613298-gb-1-.jpg',
  neelGarden: 'branches/1791722794692-img-5889.jpg',
  neelTree: 'branches/1791722820981-img-8826.jpg',
  neelMountains: 'branches/1791722804597-img-5905.jpg',
  neelClass: 'branches/1791722811284-img-8814.jpg',
  ananthHall: 'branches/1791722989947-img-6810.jpg',
  ananthTree: 'branches/1791722968682-img-6796.jpg',
  ananthClass: 'branches/1791722986278-img-6804.jpg',
  ananthSlide: 'branches/1791722961255-img-6793.jpg',
  logo: 'brand/1793037228028-logo-20261026.png',
};

/** Where each photo is, for the email that says one was taken off the website. */
export const photoPlaces = {
  hands: 'The cover photo', circle: 'The Junior KG photo', paint: 'The Nursery photo', friends: 'The Senior KG photo', props: 'The Play Group photo', tunnel: 'The Day Care photo',
  stageDance: 'The top photo on page 13', stageFloor: 'The right-hand photo on page 13', stageSpeech: 'The bottom photo on page 13', stageGarlands: 'The left-hand photo on page 13', stageJungle: 'The photo on page 21',
  dream: 'The photo on page 2', kind: 'The photo on page 3', nap: 'The nap room photo on page 14', logo: 'The logo',
  ...Object.fromEntries([['stars', 'Neotown'], ['neo', 'Neotown'], ['hub', 'The Hub'], ['bay', 'SNN Greenbay'], ['neel', 'Neeladri Nagar'], ['ananth', 'Ananth Nagar']]
    .flatMap(([start, centre]) => Object.keys(photos).filter((k) => k.startsWith(start)).map((k) => [k, `A photo on ${centre}’s page (${photos[k].split('/').pop()})`]))),
};

/** Single sentences on the pages. */
export const lines = {
  values: 'Our values guide what we do every day: how we teach, how our centres feel and how we work with children, parents and the community.',
  approach: 'Every child is special. We focus on strengthening essential life skills, building confidence, fostering curiosity, and developing critical thinking, creativity, and problem-solving abilities.',
  day: 'Every day balances calm, focused Montessori work with play, stories, music and movement.',
  stage: 'Activities that build physical well-being, creativity and confidence, outside the core curriculum.',
  safe: 'Every centre is designed around children, with CCTV and a parents’ app that keeps you connected all day.',
};

export const welcome = {
  statement: 'We don’t simply prepare children for school—we nurture them for life.',
  title: 'Where Little Minds Grow, Big Dreams Begin, and Every Child Shines',
  lead: 'At Crossmaze Preschool & Daycare, we believe that every child deserves the best beginning in life. We are committed to creating a world where little ones feel safe, loved, valued, and inspired to explore their potential.',
  stats: [['1000+', 'happy children'], ['2000+', 'happy parents'], ['100+', 'passionate team members'], ['6+ years', 'of childcare']],
  parts: [
    ['Learning That Goes Beyond the Classroom', 'Our Montessori-inspired approach encourages children to learn through hands-on experiences, independent exploration, meaningful activities, and discovery at their own pace.'],
    ['Growing Together Through Trust and Transparency', 'Parents are our partners in every child’s journey. We value open communication, meaningful engagement, and transparent processes that strengthen the connection between home and school.'],
  ],
};

export const values = [
  ['users', 'Equality', 'We embrace diversity and make sure every child feels valued and included, whatever their background or ability.'],
  ['shield-check', 'Integrity', 'We are open and honest with families, and act with integrity in everything we do and say.'],
  ['award', 'Excellence', 'We are committed to high-quality education and care, and we keep improving and bringing in new ideas.'],
  ['puzzle', 'Practical learning', 'Our activities build real-life skills such as problem-solving, communication and teamwork.'],
  ['star', 'Achieving goals', 'We set achievable goals for each child, work together to reach them and celebrate every milestone, big or small.'],
  ['lightbulb', 'Interactive education', 'Hands-on, interactive learning that sparks curiosity and a love of learning in every child.'],
];

export const approach = {
  lead: 'Our thematic approach turns learning into an immersive experience, bringing cognitive, language, personal, social, emotional and physical development together in every theme.',
  items: [
    ['brain', 'Foundational Development Program', 'Goes beyond traditional preschool, laying the groundwork for essential life skills and preparing children for the world of tomorrow.'],
    ['shapes', 'Montessori-based learning', 'Hands-on Montessori materials let children learn through their senses, at their own pace, and grow in independence.'],
    ['book-open', 'Thematic curriculum', 'Each theme brings cognitive, language, personal, social, emotional and physical development together in one immersive experience.'],
    ['eye', 'Visual, practical learning', 'Children under five learn best by seeing and doing, so we teach practically, and what they learn visually stays with them.'],
  ],
};

export const programs = [
  { id: 'play', name: 'Play Group', years: 2, tone: 'sun', photo: 'props', at: '36% 50%',
    headline: 'Where learning meets fun and friendship', joining: '2 years or older on 1 June',
    lead: 'Play Group is one of the most delightful ways for your child to begin a journey of discovery. It is a place to learn about the world, make friends and practise essential social skills.',
    text: ['We gently support children as they transition from home to school, offering reassurance, familiar routines, warm interactions, and individual attention to help them settle in comfortably.'],
    focusTitle: 'What children build',
    focus: ['Physical development', 'Problem-solving', 'Communication', 'Sensory and social skills', 'Creative Expression and Imagination', 'Health, Hygiene, and Healthy Routines'] },
  { id: 'nursery', name: 'Nursery', years: 3, tone: 'green', photo: 'paint', at: '46% 50%',
    headline: 'Where comfort and confidence flourish', joining: '3 years or older on 1 June',
    lead: 'The Nursery years mark an exciting stage where curiosity blossoms, communication grows, and children begin discovering their own abilities.',
    text: ['Through Montessori-inspired activities, storytelling, music, art, movement, and collaborative play, children develop essential skills in a way that feels engaging, natural, and enjoyable.'],
    focusTitle: 'What children build',
    focus: ['Self-discovery and self-esteem', 'Effective communication', 'Early academic foundations', 'Creativity and thematic exploration', 'Physical Development and Motor Skills', 'Social and Emotional Development', 'Environmental Awareness and Real-World Learning', 'Health, Hygiene, and Healthy Routines'] },
  { id: 'junior', name: 'Junior KG', also: 'LKG', years: 4, tone: 'coral', photo: 'circle', at: '52% 50%',
    headline: 'Nurturing all-round development', joining: '4 years or older on 1 June',
    lead: 'The Junior KG years are a wonderful stage of growing confidence, expanding curiosity, and discovering new possibilities.',
    text: ['Our teachers introduce children to foundational literacy and numeracy through engaging, age-appropriate activities that build phonics awareness, vocabulary, early reading and writing readiness, number sense, pattern recognition, and logical thinking.'],
    focusTitle: 'Focus areas',
    focus: ['Numeracy', 'Literacy', 'Fine motor skills', 'Logical thinking', 'Problem-solving', 'Montessori and Practical Life Skills', 'Art, Creativity, and Imagination', 'Communication and Confidence Building', 'Cultural Awareness and Values'] },
  { id: 'senior', name: 'Senior KG', also: 'UKG', years: 5, tone: 'sky', photo: 'friends', at: '50% 50%',
    headline: 'Preparing for school success', joining: '5 years or older on 1 June',
    lead: 'Senior KG marks the beginning of an exciting transition from foundational learning to a world of deeper understanding, independent thinking, and growing responsibility.',
    text: ['Through storytelling, show-and-tell, presentations, group discussions, role-play, and collaborative activities, children learn to articulate their thoughts, express their opinions, ask meaningful questions, and communicate with clarity.'],
    focusTitle: 'Focus areas',
    focus: ['Advanced Language and Literacy', 'Mathematical Reasoning and Numerical Fluency', 'Scientific Inquiry and Environmental Awareness', 'Critical Thinking and Problem-Solving', 'Public Speaking and Communication Excellence', 'Montessori-Inspired Experiential Learning', 'Creativity, Innovation, and Imagination', 'Emotional Intelligence and Resilience', 'Physical Development and Healthy Living'] },
];

export const daycare = {
  name: 'Day Care', ages: '2 to 8 years', headline: 'Day care and enrichment, where learning meets safety', joining: '2 to 8 years, with or without a Crossmaze class',
  lead: 'Dedicated, trained caregivers keep children safe at all times, so working parents have peace of mind while they are at work.',
  ways: [['sun', 'The full day', 'Children can spend the full day with us'], ['sunset', 'After class', 'stay on after their morning class'], ['heart', 'Day care alone', 'or come for day care alone, without joining a class'], ['bus', 'After school', 'Children from other schools, up to the age of 8, join us after school']],
  includes: ['Live CCTV for day care parents', 'The Crossmaze Care parents’ app', 'An air-conditioned sleeping room and indoor play areas', 'A clean, professional and welcoming atmosphere', 'Visiting instructors for art, craft, dance and more (additional charges may apply)', 'Pick-up from the nearest drop point of other schools’ buses'],
  food: 'Children bring a packed snack and lunch from home.',
};

export const day = [
  ['sun', 'Good morning', 'A warm welcome at the door, then circle time to say hello, share news and talk about the day.'],
  ['shapes', 'Montessori work time', 'Hands-on materials for language, numbers and practical life, explored at each child’s own pace.'],
  ['utensils', 'Snack and stories', 'Snack time together, followed by stories, rhymes and plenty of conversation.'],
  ['palette', 'Theme activities', 'Art and craft, music and show-and-tell, all built around the theme of the week.'],
  ['trees', 'Play and movement', 'Indoor and outdoor play, dance and yoga to build strength, balance and confidence.'],
  ['bed-double', 'Day care afternoon', 'Day care children have lunch, a rest in the nap room and calm afternoon activities until pick-up.'],
];

export const extras = [['palette', 'Art and craft'], ['music', 'Music and rhymes'], ['smile', 'Dance and performance'], ['sprout', 'Yoga and movement'], ['award', 'Annual day and celebrations'], ['trees', 'Indoor and outdoor play']];

export const facilities = [
  ['cctv', 'CCTV surveillance', 'CCTV at every centre, with a live view for day care parents.'],
  ['smartphone', 'Parents’ communication app', 'Daily updates on the Crossmaze Care parents’ app.'],
  ['shield-check', 'Child-safe infrastructure', 'Spaces designed with children’s safety as the top priority.'],
  ['flame', 'Fire safe', 'Fire safety measures, with the focus on prevention.'],
  ['hand-heart', 'Trained caregivers', 'Watchful, trained staff keep every child safe and comfortable.'],
  ['graduation-cap', 'Expert teachers', 'Well-trained, dedicated teachers who put care and safety first.'],
  ['bed-double', 'Dedicated nap rooms', 'Air-conditioned rooms made for little ones’ naps.'],
  ['blocks', 'Indoor play area', 'Climate-controlled play spaces, comfortable all year round.'],
  ['building-2', 'Age-appropriate classes', 'Bright classrooms tailored to each age group.'],
  ['bus', 'In-house transport', 'Safe, reliable transport within a 5 km radius.'],
];

const amenity = { montessori: ['shapes', 'Montessori area'], indoor: ['blocks', 'Indoor play space'], outdoor: ['trees', 'Outdoor play area'], cctv: ['cctv', 'CCTV surveillance'], sleep: ['bed-double', 'Sleeping room'], app: ['smartphone', 'Mobile app for parents'], fire: ['flame', 'Fire safety'], transport: ['bus', 'In-house transport'], classes: ['building-2', 'Age-appropriate classrooms'], pantry: ['utensils', 'Dry pantry'] };
const has = (...keys) => keys.map((k) => amenity[k]);
const batches = [['Play Group', '9:00 am – 11:30 am'], ['Nursery', '9:00 am – 12:30 pm'], ['Junior KG', '9:00 am – 1:00 pm'], ['Senior KG', '9:00 am – 1:00 pm'], ['Day Care', '9:00 am – 6:00 pm']];

export const centres = [
  { slug: 'crossmaze-neotown', name: 'Neotown', area: 'Neotown, Thirupalya, Electronic City', tone: 'coral', size: '12,000 sq ft', capacity: '180 children', phone: '+91 73380 45201', pin: '560099', at: [12.8187096, 77.6641007],
    address: ['Kusumkunj, Site No. 3/4, opposite G.M. Infinite, Phase 1', 'Neotown, Thirupalya, Electronic City', 'Bengaluru, Karnataka'],
    lead: 'Crossmaze’s largest centre combines spacious, thoughtfully designed facilities with vibrant creative corners for little explorers.',
    text: 'Conveniently located near GM Infinite, GM Techie Town, Mahendra Arto Helix, The Green Terrace, Smondoville, and several other residential communities.',
    batches, amenities: has('montessori', 'indoor', 'cctv', 'sleep', 'app', 'fire', 'transport', 'pantry'), photos: ['stars', 'neoPlay', 'neoClass', 'neoHall'] },
  { slug: 'crossmaze-the-hub', name: 'The Hub', area: 'SNN – The Hub, Begur', tone: 'sun', size: '4,200 sq ft', capacity: '150 children', phone: '+91 72040 21508', pin: '560068', at: [12.8599357, 77.6131698],
    address: ['The Hub, in front of SNN Raj Serenity', 'Suraksha Nagar, Yelenahalli, Begur', 'Bengaluru, Karnataka'],
    lead: 'A thoughtfully designed preschool and daycare where every corner reflects care, comfort, and a love for little learners.',
    text: 'Easy access for families living at SNN Raj Serenity, Prestige Song of the South, and Windsor Troika, as well as nearby offices and residential communities.',
    batches: [['Play Group (Morning)', '9:00 am – 11:30 am'], ['Play Group (Afternoon)', '11:00 am – 1:30 pm'], ...batches.slice(1)], amenities: has('montessori', 'indoor', 'cctv', 'sleep', 'app', 'fire', 'transport', 'pantry'), photos: ['hubPlay', 'hubHall', 'hubClass', 'hubClass2'] },
  { slug: 'crossmaze-snn-greenbay', name: 'SNN Greenbay', area: 'SNN Raj Greenbay, Electronic City', tone: 'green', size: '3,200 sq ft', capacity: '144 children', phone: '+91 72595 10758', pin: '560100', at: [12.8529968, 77.6784227],
    address: ['G1, Commercial Complex (Creche), SNN Raj Greenbay', 'First Main Road, Electronic City Phase 2', 'Bengaluru, Karnataka'],
    lead: 'Spacious, well-ventilated classrooms filled with natural light, creating a comfortable and cheerful atmosphere for little learners.',
    text: 'Well-maintained classrooms, hygienic restrooms, and fully equipped indoor and outdoor play areas support children’s overall development.',
    batches, amenities: has('montessori', 'indoor', 'outdoor', 'cctv', 'sleep', 'app', 'fire', 'transport'), photos: ['bayGarden', 'bayMural', 'bayClass', 'bayPlay'] },
  { slug: 'crossmaze-neeladri', name: 'Neeladri Nagar', area: 'Neeladri Nagar, Electronic City', tone: 'sky', size: '7,200 sq ft', capacity: '200 children', phone: '+91 97409 21508', pin: '560100', at: [12.8406478, 77.6470351],
    address: ['128, Gargeshwari, 13th Cross Road', 'Neeladri Nagar, Electronic City Phase 1', 'Bengaluru, Karnataka'],
    lead: 'Step into a magical world of learning, where spacious, beautifully designed classrooms, vibrant interiors, and thoughtfully planned play areas spark curiosity and imagination.',
    text: 'Carefully designed play zones offer exciting opportunities for physical activity, social development, and imaginative play.',
    batches, amenities: has('montessori', 'indoor', 'outdoor', 'cctv', 'sleep', 'app', 'fire', 'transport'), photos: ['neelGarden', 'neelTree', 'neelMountains', 'neelClass'] },
  { slug: 'crossmaze-ananth-nagar', name: 'Ananth Nagar', area: 'Ananth Nagar, Electronic City', tone: 'violet', confirmed: ['transport'] /* by the school, 2 January 2027 */, size: '3,000 sq ft', capacity: '144 children', phone: '+91 87225 70895', pin: '560100', at: [12.8360501, 77.6938421],
    address: ['Oleti Homes, 9th Cross Road', 'Ananth Nagar Phase 1, Kammasandra, Electronic City', 'Bengaluru, Karnataka'],
    lead: 'Step into a charming world crafted especially for children, where bright, airy classrooms, colourful surroundings, and thoughtfully curated spaces invite exploration and discovery.',
    text: 'Close to major offices and residential communities such as Concorde Epitome, Daadys Elixir, Prakruthi Solitaire, and Mahendra Aarna.',
    batches, amenities: has('montessori', 'indoor', 'cctv', 'sleep', 'app', 'fire', 'transport', 'pantry'), photos: ['ananthHall', 'ananthTree', 'ananthClass', 'ananthSlide'] },
];

export const testimonials = [
  ['Crossmaze is a perfect fit for our family, with great teachers and staff.', 'Sunakshi & Gautam', 'Parents of Shanaya', 'It’s a moment of pure ecstasy and satisfaction when you see your child growing in an environment which is caring, stimulating and feels right when you enter the door.'],
  ['Crossmaze has made my daughter more confident with colors, numbers, words and shapes & many more. In fact she started singing many rhymes, whatever she learns from her school.', 'Smruti & Satya', 'Parents of Divyanshi'],
  ['I see a lot of new things which my son has learnt in such a short span of time. I am impressed with the progress we have seen so far.', 'Preetham & Niranjan', 'Parents of Reyansh'],
  ['The caring and learning methods which they have adopted are so good, and he is happy and easily adjusted to the environment. He feels a homely atmosphere.', 'Salini & Sajeev', 'Parents of Kanishk S'],
  ['Whole staff and principal are good and very supportive. Kudos to the whole team. I am happy that my kid is part of this school.', 'Smitha & Suresha', 'Parents of Manaswin'],
];

export const faqs = [
  ['What age can my child join?', 'Children join the class that fits their age on 1 June: Play Group from 2 years, Nursery from 3, Junior KG from 4 and Senior KG from 5. Day care welcomes children from 2 to 8 years, with or without a Crossmaze class.'],
  ['Which curriculum do you follow?', 'A Montessori-based, thematic curriculum: our Foundational Development Program, which brings language, numbers, social skills and physical development together in every theme.'],
  ['Do children bring their own food?', 'Children bring a packed snack from home, and children in day care bring a packed lunch too.'],
  ['Can children from other schools join day care?', 'Day care is open to children from other schools, up to the age of 8. We collect them from the nearest drop point of their school bus.'],
  ['Can I see my child during the day?', 'The Crossmaze Care parents’ app keeps every parent updated on their child’s day, and day care parents can also watch live on CCTV.'],
  ['Do you provide transport?', 'Our in-house transport runs on set routes within a 5 km radius of each centre. Seats depend on availability, so please check with your nearest centre.'],
];

export const steps = [
  ['pencil', 'Send an enquiry', 'Fill in the enquiry form, call us or message us on WhatsApp.'],
  ['phone', 'We call you back', 'Our admissions team answers your questions and suggests the nearest centre.'],
  ['school', 'Visit the centre', 'Tour the classrooms and Montessori area, and meet the centre head and teachers.'],
  ['sparkles', 'Join Crossmaze', 'Choose the right program for your child and complete the admission at the centre.'],
];

export const contact = { email: 'admission@crossmaze.in', phone: '+91 72599 21508', legal: 'Crossmaze Education India Pvt. Ltd.' };
