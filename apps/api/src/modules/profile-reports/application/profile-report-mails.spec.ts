import { describe, expect, it } from 'vitest';
import type { ProfileOutcome } from '../domain/profile-report.js';
import {
  profileMeasureMail,
  profileReportDecidedMail,
  profileRestoredMail,
} from './profile-report-mails.js';

const at = new Date('2026-12-17T10:00:00Z');
const reason = 'Se ve el portal.';
const url = 'https://example.com/account';

describe('what the reporter is told', () => {
  it.each<[ProfileOutcome[], RegExp, RegExp]>([
    [['gallery_removed'], /^Hemos retirado fotos/, /retirar una o varias fotos de su galería\./],
    [
      ['photo_removed', 'gallery_removed'],
      /^Hemos retirado fotos/,
      /retirar su foto y retirar fotos de su galería\. La ficha no saldrá en la búsqueda/,
    ],
    [
      ['photo_removed', 'hidden'],
      /^Hemos ocultado/,
      /retirar su foto y ocultarla hasta que el cuidador la corrija\.\n/,
    ],
    [
      ['hidden', 'gallery_removed'],
      /^Hemos ocultado/,
      /retirar fotos de su galería y ocultarla hasta que el cuidador la corrija\.\n/,
    ],
  ])('%s', (outcomes, subject, text) => {
    const mail = profileReportDecidedMail('eva@example.com', outcomes, at, reason);
    expect(mail.subject).toMatch(subject);
    expect(mail.text).toMatch(text);
    expect(mail.text).toContain(reason);
  });
});

describe('what the sitter is told', () => {
  const told = (
    hidden: ('name' | 'description')[],
    photoRemoved: boolean,
    galleryRemoved: number,
  ) =>
    profileMeasureMail('vera@example.com', { hidden, photoRemoved, galleryRemoved }, reason, url);

  it('says how many photos of the gallery, and that this does not hide the profile', () => {
    expect(told([], false, 1).subject).toBe('Hemos retirado una foto de tu galería');
    const { subject, text } = told([], false, 3);
    expect(subject).toBe('Hemos retirado 3 fotos de tu galería');
    expect(text).toMatch(/no oculta tu ficha/);
    expect(text).not.toMatch(/no sales en la búsqueda/);
  });

  it('does not say that it is still seen when another measure goes with it', () => {
    expect(told([], true, 2).text).not.toMatch(/no oculta tu ficha/);
    expect(told([], true, 2).text).toMatch(/no sales en la búsqueda/);
    expect(told(['name'], false, 2).text).not.toMatch(/no oculta tu ficha/);
  });

  it('says nothing of the gallery when it was not touched', () => {
    expect(told(['name'], true, 0).text).not.toMatch(/galería/);
    const lifted = { hidden: true, photo: false, gallery: false };
    expect(profileRestoredMail('vera@example.com', lifted, reason, url).text).not.toMatch(
      /galería/,
    );
  });
});
