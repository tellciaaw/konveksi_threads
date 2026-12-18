import { daysFromNow } from '../shared/utils/format';
import type {
  GarmentType,
  Offer,
  Production,
  Reply,
  Thread,
  User,
  VendorProfile,
} from '../types';
import { PRODUCTION_STAGES } from '../types';

// ---------------------------------------------------------------------------
// Data awal (mock). Semua waktu relatif terhadap "sekarang" agar selalu segar.
// ---------------------------------------------------------------------------

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export const USERS: User[] = [
  {
    id: 'u_rina',
    name: 'Rina Wulandari',
    handle: 'rinawul',
    role: 'client',
    verified: false,
    avatarColor: '#7E57C2',
    city: 'Bandung',
    bio: 'Ketua komunitas lari & suka kaos custom.',
  },
  {
    id: 'u_dimas',
    name: 'Dimas Pratama',
    handle: 'dimaspra',
    role: 'client',
    verified: false,
    avatarColor: '#EF6C00',
    city: 'Yogyakarta',
    bio: 'Ketua angkatan Teknik Industri.',
  },
  {
    id: 'u_sari',
    name: 'Sari Anggraeni',
    handle: 'sarianggi',
    role: 'client',
    verified: false,
    avatarColor: '#D81B60',
    city: 'Jakarta',
    bio: 'Event organizer.',
  },
  {
    id: 'u_bayu',
    name: 'Bayu Penjahit',
    handle: 'bayutailor',
    role: 'client',
    verified: false,
    avatarColor: '#546E7A',
    city: 'Solo',
    bio: 'Penjahit freelance 10 tahun. Senang berbagi tips bahan.',
  },
  {
    id: 'v_jaya',
    name: 'Konveksi Jaya Abadi',
    handle: 'jayaabadi',
    role: 'vendor',
    verified: true,
    avatarColor: '#00796B',
    city: 'Bandung',
    bio: 'Konveksi kaos, kemeja & hoodie. Min. order 24 pcs.',
  },
  {
    id: 'v_sablon',
    name: 'Sablon Kreatif Nusantara',
    handle: 'sablonkreatif',
    role: 'vendor',
    verified: true,
    avatarColor: '#1565C0',
    city: 'Jakarta',
    bio: 'Sablon plastisol, DTF, bordir komputer.',
  },
  {
    id: 'v_atelier',
    name: 'Atelier Jahit Nusantara',
    handle: 'ateliernusantara',
    role: 'vendor',
    verified: true,
    avatarColor: '#6D4C41',
    city: 'Bandung',
    bio: 'Spesialis kemeja PDH, jaket varsity, dan seragam kerja.',
  },
];

export const DEFAULT_USER_ID = 'u_rina';

const img = (text: string, color = 'E8F0FE') =>
  `https://placehold.co/800x600/${color}/101010/png?text=${encodeURIComponent(text)}`;

export const VENDOR_PROFILES: Record<string, VendorProfile> = {
  v_jaya: {
    userId: 'v_jaya',
    specialties: ['Kaos', 'Hoodie', 'Polo'],
    capabilities: ['Cotton Combed & Dryfit', 'Sablon Plastisol', 'Bordir Komputer', 'Gratis Sample 1 pcs'],
    minOrderQty: 24,
    leadTimeRangeDays: [10, 21],
    rating: 4.9,
    completedOrdersCount: 142,
    responseTimeLabel: '± 15 menit',
    portfolioImages: [
      img('Jaya Abadi - Kaos Dryfit', 'E3F6EF'),
      img('Jaya Abadi - Hoodie Fleece', 'EDE7F6'),
    ],
  },
  v_sablon: {
    userId: 'v_sablon',
    specialties: ['Kaos', 'Kemeja PDH', 'Polo'],
    capabilities: ['Sablon DTF Full Color', 'Plastisol High Density', 'Bordir Komputer', 'Packing Satuan'],
    minOrderQty: 24,
    leadTimeRangeDays: [7, 18],
    rating: 4.8,
    completedOrdersCount: 198,
    responseTimeLabel: '± 10 menit',
    portfolioImages: [
      img('Sablon Kreatif - DTF Event', 'E8F0FE'),
      img('Sablon Kreatif - Bordir PDH', 'FFF1DC'),
    ],
  },
  v_atelier: {
    userId: 'v_atelier',
    specialties: ['Kemeja PDH', 'Jaket', 'Polo'],
    capabilities: ['American & Japan Drill', 'Katun Toyobo', 'Jaket Varsity Wool/Kulit', 'Pattern Custom'],
    minOrderQty: 20,
    leadTimeRangeDays: [14, 28],
    rating: 4.9,
    completedOrdersCount: 87,
    responseTimeLabel: '± 25 menit',
    portfolioImages: [
      img('Atelier - Kemeja PDH', 'F5F5F5'),
      img('Atelier - Jaket Varsity', 'FDE7EF'),
    ],
  },
};

