import type { User } from './common';

export type AuthRoleInput = 'customer' | 'client' | 'vendor';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AuthRoleInput;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  user: User;
  token: string;
  issuedAt: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: AuthRoleInput;
}

export interface LoginPayload {
  email: string;
  password: string;
}
