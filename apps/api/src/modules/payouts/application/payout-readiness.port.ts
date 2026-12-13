/** Asked by bookings, which must not know how sitters get paid. */
export abstract class PayoutReadiness {
  /** Whether this sitter may take a booking that has to be paid. */
  abstract ready(sitterId: string): Promise<boolean>;
}
