export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  id: number;
  username: string;
  email: string;
  role: string;
  premiumExpiraEn?: string | null;
}


export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface UsuarioResponse {
  id: number;
  username: string;
  email: string;
  role: string;
  premiumExpiraEn?: string | null;
}

export interface ApiMessageResponse {
  message: string;
}

export interface ValidationErrorResponse {
  message: string;
  errors?: Record<string, string>;
}

export interface DecodedJwtPayload {
  sub?: string;
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}
