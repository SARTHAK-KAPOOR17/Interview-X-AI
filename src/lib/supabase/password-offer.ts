/** Marks accounts that have already set a password or chosen to skip it. */
export const PASSWORD_OFFERED_KEY = "password_offered";

/** People who joined with Google have no password until they are offered one. */
export function shouldOfferPassword(user: { app_metadata?: { providers?: string[] }; user_metadata?: Record<string, unknown> }) {
  return !user.app_metadata?.providers?.includes("email") && !user.user_metadata?.[PASSWORD_OFFERED_KEY];
}
