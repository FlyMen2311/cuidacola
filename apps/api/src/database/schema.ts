import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true });
const stamps = {
  createdAt: time('created_at').notNull().defaultNow(),
  updatedAt: time('updated_at').notNull().defaultNow(),
};

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  // Email sign-ups write them in the same insert, so none exists without consent. An account made
  // with Google starts without them and can do nothing until it gives them (spec 002).
  termsVersion: text('terms_version'),
  termsAcceptedAt: time('terms_accepted_at'),
  adultConfirmedAt: time('adult_confirmed_at'),
  // Set on the nameless account that keeps what the law makes us keep after someone deletes theirs.
  deletedAt: time('deleted_at'),
  ...stamps,
});

/**
 * A complaint about the care of a booking, opened after it and before the money is handed over. While
 * it exists the money stays held; deciding it is the administrators' work (spec 010).
 */
export const dispute = pgTable('dispute', {
  bookingId: text('booking_id')
    .primaryKey()
    .references(() => booking.id, { onDelete: 'cascade' }),
  openedBy: text('opened_by').notNull(),
  reason: text('reason').notNull(),
  description: text('description').notNull(),
  // open, then resolved by an administrator.
  status: text('status').notNull().default('open'),
  // The other side may give their version until then.
  respondBy: time('respond_by').notNull(),
  response: text('response'),
  respondedAt: time('responded_at'),
  ...stamps,
});

/**
 * Pictures that prove what each side says (spec 010, FR-007). The files are private: they are kept
 * under their own prefix and only handed out through addresses that expire.
 */
export const disputePhoto = pgTable(
  'dispute_photo',
  {
    id: text('id').primaryKey(),
    bookingId: text('booking_id')
      .notNull()
      .references(() => dispute.bookingId, { onDelete: 'cascade' }),
    // Who added it: the owner or the sitter.
    side: text('side').notNull(),
    key: text('key').notNull(),
    ...stamps,
  },
  (table) => [index('dispute_photo_booking_idx').on(table.bookingId)],
);

/**
 * What was decided about the money of a disputed booking, by whom and why. Append-only: a trigger refuses
 * to change or delete a row, and nothing here points at the booking or the person by a key that could
 * remove it, so the record outlives the accounts it speaks about (spec 010, FR-010).
 */
export const disputeDecision = pgTable(
  'dispute_decision',
  {
    id: text('id').primaryKey(),
    bookingId: text('booking_id').notNull(),
    decidedBy: text('decided_by').notNull(),
    // 1 for the first decision; 2 for the review by another person, which is final.
    round: integer('round').notNull().default(1),
    outcome: text('outcome').notNull(),
    refundCents: integer('refund_cents').notNull(),
    amountCents: integer('amount_cents').notNull(),
    reason: text('reason').notNull(),
    decidedAt: time('decided_at').notNull().defaultNow(),
  },
  (table) => [index('dispute_decision_booking_idx').on(table.bookingId)],
);

/**
 * What an administrator decided about a report, with the reason. Never edited or erased: a trigger
 * stops it, and nothing here points at the accounts, so the record outlives them (spec 011).
 */
export const reportDecision = pgTable(
  'report_decision',
  {
    id: text('id').primaryKey(),
    reportId: text('report_id').notNull(),
    subjectId: text('subject_id').notNull(),
    decidedBy: text('decided_by').notNull(),
    outcome: text('outcome').notNull(),
    reason: text('reason').notNull(),
    // Only for a suspension; empty means until someone lifts it.
    suspendedUntil: time('suspended_until'),
    decidedAt: time('decided_at').notNull().defaultNow(),
  },
  (table) => [index('report_decision_report_idx').on(table.reportId)],
);

/** Someone who cannot use the service for a while, or until an administrator lifts it. */
export const suspension = pgTable(
  'suspension',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    reportId: text('report_id').notNull(),
    reason: text('reason').notNull(),
    until: time('until'),
    liftedAt: time('lifted_at'),
    ...stamps,
  },
  (table) => [index('suspension_user_idx').on(table.userId)],
);

