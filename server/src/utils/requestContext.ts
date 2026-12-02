import { Request } from 'express';
import type { RequestContext } from '../services/auditService';

// Request info for the activity log (IP + browser)
export function requestContext(req: Request): RequestContext {
  return { ip: req.ip, userAgent: req.get('user-agent') };
}
