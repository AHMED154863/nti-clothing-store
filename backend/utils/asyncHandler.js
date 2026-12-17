function asyncHandler(handler, message = 'حصل خطأ غير متوقع') {
  return (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch((err) => {
      if (res.headersSent) return next(err);
      res.status(err.status || 500).json({ message, error: err.message });
    });
}
module.exports = asyncHandler;
