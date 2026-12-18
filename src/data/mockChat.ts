import type { ChatMessage, Conversation, UserBlockRecord } from '../types';

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

export interface InitialChatSeed {
  conversations: Conversation[];
  messagesByConversation: Record<string, ChatMessage[]>;
  blocks: UserBlockRecord[];
}

export function createInitialChatSeed(): InitialChatSeed {
  const m1: ChatMessage = {
    id: 'msg_seed_1',
    conversationId: 'conv_v1',
    senderId: 'u_rina',
    kind: 'attachment',
    body: 'Halo tim Jaya Abadi, ini file desain hoodie final dan size chart untuk RFQ-2026-003.',
    attachments: [
      {
        id: 'att_seed_1',
        kind: 'image',
        name: 'mockup-hoodie-final.png',
        uri: 'https://placehold.co/800x600/EDE7F6/101010/png?text=Mockup%20Hoodie%20Final',
        mimeType: 'image/png',
        sizeBytes: 420_000,
      },
      {
        id: 'att_seed_2',
        kind: 'document',
        name: 'size-chart-startup-30pcs.pdf',
        uri: 'https://example.com/docs/size-chart-startup-30pcs.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 185_000,
      },
    ],
    status: 'read',
    readBy: ['u_rina', 'v_jaya'],
    createdAt: minsAgo(180),
  };

  const m2: ChatMessage = {
    id: 'msg_seed_2',
    conversationId: 'conv_v1',
    senderId: 'v_jaya',
    kind: 'text',
    body: 'File desain dan size chart sudah kami terima. Bahan fleece 280gsm sedang proses potong pola hari ini ya kak.',
    attachments: [],
    status: 'read',
    readBy: ['u_rina', 'v_jaya'],
    createdAt: minsAgo(95),
  };

  const m3: ChatMessage = {
    id: 'msg_seed_3',
    conversationId: 'conv_v2',
    senderId: 'v_sablon',
    kind: 'text',
    body: 'Halo Kak Rina, untuk kaos lari 120 pcs (RFQ-2026-001) kami sudah siapkan sample swatch dryfit + cetak DTF kalau mau dicek.',
    attachments: [],
    status: 'sent',
    readBy: ['v_sablon'],
    createdAt: minsAgo(42),
  };

  const m4: ChatMessage = {
    id: 'msg_seed_4',
    conversationId: 'conv_v3',
    senderId: 'u_dimas',
    kind: 'text',
    body: 'Kak, apakah bordir PDH himpunan 45 pcs sudah termasuk nama di dada kanan?',
    attachments: [],
    status: 'read',
    readBy: ['u_dimas', 'v_sablon'],
    createdAt: minsAgo(240),
  };

  const p1: ChatMessage = {
    id: 'msg_seed_p1',
    conversationId: 'conv_p1',
    senderId: 'u_bayu',
    kind: 'thread_share',
    body: 'Rina, untuk utas kaos lari ini aku rekomendasiin dryfit 160gsm biar adem saat pace tinggi.',
    attachments: [],
    threadShare: {
      threadId: 't1',
      rfqCode: 'RFQ-2026-001',
      title: 'Kaos komunitas lari 120 pcs, dryfit atau cotton?',
      garmentType: 'Kaos',
      qty: 120,
      budget: 9_000_000,
      status: 'Open',
      deepLink: 'threadkonveksi://thread/t1',
    },
    status: 'read',
    readBy: ['u_bayu', 'u_rina'],
    createdAt: minsAgo(130),
  };

  const p2: ChatMessage = {
    id: 'msg_seed_p2',
    conversationId: 'conv_p1',
    senderId: 'u_rina',
    kind: 'text',
    body: 'Siap Mas Bayu! Berarti tinggal pilih antara sablon plastisol atau DTF ya.',
    attachments: [],
    replyTo: {
      messageId: p1.id,
      senderId: 'u_bayu',
      senderName: 'Bayu Penjahit',
      excerpt: 'Rina, untuk utas kaos lari ini aku rekomendasiin dryfit 160gsm...',
    },
    status: 'read',
    readBy: ['u_bayu', 'u_rina'],
    createdAt: minsAgo(115),
  };

  const pSecret: ChatMessage = {
    id: 'msg_seed_psecret',
    conversationId: 'conv_p2',
    senderId: 'u_dimas',
    kind: 'text',
    body: 'Sari, list ukuran jaket angkatan sudah terkumpul 24 anak.',
    attachments: [],
    status: 'sent',
    readBy: ['u_dimas'],
    createdAt: minsAgo(300),
  };

  const g1: ChatMessage = {
    id: 'msg_seed_g1',
    conversationId: 'conv_g1',
    senderId: 'u_rina',
    kind: 'thread_share',
    body: 'Teman-teman panitia, tolong cek dua penawaran vendor di utas kaos lari ya sebelum kita kunci deal.',
    attachments: [],
    threadShare: {
      threadId: 't1',
      rfqCode: 'RFQ-2026-001',
      title: 'Kaos komunitas lari 120 pcs, dryfit atau cotton?',
      garmentType: 'Kaos',
      qty: 120,
      budget: 9_000_000,
      status: 'Open',
      deepLink: 'threadkonveksi://thread/t1',
    },
    status: 'read',
    readBy: ['u_rina', 'u_sari', 'u_bayu'],
    createdAt: minsAgo(65),
  };

  const g2: ChatMessage = {
    id: 'msg_seed_g2',
    conversationId: 'conv_g1',
    senderId: 'u_sari',
    kind: 'text',
    body: 'Aku condong ke Sablon Kreatif Nusantara kalau desain warna gradasi banyak, tapi minta swatch dulu oke banget.',
    attachments: [],
    replyTo: {
      messageId: g1.id,
      senderId: 'u_rina',
      senderName: 'Rina Wulandari',
      excerpt: 'Teman-teman panitia, tolong cek dua penawaran vendor di utas kaos lari...',
    },
    status: 'sent',
    readBy: ['u_sari'],
    createdAt: minsAgo(25),
  };

  const conversations: Conversation[] = [
    {
      id: 'conv_v1',
      scope: 'vendor_direct',
      participantIds: ['u_rina', 'v_jaya'],
      adminIds: [],
      createdBy: 'u_rina',
      vendorId: 'v_jaya',
      clientId: 'u_rina',
      orderContext: {
        threadId: 't3',
        rfqCode: 'RFQ-2026-003',
        threadTitle: 'Hoodie custom bordir tim startup, 30 pcs',
        garmentType: 'Hoodie',
        qty: 30,
        threadStatus: 'In Progress',
        offerStatus: 'deal',
        quotedPricePerPiece: 165_000,
        leadTimeDays: 14,
      },
      typingUserIds: [],
      participantSettings: {
        u_rina: { userId: 'u_rina', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(90) },
        v_jaya: { userId: 'v_jaya', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(95) },
      },
      lastMessage: m2,
      createdAt: minsAgo(200),
      updatedAt: m2.createdAt,
    },
    {
      id: 'conv_v2',
      scope: 'vendor_direct',
      participantIds: ['u_rina', 'v_sablon'],
      adminIds: [],
      createdBy: 'u_rina',
      vendorId: 'v_sablon',
      clientId: 'u_rina',
      orderContext: {
        threadId: 't1',
        rfqCode: 'RFQ-2026-001',
        threadTitle: 'Kaos komunitas lari 120 pcs, dryfit atau cotton?',
        garmentType: 'Kaos',
        qty: 120,
        threadStatus: 'Open',
        offerStatus: 'quoted',
        quotedPricePerPiece: 68_000,
        leadTimeDays: 18,
      },
      typingUserIds: [],
      participantSettings: {
        u_rina: { userId: 'u_rina', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(60) },
        v_sablon: { userId: 'v_sablon', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(42) },
      },
      lastMessage: m3,
      createdAt: minsAgo(90),
      updatedAt: m3.createdAt,
    },
    {
      id: 'conv_v3',
      scope: 'vendor_direct',
      participantIds: ['u_dimas', 'v_sablon'],
      adminIds: [],
      createdBy: 'u_dimas',
      vendorId: 'v_sablon',
      clientId: 'u_dimas',
      orderContext: {
        threadId: 't2',
        rfqCode: 'RFQ-2026-002',
        threadTitle: 'Kemeja PDH himpunan mahasiswa, 45 pcs, bordir logo',
        garmentType: 'Kemeja PDH',
        qty: 45,
        threadStatus: 'Open',
        offerStatus: 'quoted',
        quotedPricePerPiece: 145_000,
        leadTimeDays: 24,
      },
      typingUserIds: [],
      participantSettings: {
        u_dimas: { userId: 'u_dimas', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(240) },
        v_sablon: { userId: 'v_sablon', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(240) },
      },
      lastMessage: m4,
      createdAt: minsAgo(260),
      updatedAt: m4.createdAt,
    },
    {
      id: 'conv_p1',
      scope: 'private_dm',
      participantIds: ['u_rina', 'u_bayu'],
      adminIds: [],
      createdBy: 'u_rina',
      typingUserIds: [],
      participantSettings: {
        u_rina: { userId: 'u_rina', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(115) },
        u_bayu: { userId: 'u_bayu', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(115) },
      },
      lastMessage: p2,
      createdAt: minsAgo(150),
      updatedAt: p2.createdAt,
    },
    {
      id: 'conv_p2',
      scope: 'private_dm',
      participantIds: ['u_dimas', 'u_sari'],
      adminIds: [],
      createdBy: 'u_dimas',
      typingUserIds: [],
      participantSettings: {
        u_dimas: { userId: 'u_dimas', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(300) },
        u_sari: { userId: 'u_sari', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(310) },
      },
      lastMessage: pSecret,
      createdAt: minsAgo(320),
      updatedAt: pSecret.createdAt,
    },
    {
      id: 'conv_g1',
      scope: 'private_group',
      title: 'Panitia Lari Bandung 2026',
      participantIds: ['u_rina', 'u_sari', 'u_bayu'],
      adminIds: ['u_rina'],
      createdBy: 'u_rina',
      typingUserIds: [],
      participantSettings: {
        u_rina: { userId: 'u_rina', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(60) },
        u_sari: { userId: 'u_sari', muted: false, notificationLevel: 'all', lastReadAt: minsAgo(25) },
        u_bayu: { userId: 'u_bayu', muted: false, notificationLevel: 'mentions', lastReadAt: minsAgo(60) },
      },
      lastMessage: g2,
      createdAt: minsAgo(180),
      updatedAt: g2.createdAt,
    },
  ];

  const messagesByConversation: Record<string, ChatMessage[]> = {
    conv_v1: [m1, m2],
    conv_v2: [m3],
    conv_v3: [m4],
    conv_p1: [p1, p2],
    conv_p2: [pSecret],
    conv_g1: [g1, g2],
  };

  return {
    conversations,
    messagesByConversation,
    blocks: [],
  };
}
