// Realistic fallback data matching exact ASP.NET Core DTO shapes
// Used whenever the backend API is offline or during preview testing.

export const MOCK_GENRES = [
  { id: 1, name: 'Action', slug: 'action' },
  { id: 2, name: 'Adventure', slug: 'adventure' },
  { id: 3, name: 'Comedy', slug: 'comedy' },
  { id: 4, name: 'Fantasy', slug: 'fantasy' },
  { id: 5, name: 'Manhwa', slug: 'manhwa' },
  { id: 6, name: 'Mystery', slug: 'mystery' },
  { id: 7, name: 'Romance', slug: 'romance' },
  { id: 8, name: 'Sci-Fi', slug: 'sci-fi' },
  { id: 9, name: 'Slice of Life', slug: 'slice-of-life' },
]

export const MOCK_MANGAS = [
  {
    id: 1,
    title: 'Blade of Shadows',
    slug: 'blade-of-shadows',
    coverImageUrl: 'https://picsum.photos/seed/blade-shadows/400/600',
    description:
      'In a world where shadows are alive, a lone swordsman named Kei wields a cursed blade that devours darkness. As an ancient evil stirs beneath the empire, Kei must master his weapon before it consumes him entirely.',
    author: 'Hiroshi Tanaka',
    artist: 'Yuki Sato',
    status: 'Ongoing',
    releaseYear: 2021,
    genres: ['action', 'fantasy', 'adventure'],
    genreDtos: [
      { id: 1, name: 'Action', slug: 'action' },
      { id: 4, name: 'Fantasy', slug: 'fantasy' },
      { id: 2, name: 'Adventure', slug: 'adventure' },
    ],
    followerCount: 14200,
    likeCount: 9800,
    latestChapterNumber: 3,
    latestChapterAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    chapterCount: 3,
    chapters: [
      { id: 1, number: 1, title: 'The Cursed Blade', publishedAt: new Date(Date.now() - 14 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 2, number: 2, title: 'First Blood', publishedAt: new Date(Date.now() - 7 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 3, number: 3, title: 'City of Ash', publishedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), pageCount: 5 },
    ],
  },
  {
    id: 2,
    title: 'Starfall Academy',
    slug: 'starfall-academy',
    coverImageUrl: 'https://picsum.photos/seed/starfall/400/600',
    description:
      'Seventeen-year-old Nova enrolls in an elite space academy where cadets pilot giant mechs and study cosmic magic. A shadow organization lurks behind the scenes, and Nova may be their next target.',
    author: 'Mei Lin',
    artist: 'Akira Yoshida',
    status: 'Ongoing',
    releaseYear: 2022,
    genres: ['sci-fi', 'action', 'adventure', 'manhwa'],
    genreDtos: [
      { id: 8, name: 'Sci-Fi', slug: 'sci-fi' },
      { id: 1, name: 'Action', slug: 'action' },
      { id: 5, name: 'Manhwa', slug: 'manhwa' },
    ],
    followerCount: 22100,
    likeCount: 16400,
    latestChapterNumber: 4,
    latestChapterAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    chapterCount: 4,
    chapters: [
      { id: 4, number: 1, title: 'Enrollment Day', publishedAt: new Date(Date.now() - 21 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 5, number: 2, title: 'First Mission', publishedAt: new Date(Date.now() - 14 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 6, number: 3, title: 'Hidden Truths', publishedAt: new Date(Date.now() - 7 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 7, number: 4, title: 'Battle Station', publishedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(), pageCount: 5 },
    ],
  },
  {
    id: 3,
    title: 'Café au Lait',
    slug: 'cafe-au-lait',
    coverImageUrl: 'https://picsum.photos/seed/cafe-lait/400/600',
    description:
      'Haru runs a tiny café in the backstreets of Kyoto, brewing aromatic siphon coffee and solving neighbourhood dilemmas one cup at a time. A warm slice-of-life about community and slow mornings.',
    author: 'Sakura Hana',
    artist: 'Sakura Hana',
    status: 'Completed',
    releaseYear: 2020,
    genres: ['slice-of-life', 'romance', 'comedy'],
    genreDtos: [
      { id: 9, name: 'Slice of Life', slug: 'slice-of-life' },
      { id: 7, name: 'Romance', slug: 'romance' },
      { id: 3, name: 'Comedy', slug: 'comedy' },
    ],
    followerCount: 18900,
    likeCount: 14200,
    latestChapterNumber: 5,
    latestChapterAt: new Date(Date.now() - 30 * 86400 * 1000).toISOString(),
    chapterCount: 5,
    chapters: [
      { id: 8, number: 1, title: 'Opening Day', publishedAt: new Date(Date.now() - 60 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 9, number: 2, title: 'The Regular', publishedAt: new Date(Date.now() - 50 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 10, number: 3, title: 'Rainy Thursday', publishedAt: new Date(Date.now() - 40 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 11, number: 4, title: 'Last Cup', publishedAt: new Date(Date.now() - 35 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 12, number: 5, title: 'New Beginnings', publishedAt: new Date(Date.now() - 30 * 86400 * 1000).toISOString(), pageCount: 4 },
    ],
  },
  {
    id: 4,
    title: "Demon's Hollow",
    slug: 'demons-hollow',
    coverImageUrl: 'https://picsum.photos/seed/demon-hollow/400/600',
    description:
      'A skilled demon hunter and the high-ranking demon she was dispatched to slay become bound by an unbreakable curse. Cooperation is mandatory if either wishes to survive the season.',
    author: 'Ryo Matsuda',
    artist: 'Kenta Fujiwara',
    status: 'Ongoing',
    releaseYear: 2023,
    genres: ['action', 'fantasy', 'romance'],
    genreDtos: [
      { id: 1, name: 'Action', slug: 'action' },
      { id: 4, name: 'Fantasy', slug: 'fantasy' },
      { id: 7, name: 'Romance', slug: 'romance' },
    ],
    followerCount: 31000,
    likeCount: 24500,
    latestChapterNumber: 3,
    latestChapterAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    chapterCount: 3,
    chapters: [
      { id: 13, number: 1, title: 'Unlikely Partners', publishedAt: new Date(Date.now() - 20 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 14, number: 2, title: 'The Binding Curse', publishedAt: new Date(Date.now() - 10 * 86400 * 1000).toISOString(), pageCount: 5 },
      { id: 15, number: 3, title: 'Into the Hollow', publishedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(), pageCount: 5 },
    ],
  },
  {
    id: 5,
    title: 'Quantum Drift',
    slug: 'quantum-drift',
    coverImageUrl: 'https://picsum.photos/seed/quantum-drift/400/600',
    description:
      'When physicist Ren accidentally tears a rift into a parallel universe, he discovers an alternate Earth ruled by rogue synthetic minds. A battle for cross-dimensional survival ensues.',
    author: 'Tatsuya Noda',
    artist: 'Haruki Sone',
    status: 'Hiatus',
    releaseYear: 2019,
    genres: ['sci-fi', 'action', 'mystery'],
    genreDtos: [
      { id: 8, name: 'Sci-Fi', slug: 'sci-fi' },
      { id: 1, name: 'Action', slug: 'action' },
      { id: 6, name: 'Mystery', slug: 'mystery' },
    ],
    followerCount: 9400,
    likeCount: 6800,
    latestChapterNumber: 4,
    latestChapterAt: new Date(Date.now() - 90 * 86400 * 1000).toISOString(),
    chapterCount: 4,
    chapters: [
      { id: 16, number: 1, title: 'Zero Point', publishedAt: new Date(Date.now() - 120 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 17, number: 2, title: 'The Other Side', publishedAt: new Date(Date.now() - 110 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 18, number: 3, title: 'Resistance', publishedAt: new Date(Date.now() - 100 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 19, number: 4, title: 'Parallel Lives', publishedAt: new Date(Date.now() - 90 * 86400 * 1000).toISOString(), pageCount: 4 },
    ],
  },
  {
    id: 6,
    title: 'The Laughing Village',
    slug: 'the-laughing-village',
    coverImageUrl: 'https://picsum.photos/seed/laughing-village/400/600',
    description:
      "A chaotic comedy set in the world's most peculiar village, where every resident harbors a secret and the mayor is an undercover shinobi. Absurd humor and heartfelt small-town warmth.",
    author: 'Tomoko Imai',
    artist: 'Tomoko Imai',
    status: 'Completed',
    releaseYear: 2018,
    genres: ['comedy', 'slice-of-life'],
    genreDtos: [
      { id: 3, name: 'Comedy', slug: 'comedy' },
      { id: 9, name: 'Slice of Life', slug: 'slice-of-life' },
    ],
    followerCount: 12800,
    likeCount: 9200,
    latestChapterNumber: 4,
    latestChapterAt: new Date(Date.now() - 180 * 86400 * 1000).toISOString(),
    chapterCount: 4,
    chapters: [
      { id: 20, number: 1, title: 'Welcome to Weirdtown', publishedAt: new Date(Date.now() - 210 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 21, number: 2, title: "The Mayor's Secret", publishedAt: new Date(Date.now() - 200 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 22, number: 3, title: 'Festival Chaos', publishedAt: new Date(Date.now() - 190 * 86400 * 1000).toISOString(), pageCount: 4 },
      { id: 23, number: 4, title: 'Goodbye for Now', publishedAt: new Date(Date.now() - 180 * 86400 * 1000).toISOString(), pageCount: 4 },
    ],
  },
]

export function getMockChapter(slug, number) {
  const manga = MOCK_MANGAS.find((m) => m.slug === slug) || MOCK_MANGAS[0]
  const num = Number(number)
  const chIndex = manga.chapters.findIndex((c) => c.number === num)
  const ch = chIndex >= 0 ? manga.chapters[chIndex] : manga.chapters[0]

  const prev = chIndex > 0 ? manga.chapters[chIndex - 1].number : null
  const next = chIndex < manga.chapters.length - 1 ? manga.chapters[chIndex + 1].number : null

  // Generate 5 high quality sample manga page plates with text overlay for reading test
  const pages = Array.from({ length: 5 }, (_, i) => ({
    id: (ch.id || 1) * 100 + i + 1,
    pageNumber: i + 1,
    imageUrl: `https://picsum.photos/seed/ink-${slug}-${ch.number}-${i + 1}/800/1200`,
  }))

  return {
    id: ch.id || 1,
    mangaId: manga.id,
    mangaTitle: manga.title,
    mangaSlug: manga.slug,
    number: ch.number,
    title: ch.title,
    publishedAt: ch.publishedAt,
    pages,
    previousNumber: prev,
    nextNumber: next,
  }
}

