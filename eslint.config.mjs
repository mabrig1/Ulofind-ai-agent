import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

// Reuse the react-hooks plugin instance that eslint-config-next registers,
// so the rule override below resolves against the same plugin.
const reactHooksPlugin = nextCoreWebVitals.find((c) => c.plugins?.['react-hooks'])
  ?.plugins['react-hooks'];

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    plugins: { 'react-hooks': reactHooksPlugin },
    rules: {
      // Data fetching / localStorage hydration on mount is intentional here.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    ignores: [
      '.next/**',
      '.open-next/**',
      '.wrangler/**',
      'node_modules/**',
      'out/**',
      'build/**',
      'next-env.d.ts',
      'cloudflare-env.d.ts',
    ],
  },
];

export default eslintConfig;
