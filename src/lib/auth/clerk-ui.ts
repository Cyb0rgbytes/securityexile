/**
 * Clerk's own components (the avatar menu, the embedded sign-in forms) are a separate ~300 KB
 * download that only members ever see in production. "__client_uat" is Clerk's session marker:
 * "0" or missing means signed out. It may carry a per-instance suffix (__client_uat_AbC123).
 */
export function hasSessionCookie(cookies: { name: string; value: string }[]): boolean {
  return cookies.some((c) => /^__client_uat(_|$)/.test(c.name) && c.value !== "" && c.value !== "0");
}
