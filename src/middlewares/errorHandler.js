import { logger } from "../utils/logger.js";

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;

  logger.error(
    {
      err: {
        message: err.message,
        stack: err.stack,
      },
      method: req.method,
      url: req.originalUrl,
    },
    "Erro capturado pelo middleware global"
  );

  res.status(statusCode).json({
    error: statusCode === 500 ? "Erro interno do servidor" : err.message,
  });
}