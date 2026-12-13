// What a site publishes so that its links open the app instead of the browser: Android App Links
// (`assetlinks.json`) and iOS universal links (`apple-app-site-association`). Each is served only when its
// identifiers are set, and an invalid one is dropped rather than published (spec 012, T015).

/** The pages the app can open. */
export const APP_PATHS = ['/account', '/reset-password', '/appeal', '/sitters/*'];

const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const IOS_APP_ID = /^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/;

/**
 * @param {Record<string, string | undefined>} env
 * @returns {object[] | null} null when the fingerprints of the signing keys are not given or not valid
 */
export function androidAssetLinks(env) {
  const fingerprints = (env.ANDROID_SHA256_FINGERPRINTS ?? '')
    .split(',')
    .map((one) => one.trim().toUpperCase())
    .filter(Boolean);
  if (fingerprints.length === 0 || !fingerprints.every((one) => FINGERPRINT.test(one))) return null;
  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: env.ANDROID_PACKAGE ?? 'com.cuidacola.app',
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}

/**
 * @param {Record<string, string | undefined>} env
 * @returns {object | null} null when the app id (team and bundle) is not given or not valid
 */
export function appleAssociation(env) {
  const appId = (env.IOS_APP_ID ?? '').trim();
  if (!IOS_APP_ID.test(appId)) return null;
  return {
    applinks: {
      details: [{ appIDs: [appId], components: APP_PATHS.map((path) => ({ '/': path })) }],
    },
  };
}
