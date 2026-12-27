import type { KeyboardEvent } from "react";

/** Makes a whole card work as one large button, for the mouse, the finger and the keyboard. */
export const choice = (chosen: boolean, choose: () => void) => ({
  role: "button",
  tabIndex: 0,
  "aria-pressed": chosen,
  onClick: choose,
  onKeyDown: (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    choose();
  },
});
