import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lighten } from './lighten';

const MB = 1024 * 1024;
const native = vi.hoisted(() => ({
  sizes: {} as Record<string, number>,
  deleted: [] as string[],
  manipulate: vi.fn(),
  saveAsync: vi.fn(),
  released: vi.fn(),
}));

vi.mock('expo-file-system', () => ({
  File: class {
    constructor(readonly uri: string) {}
    get size() {
      return native.sizes[this.uri] ?? 0;
    }
    delete() {
      native.deleted.push(this.uri);
    }
  },
}));
vi.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
  ImageManipulator: { manipulate: native.manipulate },
}));

beforeEach(() => {
  vi.clearAllMocks();
  native.deleted = [];
  native.sizes = { 'file:///big': 9 * MB, 'file:///small': MB, 'file:///made': MB / 2 };
  native.saveAsync.mockResolvedValue({ uri: 'file:///made' });
  native.manipulate.mockReturnValue({
    renderAsync: async () => ({ saveAsync: native.saveAsync, release: native.released }),
    release: native.released,
  });
});

describe('a photo in the installed app', () => {
  it('goes as it is when it is light', async () => {
    expect(await lighten('file:///small', 'image/jpeg')).toMatchObject({ uri: 'file:///small' });
    expect(native.manipulate).not.toHaveBeenCalled();
  });

  it('is opened already small, so that a huge one never fills the memory', async () => {
    const light = await lighten('file:///big', 'image/jpeg');
    expect(native.manipulate).toHaveBeenCalledWith('file:///big', {
      maxWidth: 1600,
      maxHeight: 1600,
    });
    expect(native.saveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.9 });
    expect(light).toMatchObject({ uri: 'file:///made', mimeType: 'image/jpeg' });
    expect(native.released).toHaveBeenCalledTimes(2);
  });

  it('leaves no copy behind once it is sent, and never deletes the one of the person', async () => {
    const light = await lighten('file:///big', 'image/jpeg');
    expect(native.deleted).toEqual([]);
    light.release();
    expect(native.deleted).toEqual(['file:///made']);
    (await lighten('file:///small', 'image/jpeg')).release();
    expect(native.deleted).toEqual(['file:///made']);
  });

  it('keeps what is transparent', async () => {
    const light = await lighten('file:///big', 'image/png');
    expect(native.saveAsync).toHaveBeenCalledWith({ format: 'png', compress: 0.9 });
    expect(light.mimeType).toBe('image/png');
  });

  it('goes as it is when making it smaller does not help, without leaving the copy', async () => {
    native.sizes['file:///made'] = 10 * MB;
    expect(await lighten('file:///big', 'image/png')).toMatchObject({ uri: 'file:///big' });
    expect(native.deleted).toEqual(['file:///made']);
  });

  it('goes as it is when the phone cannot open it', async () => {
    native.manipulate.mockImplementation(() => {
      throw new Error('cannot open');
    });
    expect(await lighten('file:///big', 'image/heic')).toMatchObject({
      uri: 'file:///big',
      mimeType: 'image/heic',
    });
  });
});
