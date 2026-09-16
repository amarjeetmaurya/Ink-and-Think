import type {
  FastifyError,
  FastifyReply,
  FastifyRequest,
} from "fastify";

import { CustomError } from "./CustomError.js";

const errorHandler = (
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) => {
  request.log.error(error);

  if (error instanceof CustomError) {
    return reply.status(error.statusCode).send({
      success: false,
      message: error.message,
    });
  }

  return reply.status(500).send({
    success: false,
    message: "Internal Server Error",
  });
};

export default errorHandler;