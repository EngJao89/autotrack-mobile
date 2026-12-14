import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { pushPlatformFromOs } from './pushPlatform';

describe('pushPlatformFromOs', () => {
  it('maps RN platforms to API enums', () => {
    assert.equal(pushPlatformFromOs('ios'), 'IOS');
    assert.equal(pushPlatformFromOs('android'), 'ANDROID');
    assert.equal(pushPlatformFromOs('web'), 'WEB');
    assert.equal(pushPlatformFromOs('windows'), 'WEB');
  });
});
