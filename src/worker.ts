interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Rewrite dynamic client-side routes to their pre-rendered preview templates
    // so Next.js client-side router hydrates seamlessly on Cloudflare Workers
    if (pathname.startsWith('/cashier/payment/') && !pathname.includes('.')) {
      url.pathname = '/cashier/payment/preview';
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }
    if (pathname.startsWith('/cashier/receipt/') && !pathname.includes('.')) {
      url.pathname = '/cashier/receipt/preview';
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }
    if (pathname.startsWith('/order/status/') && !pathname.includes('.')) {
      url.pathname = '/order/status/preview';
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }

    return env.ASSETS.fetch(request);
  },
};
