/** Hexagonal boundaries (constitution, principle III). */
module.exports = {
  forbidden: [
    {
      name: 'domain-is-pure',
      severity: 'error',
      from: { path: '/domain/' },
      to: { pathNot: '/domain/' },
    },
    {
      name: 'application-only-uses-domain',
      severity: 'error',
      from: { path: '/application/', pathNot: '\\.spec\\.ts$' },
      to: { pathNot: '/(domain|application)/' },
    },
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: { tsPreCompilationDeps: true, doNotFollow: { path: 'node_modules' } },
};
