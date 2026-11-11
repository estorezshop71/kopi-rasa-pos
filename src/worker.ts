interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Redirect legacy dynamic path routes to query-param static routes
    if (pathname.startsWith('/cashier/payment/')) {
      const rest = pathname.slice('/cashier/payment/'.length);
      const id = rest.split('/')[0].split('.')[0];
      if (id && id !== 'preview') {
        return Response.redirect(`${url.origin}/cashier/payment?orderId=${id}`, 302);
      }
      url.pathname = '/cashier/payment';
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }
    if (pathname.startsWith('/cashier/receipt/')) {
      const rest = pathname.slice('/cashier/receipt/'.length);
      const id = rest.split('/')[0].split('.')[0];
      if (id && id !== 'preview') {
        return Response.redirect(`${url.origin}/cashier/receipt?id=${id}`, 302);
      }
      url.pathname = '/cashier/receipt';
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }
    if (pathname.startsWith('/order/status/')) {
      const rest = pathname.slice('/order/status/'.length);
      const id = rest.split('/')[0].split('.')[0];
      if (id && id !== 'preview') {
        return Response.redirect(`${url.origin}/order/status?orderId=${id}`, 302);
      }
      url.pathname = '/order/status';
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }

    return env.ASSETS.fetch(request);
  },
};
