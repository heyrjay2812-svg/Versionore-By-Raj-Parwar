import type { LibraryVideoItem } from '../types/media';

export interface CinemaMovieItem extends LibraryVideoItem {
  synopsis: string;
  tagline: string;
  coverArtUrl: string;
  backdropUrl: string;
  releaseYear: number;
  contentRating: string;
  genres: string[];
  director: string;
  cast: string[];
  audioTag: string;
  videoTag: string;
  containerTag: string;
  channelsTag: string;
  codecTag: string;
  isDemoMovie: boolean;
}

/**
 * Curated reference cinema blockbuster movies with high-resolution cover art,
 * cinematic backdrops, comprehensive synopses, and real media tags.
 */
export const CINEMA_MOVIE_CATALOG: CinemaMovieItem[] = [
  {
    id: 'movie-oppenheimer-2023',
    title: 'Oppenheimer (2023)',
    folderName: '4K Ultra HD Cinema',
    mimeType: 'video/x-matroska',
    sizeBytes: 18450000000, // 18.45 GB
    durationSec: 10820, // 3h 00m 20s
    dateAddedMs: Date.now() - 86400000 * 5,
    width: 3840,
    height: 2160,
    thumbnailDataUrl: null,
    isFavorite: true,
    lastPositionSec: 1420,
    lastPlayedMs: Date.now() - 3600000 * 2,
    tagline: 'The world forever changes.',
    synopsis:
      'The gripping biographical epic chronicles the life of theoretical physicist J. Robert Oppenheimer, director of the Los Alamos Laboratory during the Manhattan Project. As the Allied powers race against Nazi Germany to harness nuclear fission, Oppenheimer orchestrates the secretive Trinity detonation in the New Mexico desert. Following the catastrophic bombings of Hiroshima and Nagasaki, Oppenheimer grapples with the terrifying moral reckoning of weaponized quantum physics, political betrayal during the Red Scare, and the looming threat of global thermonuclear annihilation.',
    coverArtUrl:
      'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop', // Dramatic amber fire silhouette
    backdropUrl:
      'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1600&auto=format&fit=crop',
    releaseYear: 2023,
    contentRating: 'R',
    genres: ['Biography', 'Drama', 'History', 'Sci-Fi'],
    director: 'Christopher Nolan',
    cast: [
      'Cillian Murphy (J. Robert Oppenheimer)',
      'Emily Blunt (Katherine Oppenheimer)',
      'Matt Damon (Leslie Groves)',
      'Robert Downey Jr. (Lewis Strauss)',
      'Florence Pugh (Jean Tatlock)',
    ],
    audioTag: 'Dolby Atmos',
    videoTag: 'Dolby Vision',
    containerTag: 'MKV',
    channelsTag: '7.1.4',
    codecTag: 'HEVC / H.265',
    isDemoMovie: true,
  },
  {
    id: 'movie-interstellar-2014',
    title: 'Interstellar (2014)',
    folderName: 'IMAX Master Library',
    mimeType: 'video/x-matroska',
    sizeBytes: 22800000000, // 22.8 GB
    durationSec: 10140, // 2h 49m
    dateAddedMs: Date.now() - 86400000 * 12,
    width: 3840,
    height: 2160,
    thumbnailDataUrl: null,
    isFavorite: true,
    lastPositionSec: 0,
    lastPlayedMs: 0,
    tagline: 'Mankind was born on Earth. It was never meant to die here.',
    synopsis:
      'In a dust-ravaged 21st-century Earth plagued by agricultural blight and starvation, former NASA test pilot Joseph Cooper lives as a corn farmer with his family. When gravitational anomalies lead Cooper and his daughter Murph to a classified underground NASA research bunker, Professor Brand reveals a desperate plan: a wormhole has opened near Saturn, providing a gateway to habitable exoplanets in a distant galaxy. Piloting the Endurance with researchers Brand, Doyle, and Romilly, Cooper embarks on an odyssey across cosmic event horizons and relativistic time dilation near the supermassive black hole Gargantua.',
    coverArtUrl:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop', // Cosmic blue orbit
    backdropUrl:
      'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=1600&auto=format&fit=crop',
    releaseYear: 2014,
    contentRating: 'PG-13',
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    director: 'Christopher Nolan',
    cast: [
      'Matthew McConaughey (Cooper)',
      'Anne Hathaway (Amelia Brand)',
      'Jessica Chastain (Murphy Cooper)',
      'Michael Caine (Professor Brand)',
      'Matt Damon (Dr. Mann)',
    ],
    audioTag: 'DTS:X',
    videoTag: 'IMAX Enhanced',
    containerTag: 'MKV',
    channelsTag: '5.1 ch',
    codecTag: 'HEVC / H.265',
    isDemoMovie: true,
  },
  {
    id: 'movie-dune-part-two-2024',
    title: 'Dune: Part Two (2024)',
    folderName: '4K Ultra HD Cinema',
    mimeType: 'video/x-matroska',
    sizeBytes: 24100000000, // 24.1 GB
    durationSec: 9960, // 2h 46m
    dateAddedMs: Date.now() - 86400000 * 2,
    width: 3840,
    height: 2160,
    thumbnailDataUrl: null,
    isFavorite: true,
    lastPositionSec: 420,
    lastPlayedMs: Date.now() - 3600000 * 8,
    tagline: 'Long live the fighters.',
    synopsis:
      'Paul Atreides unites with Chani and the Fremen of Arrakis to seek retribution against House Harkonnen and Emperor Shaddam IV for orchestrating the annihilation of his family. Deep in the treacherous Southern Deserts, Paul masters the Fremen ways, riding colossal sandworms and becoming the messianic figure known as Muad’Dib. As the ruthless Harkonnen heir Feyd-Rautha is unleashed to quash the spice rebellion, Paul is haunted by terrifying clairvoyant visions of a holy war spreading across the known universe in his name.',
    coverArtUrl:
      'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?q=80&w=800&auto=format&fit=crop', // Golden desert dunes
    backdropUrl:
      'https://images.unsplash.com/photo-1547234935-80c7145ec969?q=80&w=1600&auto=format&fit=crop',
    releaseYear: 2024,
    contentRating: 'PG-13',
    genres: ['Sci-Fi', 'Action', 'Adventure'],
    director: 'Denis Villeneuve',
    cast: [
      'Timothée Chalamet (Paul Atreides)',
      'Zendaya (Chani)',
      'Rebecca Ferguson (Lady Jessica)',
      'Javier Bardem (Stilgar)',
      'Austin Butler (Feyd-Rautha Harkonnen)',
      'Florence Pugh (Princess Irulan)',
    ],
    audioTag: 'Dolby Atmos',
    videoTag: 'Dolby Vision',
    containerTag: 'MKV',
    channelsTag: '7.1.4',
    codecTag: 'AV1',
    isDemoMovie: true,
  },
  {
    id: 'movie-blade-runner-2049',
    title: 'Blade Runner 2049 (2017)',
    folderName: 'HDR10 Reference Cinema',
    mimeType: 'video/mp4',
    sizeBytes: 19800000000, // 19.8 GB
    durationSec: 9840, // 2h 44m
    dateAddedMs: Date.now() - 86400000 * 20,
    width: 3840,
    height: 2160,
    thumbnailDataUrl: null,
    isFavorite: false,
    lastPositionSec: 0,
    lastPlayedMs: 0,
    tagline: 'The key to the future is finally unearthed.',
    synopsis:
      'Thirty years after the events of the original 1982 film, KD6-3.7 (Officer K) operates as a Nexus-9 replicant blade runner for the Los Angeles Police Department, hunting down rogue older-generation models. When K discovers a buried chest on a protein farm containing the skeletal remains of a female replicant who miraculously died during childbirth, LAPD Lieutenant Joshi orders all evidence wiped to prevent a catastrophic human-replicant war. K follows a trail of clues that leads him to former LAPD blade runner Rick Deckard, secluded in the irradiated radioactive ruins of Las Vegas.',
    coverArtUrl:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800&auto=format&fit=crop', // Neon Cyberpunk rain
    backdropUrl:
      'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=1600&auto=format&fit=crop',
    releaseYear: 2017,
    contentRating: 'R',
    genres: ['Neo-Noir', 'Sci-Fi', 'Mystery'],
    director: 'Denis Villeneuve',
    cast: [
      'Ryan Gosling (Officer K)',
      'Harrison Ford (Rick Deckard)',
      'Ana de Armas (Joi)',
      'Sylvia Hoeks (Luv)',
      'Robin Wright (Lt. Joshi)',
      'Dave Bautista (Sapper Morton)',
    ],
    audioTag: 'Dolby Atmos',
    videoTag: 'HDR10+',
    containerTag: 'MP4',
    channelsTag: '5.1 ch',
    codecTag: 'HEVC / H.265',
    isDemoMovie: true,
  },
  {
    id: 'movie-cyberpunk-neon-genesis',
    title: 'Cyberpunk: Neon Genesis (Collector Cut)',
    folderName: 'Anime Master Cinema',
    mimeType: 'video/x-matroska',
    sizeBytes: 12500000000, // 12.5 GB
    durationSec: 7200, // 2h 00m
    dateAddedMs: Date.now() - 86400000 * 30,
    width: 3840,
    height: 2160,
    thumbnailDataUrl: null,
    isFavorite: true,
    lastPositionSec: 3600,
    lastPlayedMs: Date.now() - 86400000,
    tagline: 'High tech. Low life. Maximum cinema.',
    synopsis:
      'In a towering vertical megacity where neural implants and synthetic chrome have completely replaced organic anatomy, an outcast netrunner intercepts a military quantum datashard. Pursued by cyber-enhanced corporate assassins and rogue rogue android battalions, they must navigate the neon-drenched subterranean underbelly to broadcast the encrypted truth before a citywide memory purge is initiated.',
    coverArtUrl:
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800&auto=format&fit=crop', // Radiant purple/blue anime vibe
    backdropUrl:
      'https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=1600&auto=format&fit=crop',
    releaseYear: 2024,
    contentRating: 'TV-MA',
    genres: ['Anime', 'Cyberpunk', 'Action', 'Thriller'],
    director: 'Shinichiro Watanabe',
    cast: [
      'Kensho Ono (Ren)',
      'Megumi Ogata (Vector)',
      'Kenjiro Tsuda (Kuro)',
      'Maaya Sakamoto (Lyra)',
    ],
    audioTag: 'DTS Surround',
    videoTag: '4K UHD',
    containerTag: 'MKV',
    channelsTag: '5.1 ch',
    codecTag: 'AVC / H.264',
    isDemoMovie: true,
  },
];
