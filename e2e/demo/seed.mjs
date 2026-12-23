// Demo data with real photos, for development only (spec 025, D1). Run with `pnpm demo` while the stack is up.
// It talks to the API like a person would, so the photos go through the same processing as real ones; only the
// finished booking needs the database, to move its days to the past, as the browser tests do.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import pg from 'pg';

const API = process.env.DEMO_API ?? 'http://localhost:3000/v1';
const MAIL = process.env.DEMO_MAIL ?? 'http://localhost:8025/api/v1';
const ORIGIN = process.env.DEMO_ORIGIN ?? 'http://localhost:8080';
const PHOTOS = new URL('./photos/', import.meta.url);

/** Never anywhere but on this machine: production has no demo data (spec 025, R4). */
export function local(address) {
  const { hostname } = new URL(address);
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

const tag = () => randomBytes(3).toString('hex');
const photo = (id) => readFileSync(new URL(`${id}.jpg`, PHOTOS));
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
/** Only for the demo accounts on this machine, so anyone can sign in as them. */
export const PASSWORD = 'demo-cuidacola-valencia';

/** One person, with the cookie of their session. */
class Person {
  cookie = '';

  async call(method, path, body, type = 'application/json') {
    for (let attempt = 0; ; attempt += 1) {
      const response = await fetch(`${API}${path}`, {
        method,
        redirect: 'manual',
        headers: {
          origin: ORIGIN,
          cookie: this.cookie,
          ...(body === undefined ? {} : { 'content-type': type }),
        },
        body:
          body === undefined
            ? undefined
            : type === 'application/json'
              ? JSON.stringify(body)
              : body,
      });
      // The API lets five sign-ups a minute from one address; this script makes seven in a row.
      if (response.status === 429 && path === '/auth/sign-up/email' && attempt < 2) {
        await response.arrayBuffer();
        console.log('La API frena tantas altas seguidas: espero un minuto.');
        await new Promise((resolve) => setTimeout(resolve, 61_000));
        continue;
      }
      this.keep(response);
      if (!response.ok)
        throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
      return response.status === 204 ? null : response.json().catch(() => null);
    }
  }

  keep(response) {
    const cookies = response.headers.getSetCookie().map((line) => line.split(';')[0]);
    if (cookies.length) this.cookie = cookies.join('; ');
  }

  async signUp(name, email) {
    await this.call('POST', '/auth/sign-up/email', {
      email,
      password: PASSWORD,
      name,
      isAdult: true,
      acceptTerms: true,
    });
    const link = await confirmation(email);
    const response = await fetch(link, { redirect: 'manual', headers: { origin: ORIGIN } });
    this.keep(response);
  }
}

async function confirmation(email) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const found = await (
      await fetch(`${MAIL}/search?query=${encodeURIComponent(`to:${email}`)}`)
    ).json();
    const [message] = found.messages ?? [];
    if (message) {
      const body = await (await fetch(`${MAIL}/message/${message.ID}`)).json();
      const link = body.Text.match(/https?:\/\/\S+/)?.[0];
      if (link) return link;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No confirmation email for ${email}`);
}

const SITTERS = [
  {
    first: 'Lucía',
    last: 'Martín',
    postalCode: '46006',
    face: '27176310',
    home: ['5942742', '12127037', '20708738', '3116898', '7002128'],
    description:
      'Vivo junto al jardín del Turia y paseo cada tarde. He tenido perros toda la vida; ahora cuido a los de mis vecinos.',
    prices: { boarding: null, visits: 1200, walks: 950 },
    pets: ['dog'],
  },
  {
    first: 'Marc',
    last: 'Puig',
    postalCode: '46004',
    face: '34124459',
    home: ['20708738', '3116898'],
    description:
      'Trabajo desde casa y tengo un gato que se lleva bien con todos. Piso luminoso cerca del mercado de Colón.',
    prices: { boarding: 2500, visits: null, walks: 1100 },
    pets: ['dog', 'cat'],
  },
  {
    first: 'Javier',
    last: 'Sanz',
    postalCode: '46010',
    face: '5342772',
    home: ['12127037'],
    description:
      'Me acabo de jubilar y tengo todo el tiempo del mundo para paseos largos por la huerta.',
    prices: { boarding: null, visits: null, walks: 800 },
    pets: ['dog'],
  },
  {
    first: 'Elena',
    last: 'Ruiz',
    postalCode: '46005',
    face: '28949489',
    home: ['28922228', '5942742'],
    description:
      'Veterinaria en prácticas. Doy medicinas sin problema y sé leer cuando un animal está nervioso.',
    prices: { boarding: null, visits: 1000, walks: 1000 },
    pets: ['dog', 'cat'],
  },
  {
    first: 'Carmen',
    last: 'Vidal',
    postalCode: '46021',
    face: '220968',
    home: ['3116898'],
    description:
      'Salgo cada mañana a correr con mi perra; si el tuyo tiene energía, se viene con nosotras.',
    prices: { boarding: null, visits: null, walks: 900 },
    pets: ['dog'],
  },
  {
    first: 'Dani',
    last: 'Torres',
    postalCode: '46022',
    face: '5482571',
    home: ['7002128', '12127037'],
    description:
      'Casa con jardín vallado cerca de la playa. Tu perro puede quedarse unos días como uno más.',
    prices: { boarding: 2800, visits: null, walks: null },
    pets: ['dog'],
  },
];

async function sitter(person, one) {
  // An address has no accents: «Lucía» becomes «lucia».
  const plain = one.first
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
  const email = `demo-${plain}-${tag()}@example.com`;
  await person.signUp(one.first, email);
  await person.call('PUT', '/me/profile', {
    firstName: one.first,
    lastName: one.last,
    postalCode: one.postalCode,
    city: 'Valencia',
    phone: null,
  });
  await person.call('PUT', '/me/sitter', { enabled: true });
  await person.call('PUT', '/me/photo', photo(one.face), 'image/jpeg');
  await person.call('PUT', '/me/sitter-offer', {
    description: one.description,
    prices: one.prices,
    pets: one.pets,
    dogSizes: one.pets.includes('dog') ? ['small', 'medium', 'large'] : [],
    maxPets: 2,
    weekdays: EVERY_DAY,
  });
  for (const id of one.home) await person.call('POST', '/me/gallery', photo(id), 'image/jpeg');
  const [{ id }] = await database('select id from "user" where email = $1', [email]);
  return id;
}

async function database(text, values) {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
  const client = new pg.Client({
    host: '127.0.0.1',
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  });
  await client.connect();
  try {
    return (await client.query(text, values)).rows;
  } finally {
    await client.end();
  }
}

async function main() {
  if (!local(API)) {
    console.error(`pnpm demo only runs against this machine, not ${API}.`);
    process.exit(1);
  }
  // One set is enough: a second one would show every sitter twice in the search.
  const [{ n }] = await database(
    `select count(*)::int as n from "user" where email like 'demo-%@example.com'`,
  );
  if (n > 0 && !process.argv.includes('--again')) {
    console.log(
      `This machine already has the demo data (${n} accounts). For another set: pnpm demo --again`,
    );
    return;
  }
  const sitters = [];
  for (const one of SITTERS) {
    const person = new Person();
    sitters.push({ person, id: await sitter(person, one), ...one });
    console.log(`${one.first} ${one.last}`);
  }

  const owner = new Person();
  const ownerEmail = `demo-nora-${tag()}@example.com`;
  await owner.signUp('Nora', ownerEmail);
  await owner.call('PUT', '/me/profile', {
    firstName: 'Nora',
    lastName: 'Gil',
    postalCode: '46006',
    city: 'Valencia',
    phone: null,
  });
  const kira = await owner.call('POST', '/me/pets', {
    name: 'Kira',
    species: 'dog',
    size: 'medium',
    birthYear: 2019,
    notes: 'Toma una pastilla por la mañana con la comida. Le dan miedo las motos.',
  });
  await owner.call('PUT', `/me/pets/${kira.id}/photo`, photo('20893439'), 'image/jpeg');
  const miso = await owner.call('POST', '/me/pets', {
    name: 'Miso',
    species: 'cat',
    size: null,
    birthYear: 2021,
    notes: null,
  });
  await owner.call('PUT', `/me/pets/${miso.id}/photo`, photo('15603440'), 'image/jpeg');

  // A finished walk with Lucía, paid and reviewed by both, and her answer.
  const [lucia, marc] = sitters;
  const done = await owner.call('POST', '/me/bookings', {
    sitterId: lucia.id,
    service: 'walks',
    from: day(3),
    to: day(3),
    petIds: [kira.id],
    message: null,
  });
  await database(
    "update booking set status = 'accepted', from_date = $2, to_date = $2 where id = $1",
    [done.id, day(-2)],
  );
  const reference = `demo_${done.id}`;
  await database(
    `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
     values ($1, 'released', 950, 143, 807, $2)`,
    [done.id, reference],
  );
  // The ledger says the same as the payment, so the daily check finds nothing amiss (spec 022).
  for (const [kind, cents, cause] of [
    ['held', 950, 'checkout'],
    ['payout', 807, 'due'],
    ['fee', 143, 'due'],
  ]) {
    await database(
      `insert into ledger_entry (id, booking_id, kind, amount_cents, reference, cause)
       values ($1, $2, $3, $4, $5, $6)`,
      [`demo_${tag()}${tag()}`, done.id, kind, cents, reference, cause],
    );
  }
  await owner.call('POST', `/me/bookings/${done.id}/review`, {
    rating: 5,
    comment:
      'Kira volvió cansada y feliz. Me mandó fotos de cada paseo y fue puntual todos los días.',
  });
  await lucia.person.call('POST', `/me/bookings/${done.id}/review`, { rating: 5, comment: null });
  await lucia.person.call('POST', `/me/bookings/${done.id}/reviews/owner_to_sitter/reply`, {
    body: '¡Gracias, Nora! Kira es un amor. Aquí estamos para la próxima.',
  });

  // A request to Marc that is still waiting, with a few messages.
  const waiting = await owner.call('POST', '/me/bookings', {
    sitterId: marc.id,
    service: 'walks',
    from: day(5),
    to: day(7),
    petIds: [kira.id],
    message: 'Hola Marc, ¿podrías sacar a Kira por la tarde estos tres días?',
  });
  await marc.person.call('POST', `/me/bookings/${waiting.id}/messages`, {
    body: '¡Hola! Sí, por la tarde me viene perfecto. ¿Se lleva bien con otros perros?',
  });
  await owner.call('POST', `/me/bookings/${waiting.id}/messages`, {
    body: 'Con los tranquilos sí; con los que ladran mucho se pone nerviosa.',
  });

  console.log(`Nora Gil, con Kira y Miso: ${ownerEmail} · contraseña ${PASSWORD}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
