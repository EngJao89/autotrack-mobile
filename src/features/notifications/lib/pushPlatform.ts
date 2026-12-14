/**
 * Maps React Native OS to API PushDevicePlatform (ATP-67).
 */

import type { PushDevicePlatform } from '@/services/api';

export function pushPlatformFromOs(os: string): PushDevicePlatform {
  switch (os) {
    case 'ios':
      return 'IOS';
    case 'android':
      return 'ANDROID';
    case 'web':
      return 'WEB';
    default:
      return 'WEB';
  }
}
