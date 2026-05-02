import { setAuthTokenGetter } from "@workspace/api-client-react";

export function setAuthToken(token: string) {
  localStorage.setItem('tt_token', token);
}

export function getAuthToken(): string | null {
  return localStorage.getItem('tt_token');
}

export function clearAuthToken() {
  localStorage.removeItem('tt_token');
}

// Wire up custom fetch to use our auth token
setAuthTokenGetter(getAuthToken);
