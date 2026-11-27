export function notFound(req, res, _next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  console.error(err);
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed", errors: Object.values(err.errors).map(e => e.message) });
  }
  if (err.code === 11000) return res.status(409).json({ message: "A record with this unique value already exists" });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid record ID" });
  res.status(err.statusCode || 500).json({ message: err.message || "Internal server error" });
}
