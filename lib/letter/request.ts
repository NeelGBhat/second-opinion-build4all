/**
 * A letter asking the billing office for an itemized statement, for people who only have a summary bill.
 * Placeholders in [brackets] are for the patient to fill in; nothing is sent.
 */
import { t, type Locale } from '../i18n';

export function buildRequestLetter(locale: Locale): string {
  return [
    t(locale, 'letter.sender'), '', t(locale, 'letter.date_placeholder'), '',
    t(locale, 'letter.to', { hospital: t(locale, 'letter.hospital_placeholder') }),
    t(locale, 'letter.account'), t(locale, 'letter.dates_unknown'), '',
    t(locale, 'req.subject'), '', t(locale, 'letter.greeting'), '',
    t(locale, 'req.ask'), '', t(locale, 'req.include'),
    ...[1, 2, 3, 4].map((n) => `${n}. ${t(locale, `req.item_${n}`)}`), '',
    t(locale, 'req.assist'), '', t(locale, 'req.hold'), '',
    t(locale, 'letter.closing'), t(locale, 'letter.signature'),
  ].join('\n');
}
