import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { notificationEventLabel } from './eventLabels';

describe('notificationEventLabel', () => {
  it('maps catalog events to Portuguese labels', () => {
    assert.equal(notificationEventLabel('ESTIMATE_CREATED'), 'Novo orçamento');
    assert.equal(notificationEventLabel('MECHANIC_LINK_REQUESTED'), 'Pedido de vínculo');
  });

  it('falls back to the raw type for unknown events', () => {
    assert.equal(notificationEventLabel('CUSTOM_EVENT'), 'CUSTOM_EVENT');
  });
});
