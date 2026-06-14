import Fastify from 'fastify';
import cors from '@fastify/cors';
import { InMemorySearchRepository } from './repository.js';
import { FakeCatalogPort, HttpCatalogPort, FakeUserSvcPort, HttpUserSvcPort } from './ports.js';
import { SearchService } from './service.js';
import { registerSearchRoutes } from './routes.js';

async function start() {
  const app = Fastify({ logger: true });
  await app.register(cors, { origin: true });

  // ── Dependency wiring ─────────────────────────────────────────────────────
  const searchRepo  = new InMemorySearchRepository(); // → ElasticsearchRepository / TypesenseRepository
  const catalogPort = process.env['CATALOG_SVC_URL']
    ? new HttpCatalogPort(process.env['CATALOG_SVC_URL'])   // → live catalog-svc
    : new FakeCatalogPort();                                // → empty index in dev
  const userPort    = process.env['USER_SVC_URL']
    ? new HttpUserSvcPort(process.env['USER_SVC_URL'])      // → live user-svc
    : new FakeUserSvcPort();                               // → empty index in dev

  const service = new SearchService(searchRepo, catalogPort, userPort);
  registerSearchRoutes(app, service);

  app.get('/health', async () => ({ status: 'ok', service: 'search-svc' }));

  const PORT = 3008;
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`search-svc running on http://localhost:${PORT}`);
}

start().catch((err) => { console.error(err); process.exit(1); });
