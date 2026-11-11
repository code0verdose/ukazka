import { API_PREFIX } from '../shared';
import type { UkazkaHandler, UkazkaHandlerOptions } from './handler.types';

/** Placeholder until EPIC-001: answers 501 inside API_PREFIX and passes everything else on. */
export function createUkazkaHandler(_options: UkazkaHandlerOptions): UkazkaHandler {
  return {
    handle(req, res, next) {
      if (!req.url?.startsWith(API_PREFIX)) {
        if (next) return next();
        res.statusCode = 404;
        res.end();
        return;
      }
      res.statusCode = 501;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: { code: 'internal', message: 'Not implemented' } }));
    },
    async close() {},
  };
}
