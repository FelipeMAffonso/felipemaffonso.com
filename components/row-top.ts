/* Where a sticky row stands still under the menu, in pixels: 64 in the Original; a theme may set another `top` for it. */
export const rowTop = (row: HTMLElement) => parseFloat(getComputedStyle(row).top) || 64;
export const isStuck = (row: HTMLElement) => row.getBoundingClientRect().top <= rowTop(row) + 0.5;
