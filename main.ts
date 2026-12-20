// Skybound - entry point
// The game is a self-contained single-file HTML5 canvas game.
// Open index.html in any modern browser to play, or serve this folder:
//   npx serve .
// No build step and no external dependencies are required.

export const GAME_TITLE = "Skybound";
export const ENTRY_FILE = "index.html";

export function launch(): void {
  if (typeof window !== "undefined") {
    window.location.href = ENTRY_FILE;
  }
}
