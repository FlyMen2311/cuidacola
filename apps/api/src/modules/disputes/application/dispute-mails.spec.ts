import { describe, expect, it } from 'vitest';
import type { About } from '../../bookings/application/booking-mail.js';
import type { Booking } from '../../bookings/domain/booking.js';
import { type Decided, disputeMails } from './dispute-mails.js';

const booking = {
  id: 'b1',
  service: 'walks',
  from: '2026-12-28',
  to: '2026-12-28',
  ownerId: 'nora',
  sitterId: 'vera',
  status: 'accepted',
  pets: [{ species: 'dog', name: 'Kira', notes: 'Toma una pastilla' }],
  message: 'Llámame al 600 000 000',
  unitCents: 950,
  totalCents: 950,
} as unknown as Booking;
const about = (reader: 'owner' | 'sitter', otherName: string | null = 'Nora'): About => ({
  booking,
  reader,
  otherName,
  origin: 'https://cuidacola.example',
});
const decided = (more: Partial<Decided> = {}): Decided => ({
  outcome: 'split',
  reason: 'Las fotos muestran que el paseo fue más corto.',
  refundCents: 475,
  payoutCents: 404,
  round: 1,
  reviewUntil: new Date('2027-01-05T15:16:00Z'),
  ...more,
});

describe('the mails of a dispute', () => {
  it('tells who opened it, and until when to answer', () => {
    const mail = disputeMails.opened(about('sitter'), new Date('2026-12-31T21:03:00Z'));
    expect(mail).toEqual({
      subject: 'Nora ha abierto una disputa: puedes dar tu versión',
      body:
        'Paseos con Nora, lunes, 28 de diciembre.\n\n' +
        'El dinero queda retenido hasta que se decida. Puedes dar tu versión hasta el 31 de diciembre a las 22:03; ' +
        'si no, se decidirá con lo que haya.',
      path: '/bookings/b1',
    });
  });

  it('tells that the other version is in, and that a review was asked for', () => {
    expect(disputeMails.responded(about('sitter')).subject).toBe(
      'Nora ha dado su versión de la disputa',
    );
    const review = disputeMails.reviewRequested(about('sitter'));
    expect(review.subject).toBe('Nora ha pedido revisar la decisión de la disputa');
    expect(review.body).toContain('El dinero sigue retenido hasta que lo decida');
  });

  it('tells each side what was decided for them, why, and how to ask for a review', () => {
    const owner = disputeMails.decided(about('owner', 'Vera'), decided());
    expect(owner.subject).toBe('Hemos decidido la disputa de tu reserva con Vera');
    expect(owner.body).toContain('Se te devuelven 4,75 €.');
    expect(owner.body).toContain('Motivo: Las fotos muestran que el paseo fue más corto.');
    expect(owner.body).toContain('Se aplicará el 5 de enero a las 16:16.');
    expect(owner.body).toContain('puede pedir una revisión');
    const sitter = disputeMails.decided(about('sitter'), decided());
    expect(sitter.body).toContain('Recibirás 4,04 €, ya sin la comisión.');
    expect(sitter.body).not.toContain('4,75');
  });

  it('says when nothing comes back, and when it is final', () => {
    const none = decided({ refundCents: 0, payoutCents: 0, round: 2 });
    const owner = disputeMails.decided(about('owner', 'Vera'), none);
    expect(owner.body).toContain('No se te devuelve dinero.');
    expect(owner.body).toContain('Esta decisión es definitiva y ya se ha aplicado.');
    expect(owner.body).not.toContain('puede pedir una revisión');
    expect(disputeMails.decided(about('sitter'), none).body).toContain(
      'No recibirás dinero por esta reserva.',
    );
  });

  it('starts by the booking in every one, with nothing that people write, also when the other is gone', () => {
    for (const name of ['Nora', null]) {
      const to = about('sitter', name);
      for (const { subject, body } of [
        disputeMails.opened(to, new Date()),
        disputeMails.responded(to),
        disputeMails.reviewRequested(to),
        disputeMails.decided(to, decided()),
      ]) {
        expect(body).toMatch(/^Paseos con (Nora|el dueño), lunes, 28 de diciembre\.\n\n/);
        expect(`${subject} ${body}`).not.toMatch(/Kira|pastilla|600|undefined|null/);
        if (!name) expect(subject).toMatch(/[Ee]l dueño/);
      }
    }
  });
});
