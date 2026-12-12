import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { NotificationPreference } from '@/services/api';

import { applyPreferencePatchLocally } from './preferencesPatch';

function pref(
  partial: Partial<NotificationPreference> & Pick<NotificationPreference, 'eventType'>
): NotificationPreference {
  return {
    inAppEnabled: true,
    pushEnabled: true,
    isDefault: true,
    ...partial,
  };
}

describe('preferencesPatch', () => {
  it('applies optimistic toggle and clears isDefault for the target event', () => {
    const items = [
      pref({ eventType: 'MAINTENANCE_CREATED' }),
      pref({ eventType: 'ESTIMATE_CREATED', pushEnabled: false }),
    ];

    const next = applyPreferencePatchLocally(items, 'MAINTENANCE_CREATED', {
      inAppEnabled: false,
    });

    assert.equal(next[0]?.inAppEnabled, false);
    assert.equal(next[0]?.pushEnabled, true);
    assert.equal(next[0]?.isDefault, false);
    assert.equal(next[1]?.pushEnabled, false);
    assert.equal(next[1]?.isDefault, true);
  });
});
