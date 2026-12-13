import { describe, expect, it } from 'vitest';
import { APP_PATHS, androidAssetLinks, appleAssociation } from './app-links.mjs';

const fingerprint = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0'))
  .join(':')
  .toUpperCase();

describe('links that open the app', () => {
  it('publishes nothing until the identifiers are given', () => {
    expect(androidAssetLinks({})).toBeNull();
    expect(appleAssociation({})).toBeNull();
  });

  it('declares the Android app with the fingerprints of its signing keys', () => {
    const links = androidAssetLinks({
      ANDROID_SHA256_FINGERPRINTS: `${fingerprint.toLowerCase()}, ${fingerprint}`,
    });
    expect(links).toEqual([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'com.cuidacola.app',
          sha256_cert_fingerprints: [fingerprint, fingerprint],
        },
      },
    ]);
  });

  it('drops what is not a fingerprint instead of publishing something that cannot work', () => {
    expect(androidAssetLinks({ ANDROID_SHA256_FINGERPRINTS: 'not-a-fingerprint' })).toBeNull();
    expect(androidAssetLinks({ ANDROID_SHA256_FINGERPRINTS: `${fingerprint},oops` })).toBeNull();
  });

  it('declares the iOS app and the pages it opens', () => {
    expect(appleAssociation({ IOS_APP_ID: 'ABCDE12345.com.cuidacola.app' })).toEqual({
      applinks: {
        details: [
          {
            appIDs: ['ABCDE12345.com.cuidacola.app'],
            components: APP_PATHS.map((path) => ({ '/': path })),
          },
        ],
      },
    });
    expect(appleAssociation({ IOS_APP_ID: 'com.cuidacola.app' })).toBeNull();
  });
});