/** What a suspended person says about it, asked for through the link in the email they got. One per suspension. */
export const appeal = pgTable(
  'appeal',
  {
    id: text('id').primaryKey(),
    suspensionId: text('suspension_id')
      .notNull()
      .references(() => suspension.id, { onDelete: 'cascade' }),
    statement: text('statement').notNull(),
    // 'open' until another administrator decides it ('decided', for good), or until the suspension is
    // lifted without waiting for it ('closed').
    status: text('status').notNull().default('open'),
    ...stamps,
  },
  (table) => [uniqueIndex('appeal_one_per_suspension_idx').on(table.suspensionId)],
);

/** The decision about an appeal. Never edited or erased, and nothing points at the accounts. */
export const appealDecision = pgTable('appeal_decision', {
  id: text('id').primaryKey(),
  appealId: text('appeal_id').notNull(),
  decidedBy: text('decided_by').notNull(),
  outcome: text('outcome').notNull(),
  reason: text('reason').notNull(),
  decidedAt: time('decided_at').notNull().defaultNow(),
});

/**
 * Who lifted a suspension from the panel, and why (spec 028). Append-only, by triggers in the migration, and
 * with no foreign keys: it stays when the account goes.
 */
export const suspensionLift = pgTable(
  'suspension_lift',
  {
    id: text('id').primaryKey(),
    suspensionId: text('suspension_id').notNull(),
    liftedBy: text('lifted_by').notNull(),
    reason: text('reason').notNull(),
    liftedAt: time('lifted_at').notNull(),
  },
  (table) => [uniqueIndex('suspension_lift_one_per_suspension_idx').on(table.suspensionId)],
);

/**
 * Sign-in attempts counted by Better Auth, kept here so that a restart does not give everyone a new
 * allowance and several copies of the API share one count. The names are the ones it expects.
 */
export const rateLimit = pgTable('rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
});

/** Requests per address and kind, in fixed windows, for the whole API (spec 002, T022). */
export const apiRateLimit = pgTable('api_rate_limit', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  windowStartedAt: time('window_started_at').notNull(),
});

/** Who may use the administration panel. There is no screen to add someone: it is done in the database. */
export const admin = pgTable('admin', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  ...stamps,
});

const owner = () =>
  text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' });

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    token: text('token').notNull().unique(),
    expiresAt: time('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    ...stamps,
  },
  (table) => [index('session_user_idx').on(table.userId)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: time('access_token_expires_at'),
    refreshTokenExpiresAt: time('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    ...stamps,
  },
  (table) => [
    index('account_user_idx').on(table.userId),
    uniqueIndex('account_provider_idx').on(table.providerId, table.accountId),
  ],
);

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: time('expires_at').notNull(),
    ...stamps,
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);

export const profile = pgTable(
  'profile',
  {
    userId: owner().primaryKey(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    postalCode: text('postal_code').notNull(),
    city: text('city').notNull(),
    phone: text('phone'),
    sitterEnabled: boolean('sitter_enabled').notNull().default(false),
    photoKey: text('photo_key'),
    ...stamps,
  },
  (table) => [index('profile_postal_code_idx').on(table.postalCode)],
);

export const sitterOffer = pgTable('sitter_offer', {
  userId: owner().primaryKey(),
  description: text('description').notNull(),
  boardingCents: integer('boarding_cents'),
  visitCents: integer('visit_cents'),
  walkCents: integer('walk_cents'),
  pets: text('pets').array().notNull(),
  dogSizes: text('dog_sizes').array().notNull(),
  maxPets: integer('max_pets').notNull(),
  weekdays: integer('weekdays').array().notNull(),
  ...stamps,
});

export const pet = pgTable(
  'pet',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    name: text('name').notNull(),
    species: text('species').notNull(),
    size: text('size'),
    birthYear: integer('birth_year'),
    notes: text('notes'),
    photoKey: text('photo_key'),
    ...stamps,
  },
  (table) => [index('pet_owner_idx').on(table.userId)],
);

const point = customType<{ data: string }>({ dataType: () => 'geography(Point, 4326)' });

