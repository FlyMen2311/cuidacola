import { describe, expect, it } from 'vitest';
import type { Mailer } from '../../identity/application/mailer.port.js';
import type { AccountStore } from './account-store.port.js';
import { ErasureLedger } from './erasure-ledger.port.js';
import { MyData } from './my-data.js';
import { reapplyErasures } from './reapply-erasures.js';

class MemoryLedger extends ErasureLedger {
  entries = new Map<string, Date>();
  failing = false;
  async record(userId: string, at: Date) {
    if (this.failing) throw new Error('store down');
    this.entries.set(userId, at);
  }
  async forget(userId: string) {
    this.entries.delete(userId);
  }
  async all() {
    return [...this.entries.keys()];
  }
}

const person = { id: 'u-1', email: 'ana@example.com', signedInAt: new Date() };

function setup(options: { eraseFails?: boolean; closeFails?: boolean } = {}) {
  const ledger = new MemoryLedger();
  const log: string[] = [];
  const reports: string[] = [];
  const store = {
    holdsMoney: async () => false,
    hasOpenBooking: async () => false,
    erase: async (id: string) => {
      log.push(`erase ${id}`);
      if (options.eraseFails) throw new Error('database down');
      return { photoKeys: ['a.webp', null] };
    },
  } as unknown as AccountStore;
  const mailer = { send: async () => {} } as unknown as Mailer;
  const photos = {
    discard: async (...keys: (string | null)[]) => void log.push(`discard ${keys}`),
  };
  const payouts = {
    close: async (id: string) => {
      if (options.closeFails) throw new Error('balance not empty');
      log.push(`close ${id}`);
    },
  };
  const data = new MyData(store, mailer, photos, ledger, payouts, (message) =>
    reports.push(message),
  );
  return { data, ledger, log, reports };
}

describe('erasing an account leaves a trace outside the database', () => {
  it('writes it down before erasing, so a restored backup can erase it again', async () => {
    const { data, ledger, log } = setup();
    ledger.record = async (id, at) => {
      log.push('record');
      ledger.entries.set(id, at);
    };
    expect(await data.delete(person)).toBe('DELETED');
    expect(log).toEqual(['record', 'close u-1', 'erase u-1', 'discard a.webp,']);
    expect([...ledger.entries.keys()]).toEqual(['u-1']);
  });

  it('erases nothing when the payment provider will not close the sitter account', async () => {
    const { data, ledger, log, reports } = setup({ closeFails: true });
    expect(await data.delete(person)).toBe('TRY_LATER');
    expect(log).toEqual([]);
    // The entry that had been written is taken back: the person is still here.
    expect(ledger.entries.size).toBe(0);
    expect(reports.join(' ')).toMatch(/Payout account not closed/);
  });

  it('erases nothing when it cannot be written down, and says to try later', async () => {
    const { data, ledger, log, reports } = setup();
    ledger.failing = true;
    expect(await data.delete(person)).toBe('TRY_LATER');
    expect(log).toEqual([]);
    expect(reports[0]).toMatch(/not recorded/);
  });

  it('takes the entry back when the erasure fails, so a restore does not erase someone who is still here', async () => {
    const { data, ledger } = setup({ eraseFails: true });
    await expect(data.delete(person)).rejects.toThrow('database down');
    expect(ledger.entries.size).toBe(0);
  });
});

describe('after restoring a backup', () => {
  function restored(existing: string[]) {
    const ledger = new MemoryLedger();
    const erased: string[] = [];
    const discarded: (string | null)[] = [];
    const store = {
      exists: async (id: string) => existing.includes(id),
      erase: async (id: string) => {
        erased.push(id);
        return { photoKeys: [`${id}.webp`] };
      },
    };
    const photos = { discard: async (...keys: (string | null)[]) => void discarded.push(...keys) };
    return { ledger, erased, discarded, run: () => reapplyErasures({ ledger, store, photos }) };
  }

  it('erases again whoever the restore brought back, and only them', async () => {
    const { ledger, erased, discarded, run } = restored(['u-1', 'u-3']);
    for (const id of ['u-1', 'u-2']) await ledger.record(id, new Date());
    // u-2 was erased before the backup, so it is not in the database; u-3 never asked.
    expect(await run()).toEqual({ recorded: 2, erasedAgain: 1 });
    expect(erased).toEqual(['u-1']);
    expect(discarded).toEqual(['u-1.webp']);
  });

  it('does nothing without entries', async () => {
    const { run, erased } = restored(['u-1']);
    expect(await run()).toEqual({ recorded: 0, erasedAgain: 0 });
    expect(erased).toEqual([]);
  });
});
