import assert from 'node:assert/strict';
import test from 'node:test';
import { isSafeUri, sanitizeSearchQuery, sanitizeTag, sanitizeText } from '../src/shared/utils/sanitize';
import {
  validateAttachment,
  validateCreatePrivateConversationInput,
  validateSafetyReport,
  validateSendMessageInput,
} from '../src/shared/utils/validation';

test('sanitizeText strips HTML tags, control chars, and zero-width chars', () => {
  const dirty = '<script>alert(1)</script>  Halo\u200B  dunia\u0007\n\n\nBaris dua  ';
  const clean = sanitizeText(dirty, { maxLength: 100 });
  assert.equal(clean, 'alert(1) Halo dunia\n\nBaris dua');
});

test('sanitizeTag normalizes hashtags and whitespace', () => {
  assert.equal(sanitizeTag('#Dryfit Lari!!'), 'dryfit-lari');
});

test('sanitizeSearchQuery strips newlines and limits length', () => {
  assert.equal(sanitizeSearchQuery('  RFQ-2026\n001  '), 'RFQ-2026 001');
});

test('isSafeUri blocks javascript/data-text schemes and allows https/file/deep-link', () => {
  assert.equal(isSafeUri('javascript:alert(1)'), false);
  assert.equal(isSafeUri('data:text/html,<script>'), false);
  assert.equal(isSafeUri('https://example.com/img.png'), true);
  assert.equal(isSafeUri('file:///tmp/mockup.png'), true);
  assert.equal(isSafeUri('threadkonveksi://thread/t1'), true);
});

test('validateAttachment enforces size limit, safe URI, and allowed MIME types', () => {
  const tooBig = validateAttachment(
    {
      id: 'a1',
      kind: 'document',
      name: 'desain.pdf',
      uri: 'file:///desain.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 15 * 1024 * 1024,
    },
    10 * 1024 * 1024,
  );
  assert.equal(tooBig.ok, false);

  const badScheme = validateAttachment(
    {
      id: 'a2',
      kind: 'image',
      name: 'xss.png',
      uri: 'javascript:alert(1)',
      mimeType: 'image/png',
      sizeBytes: 1024,
    },
    10 * 1024 * 1024,
  );
  assert.equal(badScheme.ok, false);

  const valid = validateAttachment(
    {
      id: 'a3',
      kind: 'document',
      name: '<b>size-chart.pdf</b>',
      uri: 'file:///size-chart.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 250_000,
    },
    10 * 1024 * 1024,
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.name, 'size-chart.pdf');
  }
});

test('validateSendMessageInput rejects empty messages without attachments or payloads', () => {
  const res = validateSendMessageInput(
    { conversationId: 'conv_1', body: '   \u200B   ' },
    10 * 1024 * 1024,
  );
  assert.equal(res.ok, false);
});

test('validateCreatePrivateConversationInput enforces group title for >1 other user', () => {
  const missingTitle = validateCreatePrivateConversationInput(
    { participantIds: ['u_sari', 'u_bayu'] },
    'u_rina',
  );
  assert.equal(missingTitle.ok, false);

  const okGroup = validateCreatePrivateConversationInput(
    { participantIds: ['u_sari', 'u_bayu'], title: 'Tim Event' },
    'u_rina',
  );
  assert.equal(okGroup.ok, true);
});

test('validateSafetyReport requires at least 10 characters of details', () => {
  assert.equal(validateSafetyReport('spam', 'pendek').ok, false);
  assert.equal(validateSafetyReport('spam', 'Mengirim tautan promosi berulang kali').ok, true);
});
