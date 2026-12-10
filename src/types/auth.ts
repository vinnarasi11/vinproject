export interface AuthUser {
  id: string;
  name: string;
  needsName?: boolean;
  email?: string;
  contactEmail?: string;
  avatarUrl?: string;
  language?: "en" | "ta";
  phone: string;
  role: "customer";
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: AuthUser;
}

// Retained for future phone OTP integration.
export interface OtpRequest {
  phone: string;
  expiresAt: number;
  resendAt: number;
  attempts: number;
}