import { describe, expect, it } from 'vitest';
import { maskMatches, SyncEvent, SyncChanges } from './sync';

// The mask check (B09, D119): a masked copy of an event's text is a true mask of the stored text when each field
// is null exactly when the stored one is, keeps its code points, and differs only where a stored digit is a bullet.
const stored = {
  title: 'Card payment completed 👍',
  text: 'RM38.15 paid at Petron, ref 1234 on 12/9/2026',
  bigText: null,
};
const bullets = {
  title: 'Card payment completed 👍',
  text: 'RM••.•• paid at Petron, ref •••• on ••/•/••••',
  bigText: null,
};

describe('maskMatches', () => {
  it('accepts a mask that turns digits into bullets and keeps everything else', () => {
    expect(maskMatches(stored, bullets)).toBe(true);
  });

  it('accepts the text unmasked, when nothing was a digit', () => {
    expect(
      maskMatches(
        { title: 'Welcome', text: 'Thanks', bigText: null },
        { title: 'Welcome', text: 'Thanks', bigText: null },
      ),
    ).toBe(true);
  });

  it('refuses a change at a letter', () => {
    expect(maskMatches(stored, { ...bullets, text: bullets.text.replace('Petron', 'Petrol') })).toBe(false);
  });

  it('refuses a digit changed to another digit, or a letter changed to another letter', () => {
    expect(maskMatches(stored, { ...bullets, text: bullets.text.replace('••', '48') })).toBe(false);
    expect(maskMatches({ title: 'a', text: 'b', bigText: null }, { title: 'x', text: 'b', bigText: null })).toBe(false);
  });

  it('keeps a digit as it is, since it wasn’t masked', () => {
    expect(maskMatches(stored, { ...bullets, text: bullets.text.replace('••', '38') })).toBe(true);
  });

  it('refuses a letter hidden as a bullet: only digits are masked', () => {
    expect(
      maskMatches({ title: 'Petron', text: 'b', bigText: null }, { title: '••••••', text: 'b', bigText: null }),
    ).toBe(false);
    expect(
      maskMatches({ title: 'a', text: 'RM5 ·', bigText: null }, { title: 'a', text: 'RM• ·', bigText: null }),
    ).toBe(true);
  });

  it('refuses a mask of another length', () => {
    expect(maskMatches(stored, { ...bullets, text: bullets.text.slice(1) })).toBe(false);
  });

  it('counts code points, not UTF-16 units', () => {
    const emoji = { title: '👍 RM5', text: null, bigText: null };
    expect(maskMatches(emoji, { title: '👍 RM•', text: null, bigText: null })).toBe(true);
    expect(maskMatches(emoji, { title: '•• RM•', text: null, bigText: null })).toBe(false);
  });

  it('reads any Unicode digit, such as Arabic-Indic, as a digit that may be masked', () => {
    expect(maskMatches({ title: '٣', text: null, bigText: null }, { title: '•', text: null, bigText: null })).toBe(
      true,
    );
  });

  it('needs null exactly where the stored field is null', () => {
    expect(maskMatches({ title: 'a', text: null, bigText: null }, { title: 'a', text: '', bigText: null })).toBe(false);
    expect(maskMatches({ title: 'a', text: '', bigText: null }, { title: 'a', text: null, bigText: null })).toBe(false);
    expect(maskMatches({ title: 'a', text: null, bigText: null }, { title: 'a', text: null, bigText: null })).toBe(
      true,
    );
  });

  it('checks the big text too', () => {
    const big = { title: 'a', text: 'b', bigText: 'RM9' };
    expect(maskMatches(big, { ...big, bigText: 'RM•' })).toBe(true);
    expect(maskMatches(big, { ...big, bigText: 'RM8' })).toBe(false);
  });
});

describe('the sync event’s masked copy', () => {
  const base = {
    id: '6f1f5a4e-1b6b-5a4c-9c39-0f1d2e3a4b5c',
    package: 'my.com.tngdigital.ewallet',
    channelId: null,
    notificationKey: 'k',
    postedAt: '2026-11-01T01:00:00.000Z',
    notifiedAt: '2026-11-01T01:00:00.000Z',
    title: 'DuitNow',
    text: 'RM18.00',
    bigText: null,
    maybeOtp: false,
    dedupeKey: 'a'.repeat(64),
  };

  it('is optional, and its three fields are all there when it is sent', () => {
    expect(SyncEvent.safeParse(base).success).toBe(true);
    expect(SyncEvent.safeParse({ ...base, masked: { title: 'DuitNow', text: 'RM••.••', bigText: null } }).success).toBe(
      true,
    );
    expect(SyncEvent.safeParse({ ...base, masked: { title: 'DuitNow', text: 'RM••.••' } }).success).toBe(false);
  });
});

describe('the offline copy’s templates', () => {
  it('carry their kind, status and wording, and a version', () => {
    const page = {
      version: 7,
      more: false,
      captureApps: [],
      categories: [],
      accounts: [],
      accountNames: [],
      ownNames: null,
      templates: [
        {
          id: '6f1f5a4e-1b6b-5a4c-9c39-0f1d2e3a4b5c',
          package: 'my.com.tngdigital.ewallet',
          kind: 'out',
          ignoreReason: null,
          direction: null,
          accountId: null,
          status: 'rejected',
          title: '{any}',
          text: '{any}RM{amount}{any}',
          version: 7,
        },
      ],
    };
    expect(SyncChanges.safeParse(page).success).toBe(true);
    expect(SyncChanges.safeParse({ ...page, templates: [{ ...page.templates[0], kind: 'maybe' }] }).success).toBe(
      false,
    );
  });
});