/** Where each Spanish postal code is, to measure how near a sitter is. */
export const postalArea = pgTable(
  'postal_area',
  { code: text('code').primaryKey(), location: point('location').notNull() },
  (table) => [index('postal_area_location_idx').using('gist', table.location)],
);

const party = (name: string) =>
  text(name)
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' });

export const booking = pgTable(
  'booking',
  {
    id: text('id').primaryKey(),
    ownerId: party('owner_id'),
    sitterId: party('sitter_id'),
    service: text('service').notNull(),
    fromDate: date('from_date').notNull(),
    toDate: date('to_date').notNull(),
    status: text('status').notNull(),
    // As they were when the booking was asked for.
    pets: jsonb('pets').notNull(),
    message: text('message'),
    unitCents: integer('unit_cents').notNull(),
    totalCents: integer('total_cents').notNull(),
    // Set when it is cancelled: who did it, the day in Madrid, and what goes back to the owner by the
    // policy of that day (spec 010). Kept as it was decided, so a later change never moves it.
    cancelledBy: text('cancelled_by'),
    cancelledOn: date('cancelled_on'),
    refundCents: integer('refund_cents'),
    // The sitter was reminded to answer (spec 045), once.
    answerReminderSentAt: timestamp('answer_reminder_sent_at', { withTimezone: true }),
    // When the sitter accepted: the owner has 24 hours from then to pay (spec 008b). The two marks below keep
    // the reminder and the lapse notice from going out twice.
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    payReminderSentAt: timestamp('pay_reminder_sent_at', { withTimezone: true }),
    lapseNoticeSentAt: timestamp('lapse_notice_sent_at', { withTimezone: true }),
    // Both sides were invited to review (spec 046), once.
    careOverSentAt: timestamp('care_over_sent_at', { withTimezone: true }),
    // Up to when each side has read the chat.
    ownerReadAt: time('owner_read_at'),
    sitterReadAt: time('sitter_read_at'),
    ...stamps,
  },
  (table) => [
    index('booking_owner_idx').on(table.ownerId),
    index('booking_sitter_idx').on(table.sitterId),
  ],
);

