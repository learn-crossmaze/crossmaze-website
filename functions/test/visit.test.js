import { test } from 'node:test';
import assert from 'node:assert/strict';
import { channelOf, cleanVisit, visitText } from '../lib/visit.js';
import { validateSubmission } from '../lib/forms.js';
import { buildPayload } from '../lib/litmus.js';
import { litmusFailureEmail } from '../lib/alerts.js';

const NOW = Date.parse('2026-12-19T10:00:00Z');

test('each kind of visit gets its plain label', () => {
  assert.equal(channelOf({ clickId: 'google' }), 'Google ads');
  assert.equal(channelOf({ utm: { source: 'google', medium: 'cpc' } }), 'Google ads');
  assert.equal(channelOf({ utm: { source: 'google', medium: 'organic' } }), 'Google search');
  assert.equal(channelOf({ referrer: 'www.google.co.in' }), 'Google search');
  assert.equal(channelOf({ utm: { source: 'facebook', medium: 'paid' }, clickId: 'facebook' }), 'Facebook or Instagram ads');
  assert.equal(channelOf({ utm: { source: 'ig', medium: 'paid_social' } }), 'Facebook or Instagram ads');
  assert.equal(channelOf({ clickId: 'facebook', referrer: 'l.instagram.com' }), 'Social media');
  assert.equal(channelOf({ referrer: 'lm.facebook.com' }), 'Social media');
  assert.equal(channelOf({ utm: { source: 'whatsapp' } }), 'Social media');
  assert.equal(channelOf({ utm: { source: 'poster', medium: 'qr', campaign: 'crossmaze-neotown' } }), 'Poster (QR code)');
  assert.equal(channelOf({ clickId: 'microsoft' }), 'Online ads');
  assert.equal(channelOf({ utm: { source: 'newsletter' } }), 'A link the school shared');
  assert.equal(channelOf({ referrer: 'www.bing.com' }), 'Another search engine');
  assert.equal(channelOf({ referrer: 'www.justdial.com' }), 'Another website');
  assert.equal(channelOf({ landing: '/branch' }), 'Direct or unknown');
});

test('a visit is checked, cut to size and labelled; anything wrong is dropped', () => {
  const visit = cleanVisit(
    {
      landing: '/branch/crossmaze-neotown?utm_source=google',
      referrer: 'WWW.Google.com',
      utm: { source: ' google ', medium: 'cpc', campaign: 'x'.repeat(300), evil: 'no' },
      clickId: 'google',
      firstSeenAt: '2026-12-01T08:00:00.000Z',
      extra: 'ignored',
    },
    NOW,
  );
  assert.deepEqual(visit, {
    landing: '/branch/crossmaze-neotown?utm_source=google',
    referrer: 'www.google.com',
    utm: { source: 'google', medium: 'cpc', campaign: 'x'.repeat(100) },
    clickId: 'google',
    firstSeenAt: '2026-12-01T08:00:00.000Z',
    channel: 'Google ads',
  });
  assert.equal(cleanVisit(undefined), undefined);
  assert.equal(cleanVisit('google'), undefined);
  assert.equal(cleanVisit([]), undefined);
  assert.equal(cleanVisit({ landing: 'https://evil.example/', referrer: 'not a host', clickId: 'tiktok' }), undefined);
  assert.equal(cleanVisit({ landing: '//evil.example/x' }), undefined);
  const odd = cleanVisit({ referrer: 'www.justdial.com', firstSeenAt: '2020-01-01T00:00:00Z', utm: 'x' }, NOW);
  assert.deepEqual(odd, { referrer: 'www.justdial.com', channel: 'Another website' });
  assert.equal(cleanVisit({ utm: { campaign: 'a\u0000b\u202ec' } }, NOW).utm.campaign, 'abc');
});

test('the visit goes with the submission to LITMUS and into the admins’ email', () => {
  const body = {
    form_type: 'admission_enquiry',
    parent_name: 'Asha',
    phone: '9876543210',
    child_name: 'Ravi',
    child_age: '3 years',
    program: 'Nursery',
    branch: 'Crossmaze – Neotown',
    page: '/contact',
    visit: { landing: '/our-programs', utm: { source: 'google', medium: 'cpc', campaign: 'admissions' } },
  };
  const result = validateSubmission(body);
  assert.equal(result.ok, true);
  assert.equal(result.visit.channel, 'Google ads');
  const payload = buildPayload('abc123', { type: result.type, data: result.data, page: result.page, visit: result.visit });
  assert.deepEqual(payload.source, {
    site: 'www.crossmaze.in',
    page: '/contact',
    landing: '/our-programs',
    utm: { source: 'google', medium: 'cpc', campaign: 'admissions' },
    channel: 'Google ads',
  });
  // Without one, LITMUS gets what it always did.
  assert.deepEqual(buildPayload('abc', { type: 'admission_enquiry', data: {}, page: '/' }).source, { site: 'www.crossmaze.in', page: '/' });
  assert.equal(validateSubmission({ ...body, visit: undefined }).visit, undefined);

  assert.equal(visitText(result.visit), 'Google ads (campaign: admissions; first page: /our-programs)');
  assert.equal(visitText({ channel: 'Another website', referrer: 'www.justdial.com' }), 'Another website (from www.justdial.com)');
  assert.equal(visitText(undefined), '');
  const email = litmusFailureEmail({ id: 'x', type: 'admission_enquiry', data: result.data, page: '/contact', visit: { channel: 'Social <b>', landing: '/' } });
  assert.match(email.text, /Came from: Social <b> \(first page: \/\)/);
  assert.match(email.html, /Came from<\/th><td>Social &lt;b&gt;/);
  assert.doesNotMatch(litmusFailureEmail({ id: 'x', type: 'admission_enquiry', data: result.data }).text, /Came from/);
});
