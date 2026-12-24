import { describe, expect, it } from 'vitest';
import type { BookingNotifier } from '../../bookings/application/booking-notifier.port.js';
import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import type { Booking } from '../../bookings/domain/booking.js';
import type { DisputeNotifier } from '../../disputes/application/dispute-notifier.port.js';
import type { DisputeRepository } from '../../disputes/application/dispute-repository.port.js';
import { Disputes } from '../../disputes/application/disputes.js';
import type { PayoutReadiness } from '../../payouts/application/payout-readiness.port.js';
import type { PaymentGateway } from './payment-gateway.port.js';
import type { PaymentRepository } from './payment-repository.port.js';
import { Payments } from './payments.js';

/** The gateway will never accept the money of the first booking. */
const refused = new Error('charge refused');
const gateway = {
  release: async (reference: string) => {
    if (reference === 'ch_first') throw refused;
  },
  refund: async () => {},
} as unknown as PaymentGateway;
const ids = ['first', 'second', 'third'];
const booking = (id: string) =>
  ({ id, status: 'accepted', from: '2020-01-01', to: '2020-01-01' }) as Booking;
const payment = (id: string) => ({
  bookingId: id,
  reference: `ch_${id}`,
  status: 'held',
  amountCents: 950,
  payoutCents: 807,
});

describe('settling what is due', () => {
  it('hands over the rest when the payment of one booking fails, and says which one', async () => {
    const closed: string[] = [];
    const repository = {
      held: async (only?: string) =>
        ids
          .filter((id) => !only || id === only)
          .map((id) => ({ payment: payment(id), booking: booking(id) })),
      close: async (id: string) => {
        closed.push(id);
        return true;
      },
    } as unknown as PaymentRepository;
    const payments = new Payments(
      {} as BookingRepository,
      repository,
      gateway,
      {} as PayoutReadiness,
      { paidOut: () => {} } as unknown as BookingNotifier,
    );
    await expect(payments.settle()).rejects.toMatchObject({
      errors: [{ message: expect.stringContaining('first'), cause: refused }],
    });
    expect(closed).toEqual(['second', 'third']);
    // Asked for one booking alone, its failure is not hidden either.
    await expect(payments.settle('first')).rejects.toThrow();
    await expect(payments.settle('second')).resolves.toBe(1);
  });

  it('does the same with what the disputes decided', async () => {
    const finished: string[] = [];
    const repository = {
      due: async () => ids.map((bookingId) => ({ bookingId, refundCents: 0 })),
      finish: async (id: string) => {
        finished.push(id);
        return true;
      },
    } as unknown as DisputeRepository;
    const held = { find: async (id: string) => payment(id) } as unknown as PaymentRepository;
    const disputes = new Disputes(
      {} as BookingRepository,
      held,
      repository,
      {} as DisputeNotifier,
      gateway,
    );
    await expect(disputes.settle()).rejects.toMatchObject({
      errors: [{ message: expect.stringContaining('first'), cause: refused }],
    });
    expect(finished).toEqual(['second', 'third']);
  });
});
