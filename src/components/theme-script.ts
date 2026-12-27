export const THEME_KEY = "interviewx_theme";

/** Runs before the first paint, so a dark page never flashes white. Light is the default. */
export const THEME_SCRIPT = `try{document.documentElement.dataset.theme=localStorage.getItem("${THEME_KEY}")==="dark"?"dark":"light"}catch(e){}`;
