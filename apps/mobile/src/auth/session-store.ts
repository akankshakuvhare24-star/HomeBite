let accessToken: string | null = null;
let refreshToken: string | null = null;

export function setSessionTokens(nextAccessToken: string | null, nextRefreshToken: string | null): void {
  accessToken = nextAccessToken;
  refreshToken = nextRefreshToken;
}

export function clearSessionTokens(): void {
  accessToken = null;
  refreshToken = null;
}

export function getSessionTokens(): { accessToken: string | null; refreshToken: string | null } {
  return { accessToken, refreshToken };
}
