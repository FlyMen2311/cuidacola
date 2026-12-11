/** Hexagonal boundaries (constitution, principle III). Tests may import test tools. */
const tests = '\\.spec\\.ts$';

module.exports = {
  forbidden: [
    {
      name: 'domain-is-pure',
      severity: 'error',
      from: { path: '/domain/', pathNot: tests },
      to: { pathNot: '/domain/' },
    },
    {
      name: 'application-only-uses-domain',
      severity: 'error',
      from: { path: '/application/', pathNot: tests },
      to: { pathNot: '/(domain|application)/' },
    },
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: { tsPreCompilationDeps: true, doNotFollow: { path: 'node_modules' } },
};
