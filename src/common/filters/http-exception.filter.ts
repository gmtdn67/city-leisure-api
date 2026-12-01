import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

const STATUS_CODE_MAP: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'STATE_CONFLICT',
};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const requestId = req['requestId'] || 'unknown';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Internal server error';
    let details: unknown = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      code = STATUS_CODE_MAP[status] || `HTTP_${status}`;

      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const respObj = response as Record<string, any>;
        if (Array.isArray(respObj.message)) {
          message = 'Validation failed';
          details = respObj.message;
        } else {
          message = respObj.message || message;
          details = respObj.details || null;
        }
        if (respObj.code) code = respObj.code;
      }
    } else {
      this.logger.error(
        `[${requestId}] ${req.method} ${req.url} -> Unhandled exception`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    res.status(status).json({
      code,
      message,
      details,
      requestId,
    });
  }
}
