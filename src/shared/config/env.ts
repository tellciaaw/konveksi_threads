export type ApiAdapterMode = 'mock' | 'remote';

export interface AppEnv {
  apiAdapter: ApiAdapterMode;
  apiBaseUrl: string;
  realtimeWsUrl: string;
  maxAttachmentBytes: number;
  mockLatencyMs: number;
}

const rawAdapter = process.env.EXPO_PUBLIC_API_ADAPTER;
const apiAdapter: ApiAdapterMode = rawAdapter === 'remote' ? 'remote' : 'mock';

const parsedMaxMb = Number(process.env.EXPO_PUBLIC_MAX_ATTACHMENT_MB);
const maxAttachmentMb = Number.isFinite(parsedMaxMb) && parsedMaxMb > 0 ? parsedMaxMb : 10;

const parsedLatency = Number(process.env.EXPO_PUBLIC_MOCK_LATENCY_MS);
const mockLatencyMs = Number.isFinite(parsedLatency) && parsedLatency >= 0 ? parsedLatency : 180;

export const appEnv: AppEnv = {
  apiAdapter,
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || 'https://api.threadkonveksi.example.com/v1',
  realtimeWsUrl: process.env.EXPO_PUBLIC_REALTIME_WS_URL?.trim() || 'wss://realtime.threadkonveksi.example.com/ws',
  maxAttachmentBytes: maxAttachmentMb * 1024 * 1024,
  mockLatencyMs,
};
