import type { BookingNotifier } from '../../bookings/application/booking-notifier.port.js';
import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import { type Booking, choices, lapsed, type Role } from '../../bookings/domain/booking.js';
import { refundFor } from '../../bookings/domain/cancellation.js';
import { today } from '../../bookings/domain/dates.js';
import type { PayoutReadiness } from '../../payouts/application/payout-readiness.port.js';
import {
  cancelledSplit,
  due,
  type Payment,
  type PaymentStatus,
  payable,
  returnable,
  split,
} from '../domain/payment.js';
import {
  type GatewayNotice,
  type PaymentGateway,
  PayoutNotReadyError,
} from './payment-gateway.port.js';
import type { PaymentRepository } from './payment-repository.port.js';
import { settleEach } from './settle-each.js';

export type PaymentRefusal = 'NOT_FOUND' | 'NOT_PAYABLE' | 'ALREADY_PAID';

const DESCRIPTION = 'Cuidado de mascotas en Cuidacola';

export class Payments {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly repository: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly payouts: PayoutReadiness,
    private readonly notifier: BookingNotifier,
  ) {}

  /** True while no real money moves. */
  get simulated() {
    return this.gateway.simulated;
  }

  /** Where the money of a booking stands, for either side. */
  async state(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    await this.settle(bookingId);
    const payment = await this.repository.find(bookingId);
    const amount = payment?.amountCents ?? booking.totalCents;
    return {
      simulated: this.gateway.simulated,
      status: (payment?.status ?? 'unpaid') as PaymentStatus | 'unpaid',
      amountCents: amount,
      refundCents: payment?.refundCents ?? 0,
      frozen: payment ? await this.repository.frozen(bookingId) : false,
      // The sitter sees what they will get; the owner, what they pay.
      payoutCents: payment?.payoutCents ?? split(amount).payoutCents,
      feeCents: payment?.feeCents ?? split(amount).feeCents,
      // A payment that is still pending can be started again: the owner may have closed the page.
      canPay:
        (!payment || payment.status === 'pending') &&
        userId === booking.ownerId &&
        payable(booking, today()),
      // The sitter is told when money is waiting for them to set up where they are paid.
      payoutBlocked:
        userId === booking.sitterId &&
        payment?.status === 'held' &&
        !(await this.payouts.ready(userId)),
    };
  }

  /**
   * What cancelling would do to the money, for the screen that asks "are you sure". It uses the same
   * rule as the cancellation, so what is shown is what is given back unless a new day starts in between;
   * the cancellation itself is then refused until the person confirms the new figure.
   */
  async cancellation(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    await this.settle(bookingId);
    const payment = await this.repository.find(bookingId);
    const role: Role = booking.ownerId === userId ? 'owner' : 'sitter';
    const paid = payment?.status === 'held';
    const policy = refundFor(
      { from: booking.from, totalCents: payment?.amountCents ?? booking.totalCents },
      role,
      today(),
    );
    return {
      canCancel: choices(booking, role, today()).includes('cancelled'),
      paid,
      // Without money held there is nothing to give back: cancelling costs nothing.
      refundCents: paid ? policy.refundCents : 0,
      keptCents: paid ? policy.keptCents : 0,
      percent: policy.percent,
      holdsUntil: paid ? policy.holdsUntil : null,
    };
  }

  /**
   * Starts the payment. With a real gateway the owner pays on the gateway's page (`url`) and nothing is held
   * until it says so; the simulated one holds at once (`url` is null).
   */
  async pay(
    userId: string,
    bookingId: string,
    returnUrl: string,
  ): Promise<PaymentRefusal | { url: string | null }> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking || booking.ownerId !== userId) return 'NOT_FOUND';
    const existing = await this.repository.find(bookingId);
    if (existing && existing.status !== 'pending') return 'ALREADY_PAID';
    if (!payable(booking, today())) return 'NOT_PAYABLE';
    const outcome = await this.gateway.collect({
      bookingId,
      sitterId: booking.sitterId,
      amountCents: booking.totalCents,
      returnUrl,
      previous: existing?.reference,
      description: DESCRIPTION,
    });
    if (outcome.kind === 'paid') {
      if (existing) {
        if (!(await this.repository.confirm(bookingId, outcome.reference))) return 'ALREADY_PAID';
      } else if (!(await this.add(booking.totalCents, bookingId, 'held', outcome.reference))) {
        return 'ALREADY_PAID';
      }
      this.confirmed(booking);
      return { url: null };
    }
    if (!existing) {
      if (!(await this.add(booking.totalCents, bookingId, 'pending', outcome.reference))) {
        return 'ALREADY_PAID';
      }
    } else if (existing.reference !== outcome.reference) {
      await this.repository.retarget(bookingId, outcome.reference);
    }
    return { url: outcome.url };
  }

  /** Called once, by whoever changed the payment to held. Paid after a cancellation, it goes back: nothing to tell. */
  private confirmed(booking: Booking | null) {
    if (booking?.status === 'accepted') this.notifier.confirmed(booking.sitterId, booking);
  }

  private async add(
    amountCents: number,
    bookingId: string,
    status: 'held' | 'pending',
    reference: string,
  ) {
    const payment: Payment = {
      bookingId,
      status,
      amountCents,
      refundCents: 0,
      ...split(amountCents),
      reference,
    };
    return (await this.repository.add(payment)) === 'ADDED';
  }

  /** What the gateway says happened to a payment (already checked to be genuine). Repeating it changes nothing. */
  async notified(notice: GatewayNotice): Promise<void> {
    const payment = await this.repository.find(notice.bookingId);
    if (notice.kind === 'abandoned') {
      await this.repository.abandon(notice.bookingId, notice.checkout);
      return;
    }
    if (payment?.status === 'pending') {
      const booking = await this.bookings.get(notice.bookingId);
      // Paid just after the time ran out: it stands if the dates are still free, and goes back whole if not.
      const late = booking !== null && lapsed(booking, today());
      if (late && booking.status === 'accepted' && !(await this.bookings.fits(booking.id))) {
        // Written as late before it goes back: if the gateway fails, the notice comes again, finds nothing pending
        // and gives it back as a duplicate, whose entries the late ones already stand for.
        if (await this.repository.abandon(notice.bookingId, payment.reference, notice)) {
          await this.gateway.refund(notice.reference, notice.amountCents);
        }
        return;
      }
      if (await this.repository.confirm(notice.bookingId, notice.reference)) {
        this.confirmed(booking);
        return;
      }
    }
    // Already held with this very charge: the same notice again.
    if (payment?.reference === notice.reference) return;
    // Paid twice (two pages open), or for something that no longer exists: what came second goes back.
    await this.gateway.refund(notice.reference, notice.amountCents);
    await this.repository.returned(notice.bookingId, notice.reference, notice.amountCents);
  }

  /** Hands over or returns what is due, once each, for one booking or all. */
  async settle(bookingId?: string): Promise<number> {
    const held = await this.repository.held(bookingId);
    return settleEach(
      held,
      ({ payment }) => payment.bookingId,
      async ({ payment, booking }) => {
        // The gateway is safe to repeat; the database decides who closes it.
        if (returnable(booking)) {
          const { status, ...divided } = cancelledSplit(booking, payment.amountCents);
          if (divided.refundCents > 0)
            await this.gateway.refund(payment.reference, divided.refundCents);
          if (divided.payoutCents > 0) {
            if (!(await this.release(payment.reference, divided.payoutCents))) return false;
          }
          const closed = await this.repository.close(
            payment.bookingId,
            status,
            'cancellation',
            divided,
          );
          if (closed) this.paidOut(booking, divided.payoutCents);
          return closed;
        }
        if (!due(booking, today())) return false;
        if (!(await this.release(payment.reference, payment.payoutCents))) return false;
        const closed = await this.repository.close(payment.bookingId, 'released', 'due');
        if (closed) this.paidOut(booking, payment.payoutCents);
        return closed;
      },
    );
  }

  /** Called once, by whoever closed the payment. */
  private paidOut(booking: Booking, payoutCents: number) {
    if (payoutCents > 0) this.notifier.paidOut(booking.sitterId, booking, payoutCents);
  }

  /** False when the sitter has not set up where they are paid: the money stays held and is tried again. */
  private async release(reference: string, payoutCents: number) {
    try {
      await this.gateway.release(reference, payoutCents);
      return true;
    } catch (error) {
      if (error instanceof PayoutNotReadyError) return false;
      throw error;
    }
  }
}
