import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DELETION_CONSEQUENCES,
  DELETION_POLICY_TEXT,
  PRIVACY_ITEMS,
  PRIVACY_TEXT_REVIEWED,
} from './privacyContent';

describe('privacyContent (ATP-53)', () => {
  it('describes data and purpose for every item', () => {
    assert.ok(PRIVACY_ITEMS.length > 0);
    for (const item of PRIVACY_ITEMS) {
      assert.ok(item.title.length > 0);
      assert.ok(item.data.length > 0);
      assert.ok(item.purpose.length > 0);
    }
  });

  it('has unique item ids', () => {
    const ids = PRIVACY_ITEMS.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it('stays unreviewed until the owner approves the text', () => {
    assert.equal(PRIVACY_TEXT_REVIEWED, false);
  });

  it('warns about related vehicles, maintenances and estimates before deleting', () => {
    const text = DELETION_CONSEQUENCES.join(' ').toLowerCase();
    assert.ok(text.includes('veículos'));
    assert.ok(text.includes('manutenções'));
    assert.ok(text.includes('orçamentos'));
    assert.ok(text.includes('definitiva'));
  });

  it('states the API deletion policy (physical delete)', () => {
    assert.ok(DELETION_POLICY_TEXT.includes('definitiva'));
  });
});
