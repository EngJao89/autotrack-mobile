import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseNotificationData } from './parseNotificationData';
import { resolveNotificationNavigation } from './resolveNotificationNavigation';

describe('resolveNotificationNavigation', () => {
  it('skips duplicate response keys', async () => {
    const result = await resolveNotificationNavigation({
      parsed: parseNotificationData({ resourceType: 'vehicle', resourceId: 'v1' }),
      responseKey: 'nid:1',
      role: 'owner',
      profileUserId: 'u1',
      lastHandledResponseKey: 'nid:1',
      authorize: async () => 'ok',
    });
    assert.equal(result.status, 'skipped_duplicate');
  });

  it('denies role mismatch and routes to inbox', async () => {
    const result = await resolveNotificationNavigation({
      parsed: parseNotificationData({
        resourceType: 'vehicle',
        resourceId: 'v1',
        intendedRole: 'mechanic',
      }),
      responseKey: 'nid:2',
      role: 'owner',
      profileUserId: 'u1',
      lastHandledResponseKey: null,
      authorize: async () => 'ok',
    });
    assert.equal(result.status, 'denied');
    if (result.status === 'denied') {
      assert.equal(result.reason, 'role_mismatch');
      assert.equal(result.plan.href, '/(tabs)/profile/notifications');
    }
  });

  it('navigates after a successful authorize probe', async () => {
    const result = await resolveNotificationNavigation({
      parsed: parseNotificationData({
        resourceType: 'mechanic_link',
        resourceId: 'link-1',
      }),
      responseKey: 'nid:3',
      role: 'mechanic',
      profileUserId: 'u1',
      lastHandledResponseKey: null,
      authorize: async () => 'ok',
    });
    assert.equal(result.status, 'navigated');
    if (result.status === 'navigated') {
      assert.deepEqual(result.plan, {
        href: { pathname: '/(mechanic)/profile/links/[id]', params: { id: 'link-1' } },
        sheet: null,
      });
    }
  });

  it('falls back to inbox when the resource is not found', async () => {
    const result = await resolveNotificationNavigation({
      parsed: parseNotificationData({
        resourceType: 'maintenance',
        resourceId: 'missing',
      }),
      responseKey: 'nid:4',
      role: 'owner',
      profileUserId: 'u1',
      lastHandledResponseKey: null,
      authorize: async () => 'not_found',
    });
    assert.equal(result.status, 'denied');
    if (result.status === 'denied') {
      assert.equal(result.reason, 'not_found');
      assert.equal(result.plan.href, '/(tabs)/profile/notifications');
    }
  });
});
