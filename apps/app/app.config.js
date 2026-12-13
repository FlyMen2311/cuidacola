// Adds to app.json what depends on the domain, which does not exist yet: with `SITE_HOST` set while
// building the app, its links open the app (Android App Links and iOS associated domains, spec 012 T015).
// Without it the app is exactly what app.json says.
const PATHS = ['/account', '/reset-password', '/appeal', '/sitters'];

module.exports = ({ config }) => {
  const host = process.env.SITE_HOST;
  if (!host) return config;
  return {
    ...config,
    ios: { ...config.ios, associatedDomains: [`applinks:${host}`] },
    android: {
      ...config.android,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: PATHS.map((pathPrefix) => ({ scheme: 'https', host, pathPrefix })),
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
  };
};
