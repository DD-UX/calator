import { nextConfig } from '@calator/config/eslint/next';

export default [...nextConfig, { ignores: ['.next/**', 'next-env.d.ts'] }];
