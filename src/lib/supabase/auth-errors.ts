const MESSAGES: Record<string, string> = {
  // Deliberately the same for every failed login, so it does not reveal which emails have accounts.
  invalid_credentials: "Email or password is incorrect. If you signed up with Google, your account has no password yet: use Continue with Google, or set a password below.",
  email_not_confirmed: "Confirm your email first. Open the link we sent you, then sign in.",
  same_password: "That is already your password. Choose a different one.",
  weak_password: "That password is too weak. Use a longer one with letters and numbers.",
  reauthentication_needed: "For your security, sign out, sign in again, and then set the password.",
  over_email_send_rate_limit: "Too many emails were requested. Wait an hour, or continue with Google.",
  email_address_not_authorized: "We cannot send email to this address yet. Continue with Google to set your password.",
};

export function authErrorMessage(error: unknown, fallback: string) {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (message && /fetch/i.test(message)) return "Unable to reach Supabase Auth. Check your internet connection and Supabase project URL, then try again.";
  return message || fallback;
}
