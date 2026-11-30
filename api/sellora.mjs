import {handleRequest} from '../server.mjs';

export default function sellora(req,res) {
  const url = new URL(req.url,'http://localhost');
  if (url.pathname === '/api/sellora') {
    const route = url.searchParams.get('__sellora_route');
    if (route?.startsWith('/') && !route.startsWith('//')) req.url = route;
  }
  return handleRequest(req,res);
}
