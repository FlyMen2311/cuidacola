import { describe, expect, it } from 'vitest';
import { placeMenu } from './menu-place';

const screen = { width: 1280, height: 800 };
const menu = { width: 288, height: 200 };

describe('where the menu of a button opens on a desktop', () => {
  it('goes under the button, with their right edges in line', () => {
    const button = { x: 900, y: 100, width: 44, height: 44 };
    expect(placeMenu(button, menu, screen)).toEqual({ left: 656, top: 152 });
  });

  it('goes over the button when it does not fit under it', () => {
    const button = { x: 900, y: 700, width: 44, height: 44 };
    expect(placeMenu(button, menu, screen)).toEqual({ left: 656, top: 492 });
  });

  it('never leaves the window', () => {
    const corner = { x: 10, y: 100, width: 44, height: 44 };
    expect(placeMenu(corner, menu, screen).left).toBe(16);
    const tall = { width: 288, height: 780 };
    expect(placeMenu({ x: 900, y: 400, width: 44, height: 44 }, tall, screen).top).toBe(16);
  });
});
