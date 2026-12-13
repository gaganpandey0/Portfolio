export interface AdminTokenPayload {
  sub: string;
  email: string;
  displayName: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      adminUser?: AdminTokenPayload;
    }
  }
}