const user = (id: string): User => {
  const u = USERS.find((x) => x.id === id);
  if (!u) throw new Error(`User mock tidak ditemukan: ${id}`);
  return u;
};

let rc = 0;
const discussion = (
  threadId: string,
  authorId: string,
  body: string,
  h: number,
  likedBy: string[] = [],
): Reply => ({
  id: `r_seed_${++rc}`,
  threadId,
  author: user(authorId),
  kind: 'discussion',
  body,
  createdAt: hoursAgo(h),
  likedBy,
});

const offerReply = (
  threadId: string,
  vendorId: string,
  body: string,
  offer: Offer,
  h: number,
  likedBy: string[] = [],
): Reply => ({
  id: `r_seed_${++rc}`,
  threadId,
  author: user(vendorId),
  kind: 'offer',
  body,
  offer,
  createdAt: hoursAgo(h),
  likedBy,
});

function base(
  id: string,
  rfqCode: string,
  authorId: string,
  title: string,
  description: string,
  garmentType: GarmentType,
  qty: number,
  budget: number,
  deadlineDays: number,
  tags: string[],
  images: string[],
  createdHoursAgo: number,
): Thread {
  return {
    id,
    rfqCode,
    author: user(authorId),
    title,
    description,
    garmentType,
    qty,
    budget,
    deadline: daysFromNow(deadlineDays),
    tags,
    images,
    createdAt: hoursAgo(createdHoursAgo),
    status: 'Open',
    likedBy: [],
    replies: [],
  };
}

