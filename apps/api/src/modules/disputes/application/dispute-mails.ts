import {
  type About,
  euros,
  mail,
  nameFirst,
  nameWithin,
  spokenMoment,
} from '../../bookings/application/booking-mail.js';
import type { Outcome } from '../domain/dispute.js';

export interface Decided {
  outcome: Outcome;
  /** Written by the team, for both sides. */
  reason: string;
  refundCents: number;
  payoutCents: number;
  /** 1 is applied after the time of a review, 2 is final and already applied. */
  round: 1 | 2;
  reviewUntil: Date;
}

function result({ reader }: About, { refundCents, payoutCents }: Decided): string {
  if (reader === 'owner') {
    return refundCents > 0 ? `Se te devuelven ${euros(refundCents)}.` : 'No se te devuelve dinero.';
  }
  return payoutCents > 0
    ? `Recibirás ${euros(payoutCents)}, ya sin la comisión.`
    : 'No recibirás dinero por esta reserva.';
}

/** The mails of a dispute (spec 047). Why it was opened and what each side wrote stay in the app. */
export const disputeMails = {
  opened: (about: About, respondBy: Date) =>
    mail(
      about,
      `${nameFirst(about)} ha abierto una disputa: puedes dar tu versión`,
      `El dinero queda retenido hasta que se decida. Puedes dar tu versión hasta el ${spokenMoment(respondBy)}; ` +
        'si no, se decidirá con lo que haya.',
    ),

  responded: (about: About) =>
    mail(
      about,
      `${nameFirst(about)} ha dado su versión de la disputa`,
      'Ha respondido a la disputa que abriste. Una persona del equipo la revisará.',
    ),

  decided: (about: About, decision: Decided) => {
    const [who, when] =
      decision.round === 1
        ? [
            'Una persona del equipo ha revisado la disputa y ha decidido.',
            `Se aplicará el ${spokenMoment(decision.reviewUntil)}. Hasta entonces, quien no esté de acuerdo puede pedir ` +
              'una revisión: la hará otra persona del equipo y su decisión será definitiva.',
          ]
        : [
            'Otra persona del equipo ha vuelto a revisar la disputa y ha decidido.',
            'Esta decisión es definitiva y ya se ha aplicado.',
          ];
    return mail(
      about,
      `Hemos decidido la disputa de tu reserva con ${nameWithin(about)}`,
      `${who} ${result(about, decision)}\n\nMotivo: ${decision.reason}\n\n${when}`,
    );
  },

  reviewRequested: (about: About) =>
    mail(
      about,
      `${nameFirst(about)} ha pedido revisar la decisión de la disputa`,
      'Otra persona del equipo volverá a mirar la decisión. El dinero sigue retenido hasta que lo decida; ' +
        'su decisión será definitiva.',
    ),
};
