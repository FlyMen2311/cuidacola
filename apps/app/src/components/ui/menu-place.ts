type Size = { width: number; height: number };
type Box = Size & { x: number; y: number };

/** Between the button and the menu. */
const GAP = 8;
/** Between the menu and the edge of the window. */
const MARGIN = 16;

const within = (value: number, most: number) => Math.max(MARGIN, Math.min(value, most));

/** Under the button, or over it when there is no room, and always inside the window. */
export function placeMenu(button: Box, menu: Size, screen: Size): { left: number; top: number } {
  const under = button.y + button.height + GAP;
  const fits = under + menu.height + MARGIN <= screen.height;
  return {
    left: within(button.x + button.width - menu.width, screen.width - menu.width - MARGIN),
    top: within(fits ? under : button.y - GAP - menu.height, screen.height - menu.height - MARGIN),
  };
}
