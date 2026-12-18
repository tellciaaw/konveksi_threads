export type UserRole = 'client' | 'vendor';

export interface User {
  id: string;
  name: string;
  handle: string;
  role: UserRole;
  /** Vendor yang sudah diverifikasi menampilkan badge terverifikasi. */
  verified: boolean;
  avatarColor: string;
  city: string;
  bio?: string;
}

export type AttachmentKind = 'image' | 'design' | 'document';

export interface Attachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  uri: string;
  mimeType: string;
  sizeBytes?: number;
}
