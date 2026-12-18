import type { User } from './common';

export const GARMENT_TYPES = [
  'Kaos',
  'Kemeja PDH',
  'Jaket',
  'Hoodie',
  'Polo',
  'Lainnya',
] as const;
export type GarmentType = (typeof GARMENT_TYPES)[number];

export type ThreadStatus = 'Open' | 'In Progress' | 'Completed';

export const PRODUCTION_STAGES = [
  'Desain Fix',
  'Potong Bahan',
  'Jahit/Sablon',
  'Quality Control',
  'Selesai',
] as const;
export type ProductionStage = (typeof PRODUCTION_STAGES)[number];

export type ReplyKind = 'discussion' | 'offer';

export interface Offer {
  /** Estimasi harga per pcs (rupiah). */
  estimatedPrice: number;
  /** Estimasi waktu pengerjaan (hari). */
  leadTimeDays: number;
  /** Catatan produksi (bahan, teknik sablon, minimal order, dll). */
  productionNotes: string;
}

export interface Reply {
  id: string;
  threadId: string;
  author: User;
  kind: ReplyKind;
  body: string;
  offer?: Offer;
  createdAt: string; // ISO
  likedBy: string[];
}

export interface ProductionUpdate {
  id: string;
  stage: ProductionStage;
  note: string;
  createdAt: string; // ISO
}

export interface Production {
  vendor: User;
  /** Balasan penawaran yang dipilih. */
  replyId: string;
  agreedPricePerPiece: number;
  leadTimeDays: number;
  /** Indeks tahap saat ini pada PRODUCTION_STAGES (0..4). 4 = Selesai. */
  stageIndex: number;
  startedAt: string; // ISO
  updates: ProductionUpdate[];
}

export interface Thread {
  id: string;
  rfqCode: string;
  author: User;
  title: string;
  description: string;
  garmentType: GarmentType;
  qty: number;
  /** Estimasi budget total (rupiah). */
  budget: number;
  /** Tenggat, format YYYY-MM-DD. */
  deadline: string;
  tags: string[];
  /** URI gambar referensi (lokal dari image-picker atau URL). */
  images: string[];
  createdAt: string; // ISO
  status: ThreadStatus;
  likedBy: string[];
  replies: Reply[];
  production?: Production;
}

export interface NewThreadInput {
  title: string;
  description: string;
  garmentType: GarmentType;
  qty: number;
  budget: number;
  deadline: string;
  tags: string[];
  images: string[];
}

export interface NewReplyInput {
  kind: ReplyKind;
  body: string;
  offer?: Offer;
}
