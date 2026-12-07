import { BASE_PATH } from './lib/base-path.mjs';

export default {
  basePath: BASE_PATH,
  outputFileTracingIncludes: {
    '/api/customers/\\[id\\]/card': ['./ritiro/Website Punktekarte.png', './ritiro/DejaVuSans.ttf'],
  },
  async redirects() {
    return [
      { source: '/', destination: '/ritiro', permanent: false },
      { source: '/ritiro/index.html', destination: '/ritiro', permanent: false },
      // Vecchi QR con link: /seronexpress/card?t=TOKEN
      { source: '/card', has: [{ type: 'query', key: 't' }], destination: '/ritiro', permanent: false },
    ];
  },
};
