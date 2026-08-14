import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Envuelve handlers asíncronos para que los errores
 * lleguen al middleware de errorHandler de Express.
 */
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