export const chatMessage = pgTable(
  'chat_message',
  {
    id: text('id').primaryKey(),
    bookingId: text('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'cascade' }),
    senderId: party('sender_id'),
    body: text('body').notNull(),
    // The moment of saving, not of the start of the transaction, which may have waited.
    sentAt: time('sent_at').notNull().default(sql`clock_timestamp()`),
  },
  (table) => [
    index('chat_message_booking_idx').on(table.bookingId, table.sentAt),
    index('chat_message_sender_idx').on(table.senderId),
  ],
);

export const review = pgTable(
  'review',
  {
    id: text('id').primaryKey(),
    bookingId: text('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'cascade' }),
    authorId: party('author_id'),
    subjectId: party('subject_id'),
    // Who wrote it about whom: the owner about the sitter, or the other way round.
    direction: text('direction').notNull(),
    rating: integer('rating').notNull(),
    comment: text('comment'),
    // Measures of the team (spec 017). Hidden, the stars still count; withdrawn, nothing does.
    commentHiddenAt: time('comment_hidden_at'),
    withdrawnAt: time('withdrawn_at'),
    ...stamps,
  },
  (table) => [
    // One each, whatever arrives at the same time.
    uniqueIndex('review_one_per_side_idx').on(table.bookingId, table.direction),
    index('review_subject_idx').on(table.subjectId, table.direction),
    index('review_author_idx').on(table.authorId),
    check('review_rating_range', sql`${table.rating} between 1 and 5`),
  ],
);

/** The answer of the person a review is about (spec 016). One per review; it goes with the review or its author. */
export const reviewReply = pgTable(
  'review_reply',
  {
    id: text('id').primaryKey(),
    reviewId: text('review_id')
      .notNull()
      .references(() => review.id, { onDelete: 'cascade' }),
    authorId: party('author_id'),
    body: text('body').notNull(),
    // Set when someone from the team hides it after a report; a hidden answer is shown nowhere.
    hiddenAt: time('hidden_at'),
    ...stamps,
  },
  (table) => [
    // One each, whatever arrives at the same time.
    uniqueIndex('review_reply_one_per_review_idx').on(table.reviewId),
    index('review_reply_author_idx').on(table.authorId),
  ],
);

/**
 * What the public profile of a sitter showed when someone reported it: they may change it before the
 * team looks (spec 018, FR-003). Reports made while it does not change share the same copy.
 */
export const profileCopy = pgTable(
  'profile_copy',
  {
    id: text('id').primaryKey(),
    sitterId: text('sitter_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    firstName: text('first_name').notNull(),
    lastInitial: text('last_initial').notNull(),
    city: text('city').notNull(),
    description: text('description').notNull(),
    // Another file, apart from the public ones: the original goes away when they change their photo.
    photoKey: text('photo_key'),
    createdAt: time('created_at').notNull().defaultNow(),
  },
  (table) => [index('profile_copy_sitter_idx').on(table.sitterId)],
);

/** The photos of the home and the care that a sitter adds to their profile, apart from that of their face (spec 019). */
export const galleryPhoto = pgTable(
  'gallery_photo',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // The first one is the main one. Not unique: they all change at once when the sitter arranges them.
    position: integer('position').notNull(),
    // The big one. The small one has the same name with an ending of its own.
    photoKey: text('photo_key').notNull().unique(),
    // Of the big one, to leave its place in the page before it loads.
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    caption: text('caption'),
    createdAt: time('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('gallery_photo_user_idx').on(table.userId, table.position),
    check('gallery_photo_size', sql`${table.width} > 0 and ${table.height} > 0`),
  ],
);

/** The gallery in the copy of a reported profile: private files of its own, like the photo of the copy. */
export const profileCopyPhoto = pgTable(
  'profile_copy_photo',
  {
    copyId: text('copy_id')
      .notNull()
      .references(() => profileCopy.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    photoKey: text('photo_key').notNull(),
    caption: text('caption'),
  },
  (table) => [
    primaryKey({ columns: [table.copyId, table.position] }),
    // Two copies can show the same file, which goes away with the last one.
    index('profile_copy_photo_key_idx').on(table.photoKey),
  ],
);

/**
 * The photos of a gallery that the team removed. The same file is not accepted again, neither here nor
 * as the photo of the profile, until somebody else of the team undoes it.
 */
export const removedPhoto = pgTable(
  'removed_photo',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    photoHash: text('photo_hash').notNull(),
    reason: text('reason').notNull(),
    removedBy: text('removed_by').notNull(),
    removedAt: time('removed_at').notNull().defaultNow(),
    // When the sitter closed the notice: there is nothing to correct that would take it away.
    seenAt: time('seen_at'),
  },
  (table) => [primaryKey({ columns: [table.userId, table.photoHash] })],
);

/**
 * What the team did about a profile and is still in force (spec 018). It is hidden only while the name
 * or the presentation says what it said here, so correcting it is enough to be seen again.
 */
export const profileMeasure = pgTable(
  'profile_measure',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    // As it was shown: the first name and the initial of the last one.
    hiddenName: text('hidden_name'),
    hiddenDescription: text('hidden_description'),
    hiddenBy: text('hidden_by'),
    hiddenAt: time('hidden_at'),
    hiddenReason: text('hidden_reason'),
    // Of the photo that was removed, so that the same file is not accepted again.
    photoHash: text('photo_hash'),
    photoBy: text('photo_by'),
    photoAt: time('photo_at'),
    photoReason: text('photo_reason'),
    ...stamps,
  },
  (table) => [
    check(
      'profile_measure_hidden',
      sql`num_nonnulls(${table.hiddenBy}, ${table.hiddenAt}, ${table.hiddenReason}) = case when num_nonnulls(${table.hiddenName}, ${table.hiddenDescription}) > 0 then 3 else 0 end`,
    ),
    check(
      'profile_measure_photo',
      sql`num_nonnulls(${table.photoHash}, ${table.photoBy}, ${table.photoAt}, ${table.photoReason}) in (0, 4)`,
    ),
  ],
);

/**
 * Someone says a review, the answer to one or the profile of a sitter should not be there (specs 016 to
 * 018). Anyone who can see it may, with an account or leaving a name and an email. Apart from `report`,
 * which is about a person and a booking.
 */
export const textReport = pgTable(
  'text_report',
  {
    id: text('id').primaryKey(),
    // One of the three.
    replyId: text('reply_id').references(() => reviewReply.id, { onDelete: 'cascade' }),
    reviewId: text('review_id').references(() => review.id, { onDelete: 'cascade' }),
    sitterId: text('sitter_id').references(() => user.id, { onDelete: 'cascade' }),
    // Only of a profile: what it showed. Erased some time after the decision, before the report.
    copyId: text('copy_id').references(() => profileCopy.id, { onDelete: 'set null' }),
    reporterId: text('reporter_id').references(() => user.id, { onDelete: 'cascade' }),
    // Only of who reports without an account; erased some time after the decision.
    name: text('name'),
    email: text('email'),
    reason: text('reason').notNull(),
    details: text('details'),
    // 'open' until an administrator decides about the text, which closes all of its reports.
    status: text('status').notNull().default('open'),
    ...stamps,
  },
  (table) => [
    check(
      'text_report_one_text',
      sql`num_nonnulls(${table.replyId}, ${table.reviewId}, ${table.sitterId}) = 1`,
    ),
    check(
      'text_report_copy_of_profile',
      sql`${table.copyId} is null or ${table.sitterId} is not null`,
    ),
    uniqueIndex('text_report_reply_account_idx').on(table.replyId, table.reporterId),
    uniqueIndex('text_report_reply_email_idx').on(table.replyId, table.email),
    uniqueIndex('text_report_review_account_idx').on(table.reviewId, table.reporterId),
    uniqueIndex('text_report_review_email_idx').on(table.reviewId, table.email),
    // A profile changes, so it can be reported again once the last report is decided.
    uniqueIndex('text_report_profile_account_idx')
      .on(table.sitterId, table.reporterId)
      .where(sql`${table.status} = 'open'`),
    uniqueIndex('text_report_profile_email_idx')
      .on(table.sitterId, table.email)
      .where(sql`${table.status} = 'open'`),
    index('text_report_sitter_idx').on(table.sitterId),
    index('text_report_copy_idx').on(table.copyId),
    index('text_report_reporter_idx').on(table.reporterId),
  ],
);

/**
 * What an administrator decided about a review, an answer or a profile, with the reason. Never edited
 * or erased: a trigger stops it, and nothing here points at the text or the accounts, so the record
 * outlives them.
 */
export const textDecision = pgTable(
  'text_decision',
  {
    id: text('id').primaryKey(),
    // reply, review or profile; then the id is that of the sitter.
    target: text('target').notNull(),
    targetId: text('target_id').notNull(),
    decidedBy: text('decided_by').notNull(),
    // An answer: hidden, kept or restored. A review: comment_hidden, withdrawn, kept or restored. A
    // profile: photo_removed, gallery_removed, hidden, suspended, kept or restored.
    outcome: text('outcome').notNull(),
    reason: text('reason').notNull(),
    // Why a review was withdrawn: not_this_care, fake or pressured.
    cause: text('cause'),
    // The stars of the review, to watch that bad ones are not the only ones withdrawn.
    rating: integer('rating'),
    decidedAt: time('decided_at').notNull().defaultNow(),
  },
  (table) => [
    index('text_decision_target_idx').on(table.target, table.targetId),
    check(
      'text_decision_cause',
      sql`(${table.outcome} = 'withdrawn') = (${table.cause} is not null)`,
    ),
  ],
);

export const report = pgTable(
  'report',
  {
    id: text('id').primaryKey(),
    bookingId: text('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'cascade' }),
    reporterId: party('reporter_id'),
    subjectId: party('subject_id'),
    reason: text('reason').notNull(),
    details: text('details'),
    // For whoever moderates: open until someone looks at it.
    status: text('status').notNull().default('open'),
    ...stamps,
  },
  (table) => [
    uniqueIndex('report_one_per_person_idx').on(table.bookingId, table.reporterId),
    index('report_subject_idx').on(table.subjectId),
    index('report_reporter_idx').on(table.reporterId),
  ],
);

/** Someone who does not want to deal with someone else: neither can ask the other for a booking. */
export const block = pgTable(
  'block',
  {
    // Its own id, so the person who blocked never needs the account id of the other.
    id: text('id').primaryKey(),
    blockerId: party('blocker_id'),
    blockedId: party('blocked_id'),
    createdAt: time('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('block_pair_idx').on(table.blockerId, table.blockedId),
    index('block_blocked_idx').on(table.blockedId),
  ],
);

export const payment = pgTable('payment', {
  // A payment keeps its booking: deleting it is refused, so a payment and its entries in the ledger never come apart
  // (spec 022, FR-011). Deleting an account hands such bookings to the anonymous account first.
  bookingId: text('booking_id')
    .primaryKey()
    .references(() => booking.id, { onDelete: 'restrict' }),
  // pending while the owner pays on the gateway's page, then held; then released to the sitter, refunded to the
  // owner, or split when a cancellation is partial.
  status: text('status').notNull(),
  amountCents: integer('amount_cents').notNull(),
  // What went back to the owner; the fee and the payout are of what stayed.
  refundCents: integer('refund_cents').notNull().default(0),
  feeCents: integer('fee_cents').notNull(),
  payoutCents: integer('payout_cents').notNull(),
  reference: text('reference').notNull(),
  ...stamps,
});

/**
 * Every movement of the money of a booking, once (spec 022). Only inserted: a trigger refuses to change or erase
 * it, and it points at no booking or account, so deleting them leaves it whole. It holds no personal data.
 */
export const ledgerEntry = pgTable(
  'ledger_entry',
  {
    id: text('id').primaryKey(),
    bookingId: text('booking_id').notNull(),
    // held from the owner; payout to the sitter; fee of Cuidacola; refund to the owner; correction of another entry.
    kind: text('kind').notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull().default('EUR'),
    // The gateway's charge the movement belongs to.
    reference: text('reference').notNull(),
    // The rule or decision that moved it: checkout, due, cancellation, dispute, duplicate, late, opening, correction.
    cause: text('cause').notNull(),
    decisionId: text('decision_id'),
    // In a correction, the entry it compensates.
    corrects: text('corrects').references((): AnyPgColumn => ledgerEntry.id),
    createdAt: time('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('ledger_entry_booking_idx').on(table.bookingId),
    // Each charge is held, paid out, charged a fee and refunded at most once: a repeat writes nothing.
    uniqueIndex('ledger_entry_once_idx')
      .on(table.reference, table.kind)
      .where(sql`${table.kind} <> 'correction'`),
    uniqueIndex('ledger_entry_correction_idx').on(table.corrects),
    check('ledger_entry_amount', sql`${table.amountCents} > 0`),
    check('ledger_entry_currency', sql`${table.currency} in ('EUR')`),
    check(
      'ledger_entry_kind',
      sql`${table.kind} in ('held', 'payout', 'fee', 'refund', 'correction')`,
    ),
    check(
      'ledger_entry_cause',
      sql`${table.cause} in ('checkout', 'due', 'cancellation', 'dispute', 'duplicate', 'late', 'opening', 'correction')`,
    ),
    check(
      'ledger_entry_correction',
      sql`(${table.kind} = 'correction') = (${table.corrects} is not null)`,
    ),
  ],
);

// The sitter's account at the payment provider: only its id, never bank or identity data.
export const payoutAccount = pgTable('payout_account', {
  userId: owner().primaryKey(),
  stripeAccountId: text('stripe_account_id').notNull().unique(),
  // Whether the provider says it can receive transfers and pay out to the bank.
  active: boolean('active').notNull().default(false),
  ...stamps,
});
