import { fail } from "../utils/response.js";

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, "Validation failed.", 400, parsed.error.flatten());
    }
    req.body = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return fail(res, "Invalid query parameters.", 400, parsed.error.flatten());
    }
    req.query = parsed.data;
    return next();
  };
}