function buildThreads(): Thread[] {
  const t1 = base(
    't1',
    'RFQ-2026-001',
    'u_rina',
    'Kaos komunitas lari 120 pcs, dryfit atau cotton?',
    'Halo! Komunitas lari kami butuh kaos untuk event tahunan. Desain sudah ada (sablon 2 warna di dada + punggung). Ukuran S–XXL, dominan L. Bahan masih bingung, enakan dryfit atau cotton combed? Mohon saran dan penawaran dari vendor.',
    'Kaos',
    120,
    9_000_000,
    30,
    ['dryfit', 'komunitas', 'sablon'],
    [img('Mockup Kaos Lari - Depan'), img('Mockup Kaos Lari - Belakang', 'FFF1DC')],
    5,
  );
  t1.likedBy = ['u_dimas', 'u_sari'];
  t1.replies = [
    discussion(
      't1',
      'u_bayu',
      'Untuk lari outdoor saya sarankan dryfit microfiber. Lebih cepat kering dan tidak lengket. Kalau sablon, pakai plastisol atau DTF supaya tidak retak saat ditarik.',
      4,
      ['u_rina'],
    ),
    offerReply(
      't1',
      'v_jaya',
      'Kami bisa kerjakan dryfit microfiber + sablon plastisol 2 warna (depan & belakang). Sample fisik bisa dikirim sebelum produksi massal.',
      {
        estimatedPrice: 72_000,
        leadTimeDays: 21,
        productionNotes: 'Bahan dryfit 160gsm, jahit overdeck, sablon plastisol. Gratis sample 1 pcs.',
      },
      3,
      ['u_rina'],
    ),
    offerReply(
      't1',
      'v_sablon',
      'Siap bantu! Kami spesialis sablon. Bisa pakai DTF full color kalau desainnya berubah-ubah.',
      {
        estimatedPrice: 68_000,
        leadTimeDays: 18,
        productionNotes: 'Kaos dryfit polos dari supplier tetap kami, sablon DTF. Min. order 100 pcs.',
      },
      2,
    ),
    discussion('t1', 'u_sari', 'Pengalaman saya DTF lebih nyaman di kulit dibanding plastisol tebal. Minta swatch dulu ya.', 1),
  ];

  const t2 = base(
    't2',
    'RFQ-2026-002',
    'u_dimas',
    'Kemeja PDH himpunan mahasiswa, 45 pcs, bordir logo',
    'Butuh kemeja PDH warna navy untuk pengurus himpunan. Bordir logo di dada kiri dan nama di dada kanan. Mohon info bahan yang adem tapi tidak mudah kusut.',
    'Kemeja PDH',
    45,
    6_750_000,
    21,
    ['pdh', 'bordir', 'organisasi'],
    [img('Referensi Kemeja PDH Navy', 'E3F6EF')],
    9,
  );
  t2.likedBy = ['u_rina'];
  t2.replies = [
    discussion(
      't2',
      'u_bayu',
      'Coba katun toyobo atau drill premium. Hindari katun murni tanpa campuran kalau tidak mau sering disetrika.',
      8,
    ),
    offerReply(
      't2',
      'v_sablon',
      'Bordir komputer logo + nama kami kerjakan sendiri, kualitas rapat dan tidak berbulu.',
      {
        estimatedPrice: 145_000,
        leadTimeDays: 24,
        productionNotes: 'Bahan toyobo, bordir 2 titik, kancing standar. Revisi tata letak 1x gratis.',
      },
      6,
    ),
  ];

  const t3 = base(
    't3',
    'RFQ-2026-003',
    'u_rina',
    'Hoodie custom bordir tim startup, 30 pcs',
    'Hoodie fleece hitam dengan bordir logo kecil di dada dan sablon besar di punggung. Dibutuhkan sebelum acara townhall.',
    'Hoodie',
    30,
    5_400_000,
    20,
    ['hoodie', 'bordir', 'startup'],
    [img('Mockup Hoodie Hitam', 'EDE7F6')],
    96,
  );
  t3.likedBy = ['u_dimas'];
  const t3Offer = offerReply(
    't3',
    'v_jaya',
    'Hoodie fleece 280gsm, bordir dada + sablon DTF punggung. Kami kerjakan sesuai file desain Anda.',
    {
      estimatedPrice: 165_000,
      leadTimeDays: 14,
      productionNotes: 'Fleece cotton 280gsm, rib premium, kantong kanguru. Termasuk packing satuan.',
    },
    90,
  );
  t3.replies = [
    discussion('t3', 'u_bayu', 'Fleece 280gsm sudah pas untuk iklim Indonesia. Jangan terlalu tebal.', 94),
    t3Offer,
  ];
  const started = hoursAgo(72);
  const production3: Production = {
    vendor: user('v_jaya'),
    replyId: t3Offer.id,
    agreedPricePerPiece: 165_000,
    leadTimeDays: 14,
    stageIndex: 1,
    startedAt: started,
    updates: [
      {
        id: 'pu_seed_1',
        stage: PRODUCTION_STAGES[0],
        note: 'Deal disepakati. File desain final diterima dan disetujui klien.',
        createdAt: started,
      },
      {
        id: 'pu_seed_2',
        stage: PRODUCTION_STAGES[1],
        note: 'Kain fleece sudah datang, mulai pemotongan pola ukuran S–XL.',
        createdAt: hoursAgo(20),
      },
    ],
  };
  t3.production = production3;
  t3.status = 'In Progress';

  const t4 = base(
    't4',
    'RFQ-2026-004',
    'u_dimas',
    'Jaket varsity angkatan 2022, 24 pcs',
    'Jaket varsity bahan wol di body dan kulit sintetis di lengan. Ada patch bordir dan nama di punggung. Adakah vendor yang pernah buat?',
    'Jaket',
    24,
    7_200_000,
    45,
    ['varsity', 'patch', 'angkatan'],
    [],
    14,
  );
  t4.replies = [
    discussion('t4', 'u_sari', 'Coba tanya vendor yang punya mesin patch bordir sendiri biar tidak bolak-balik.', 12),
  ];

  const t5 = base(
    't5',
    'RFQ-2026-005',
    'u_sari',
    'Kaos panitia konser 200 pcs, sablon DTF',
    'Kaos hitam untuk panitia dan volunteer. Sablon DTF full color di dada dan punggung.',
    'Kaos',
    200,
    13_000_000,
    -3,
    ['panitia', 'dtf', 'event'],
    [img('Mockup Kaos Panitia', 'FDE7EF')],
    24 * 20,
  );
  const t5Offer = offerReply(
    't5',
    'v_sablon',
    'Siap produksi 200 pcs dengan DTF. Kami jamin warna konsisten.',
    {
      estimatedPrice: 62_000,
      leadTimeDays: 12,
      productionNotes: 'Cotton combed 24s hitam, DTF full color, packing per ukuran.',
    },
    24 * 19,
  );
  t5.replies = [t5Offer];
  t5.status = 'Completed';
  t5.production = {
    vendor: user('v_sablon'),
    replyId: t5Offer.id,
    agreedPricePerPiece: 62_000,
    leadTimeDays: 12,
    stageIndex: 4,
    startedAt: hoursAgo(24 * 18),
    updates: PRODUCTION_STAGES.map((stage, i) => ({
      id: `pu_seed_t5_${i}`,
      stage,
      note:
        i === 4
          ? 'Pesanan selesai dan sudah dikirim ke lokasi event.'
          : `Tahap ${stage} selesai tepat waktu.`,
      createdAt: hoursAgo(24 * (18 - i * 3)),
    })),
  };

  const t6 = base(
    't6',
    'RFQ-2026-006',
    'u_sari',
    'Polo seragam kantor 60 pcs, logo bordir kecil',
    'Polo lacoste warna abu-abu dengan logo bordir di dada kiri. Ukuran campur pria & wanita.',
    'Polo',
    60,
    5_100_000,
    28,
    ['polo', 'seragam', 'kantor'],
    [img('Referensi Polo Abu', 'ECEFF1')],
    30,
  );
  t6.replies = [];

  return [t1, t2, t3, t4, t5, t6];
}

export const createInitialThreads = (): Thread[] => buildThreads();
