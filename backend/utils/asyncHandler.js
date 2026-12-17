// Express 4 does not catch a rejected promise from an async route: the request
// just hangs. Every async handler is wrapped here so a thrown error becomes one
// JSON response in one place, instead of a try/catch written out in each route.
function asyncHandler(handler, message = 'حصل خطأ غير متوقع') {
  return (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch((err) => {
      if (res.headersSent) return next(err);
      res.status(err.status || 500).json({ message, error: err.message });
    });
}

module.exports = asyncHandler;
