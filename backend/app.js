const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const app = express();
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', require('./routes/content'));
app.use('/api', require('./routes/catalog'));
function poolStats() {
  try {
    const servers = mongoose.connection.client.topology.s.servers;
    const stats = { total: 0, available: 0, pending: 0, maxPoolSize: 5 };
    for (const [, srv] of servers) {
      if (!srv.pool) continue;
      stats.total += srv.pool.totalConnectionCount || 0;
      stats.available += srv.pool.availableConnectionCount || 0;
      stats.pending += srv.pool.pendingConnectionCount || 0;
    }
    return stats;
  } catch (err) {
    return null;
  }
}
app.get('/api/health', (req, res) =>
  res.json({ ok: true, db: mongoose.connection.readyState, pool: poolStats() })
);
const distDir = path.join(__dirname, '..', 'frontend', 'dist', 'browser');
app.use(express.static(distDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) res.status(404).send('الواجهة لسه ما اتبنتش');
  });
});
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ message: 'حصل خطأ غير متوقع', error: err.message });
});
module.exports = app;
