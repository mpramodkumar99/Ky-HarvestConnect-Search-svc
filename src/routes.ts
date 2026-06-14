import type { FastifyInstance, FastifyReply } from 'fastify';
import { ZodError } from 'zod';
import type { SearchService } from './service.js';
import { indexProductSchema, indexSellerSchema } from './schemas.js';
import { AppError } from './errors.js';

function handleError(err: unknown, reply: FastifyReply) {
  if (err instanceof AppError) {
    return reply.status(err.statusCode).send({
      success: false,
      error: { type: err.name, title: err.message, status: err.statusCode },
    });
  }
  if (err instanceof ZodError) {
    return reply.status(400).send({
      success: false,
      error: { type: 'validation_error', title: 'Validation error', status: 400, detail: err.flatten().fieldErrors },
    });
  }
  console.error(err);
  return reply.status(500).send({ success: false, error: { type: 'internal_error', title: 'Internal server error', status: 500 } });
}

export function registerSearchRoutes(app: FastifyInstance, service: SearchService) {

  // GET /v1/search/products?q=&category=&shipsTo=&minPrice=&maxPrice=&verified=&isHandmade=
  app.get('/v1/search/products', async (request, reply) => {
    try {
      const q = request.query as {
        q?: string; category?: string; shipsTo?: string;
        minPrice?: string; maxPrice?: string; verified?: string; isHandmade?: string;
      };
      const result = service.searchProducts(q.q ?? '', {
        category:   q.category,
        shipsTo:    q.shipsTo,
        minPrice:   q.minPrice  != null ? parseInt(q.minPrice,  10) : undefined,
        maxPrice:   q.maxPrice  != null ? parseInt(q.maxPrice,  10) : undefined,
        verified:   q.verified  != null ? q.verified  === 'true' : undefined,
        isHandmade: q.isHandmade != null ? q.isHandmade === 'true' : undefined,
      });
      return reply.send({ success: true, data: result });
    } catch (err) { return handleError(err, reply); }
  });

  // GET /v1/search/sellers?q=&type=&verified=&zone=
  app.get('/v1/search/sellers', async (request, reply) => {
    try {
      const q = request.query as { q?: string; type?: string; verified?: string; zone?: string };
      const result = service.searchSellers(q.q ?? '', {
        type:     q.type,
        verified: q.verified != null ? q.verified === 'true' : undefined,
        zone:     q.zone,
      });
      return reply.send({ success: true, data: result });
    } catch (err) { return handleError(err, reply); }
  });

  // POST /v1/search/index/product  — called by catalog-svc on create/update
  app.post('/v1/search/index/product', async (request, reply) => {
    try {
      const doc = indexProductSchema.parse(request.body);
      service.indexProduct({ ...doc, indexedAt: new Date().toISOString() });
      return reply.status(202).send({ success: true, data: { indexed: doc.id } });
    } catch (err) { return handleError(err, reply); }
  });

  // POST /v1/search/index/seller  — called by user-svc on seller create/update
  app.post('/v1/search/index/seller', async (request, reply) => {
    try {
      const doc = indexSellerSchema.parse(request.body);
      service.indexSeller({ ...doc, indexedAt: new Date().toISOString() });
      return reply.status(202).send({ success: true, data: { indexed: doc.id } });
    } catch (err) { return handleError(err, reply); }
  });

  // DELETE /v1/search/index/product/:id  — called by catalog-svc on archive/delete
  app.delete('/v1/search/index/product/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      service.deleteProduct(id);
      return reply.status(204).send();
    } catch (err) { return handleError(err, reply); }
  });

  // POST /v1/search/reindex  — full crawl; dev/admin use
  app.post('/v1/search/reindex', async (request, reply) => {
    try {
      const result = await service.reindex();
      return reply.status(202).send({ success: true, data: result });
    } catch (err) { return handleError(err, reply); }
  });
}
