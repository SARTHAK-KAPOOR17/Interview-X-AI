export const NOTICE_KEY = "interviewx_cookie_notice";
/** Not about one person's interviews: the theme, the notes (kept apart for each person) and the read notice. */
const STAYS = /^interviewx_(theme|notes:|cookie_notice)/;

/** Removes the resume, the interview and its code from this browser. The next person at this computer must not find them. */
export function forgetInterviews() {
  try {
    for (const store of [localStorage, sessionStorage]) {
      for (const key of Object.keys(store)) if (/^interviewx[_-]/.test(key) && !STAYS.test(key)) store.removeItem(key);
    }
  } catch { /* Private windows can refuse storage, and then nothing was stored. */ }
}
