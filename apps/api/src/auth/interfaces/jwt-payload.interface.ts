export interface JwtPayload {
  sub: string;
  email: string;
  organizationId: string;
  role: string;
  teamId?: string;
  customRoleId?: string;
  isOwner?: boolean;
}
