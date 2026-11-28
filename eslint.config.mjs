import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextCoreWebVitals,
  { ignores: ['.next/**', 'node_modules/**', 'data/**', 'public/sw.js', 'next-env.d.ts'] },
  {
    rules: {
      // Legacy UI code intentionally loads data inside effects; keep these as warnings, not blockers.
      'react-hooks/exhaustive-deps': 'warn',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/refs': 'off',
      '@next/next/no-img-element': 'off'
    }
  }
];

export default config;
