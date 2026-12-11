/** Whoever really moves the money. Calls with the same booking are safe to repeat. */
export abstract class PaymentGateway {
  /** True while no real money moves. */
  abstract readonly simulated: boolean;
  abstract hold(bookingId: string, amountCents: number): Promise<{ reference: string }>;
  abstract release(reference: string, payoutCents: number): Promise<void>;
  abstract refund(reference: string): Promise<void>;
}
