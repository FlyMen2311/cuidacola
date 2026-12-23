import { describe, expect, it } from 'vitest';
import type { Booking } from '../domain/booking.js';
import { type About, bookingMails } from './booking-mails.js';

const ORIGIN = 'https://cuidacola.example';
const booking: Booking = {
  id: 'b1',
  service: 'walks',
  from: '2026-12-28',
  to: '2026-12-28',
  ownerId: 'nora',
  sitterId: 'vera',
  status: 'requested',
  pets: [{ species: 'dog', name: 'Kira', notes: 'Toma una pastilla' }],
  message: 'Llámame al 600 000 000',
  unitCents: 950,
  totalCents: 950,
  acceptedAt: new Date('2026-12-23T15:16:00Z'),
} as unknown as Booking;

const toSitter = (more: Partial<Booking> = {}): About => ({
  booking: { ...booking, ...more },
  reader: 'sitter',
  otherName: 'Nora',
  origin: ORIGIN,
});
const toOwner = (more: Partial<Booking> = {}): About => ({
  booking: { ...booking, ...more },
  reader: 'owner',
  otherName: 'Vera',
  origin: ORIGIN,
});

describe('the mails of a booking', () => {
  it('tells the sitter who asks, for what, how much they get and until when they can answer', () => {
    expect(bookingMails.requested(toSitter())).toEqual({
      subject: 'Nora te pide una reserva',
      body:
        'Paseos con Nora, lunes, 28 de diciembre.\n\n' +
        'Recibirás 8,07 €, ya sin la comisión. Puedes responder hasta el lunes, 28 de diciembre.',
      path: '/bookings/b1',
    });
  });

  it('tells the owner how much to pay and until which day and hour, in Madrid', () => {
    const mail = bookingMails.accepted(toOwner({ status: 'accepted', to: '2027-01-01' }));
    expect(mail.subject).toBe('Vera ha aceptado tu reserva');
    expect(mail.body).toContain(
      'Paseos con Vera, del lunes, 28 de diciembre al viernes, 1 de enero.',
    );
    expect(mail.body).toContain('paga 9,50 € antes del 24 de diciembre a las 16:16');
  });

  it('tells the sitter that it is paid', () => {
    const mail = bookingMails.confirmed(toSitter({ status: 'accepted', service: 'boarding' }));
    expect(mail.subject).toBe('Reserva confirmada: Nora ya ha pagado');
    expect(mail.body).toContain('Alojamiento con Nora, lunes, 28 de diciembre.');
    expect(mail.body).toContain('Recibirás 8,07 €, ya sin la comisión, 2 días después');
  });

  it('tells the owner of a sitter who cancels that the money comes back and where to look', () => {
    const mail = bookingMails.cancelled(
      toOwner({ status: 'cancelled', cancellation: { by: 'sitter', on: '', refundCents: 0 } }),
    );
    expect(mail.subject).toBe('Vera ha cancelado la reserva');
    expect(mail.body).toContain('Te devolvemos todo el dinero que hayas pagado.');
    expect(mail.body).toContain(`${ORIGIN}/search?service=walks&pet=dog`);
  });

  it('reminds the sitter to answer, with what they need to decide', () => {
    const mail = bookingMails.answerReminder(toSitter());
    expect(mail.subject).toBe('Nora sigue esperando tu respuesta');
    expect(mail.body).toContain(
      'Recibirás 8,07 €, ya sin la comisión. Puedes responder hasta el lunes, 28 de diciembre.',
    );
  });

  it('tells the owner that nobody answered, that nothing was charged and where to look', () => {
    const mail = bookingMails.unanswered(toOwner());
    expect(mail.subject).toBe('Tu solicitud ha caducado sin respuesta');
    expect(mail.body).toContain('Vera no respondió a tiempo. No se te ha cobrado nada.');
    expect(mail.body).toContain(`${ORIGIN}/search?service=walks&pet=dog`);
  });

  it('says which booking it is in every one, and nothing that people write or that is private', () => {
    const all = Object.values(bookingMails).flatMap((write) => [
      write(toSitter()),
      write(toOwner()),
    ]);
    for (const { subject, body } of all) {
      expect(body).toMatch(/^Paseos con (Nora|Vera), lunes, 28 de diciembre\.\n\n/);
      expect(`${subject} ${body}`).not.toMatch(/Kira|pastilla|600|undefined|null/);
    }
  });

  it('still reads well when the other person is gone', () => {
    const mail = bookingMails.accepted({ ...toOwner(), otherName: null });
    expect(mail.subject).toBe('El cuidador ha aceptado tu reserva');
    expect(mail.body).toMatch(/^Paseos con el cuidador, /);
  });
});
