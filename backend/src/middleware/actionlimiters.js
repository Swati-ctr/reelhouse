import rateLimit from "express-rate-limit";

const createLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: "Too many requests. Please try again later.",
    },
  });

export const reviewCreateLimiter = createLimiter();
export const reviewRetryLimiter = createLimiter();
export const titleImportLimiter = createLimiter();
