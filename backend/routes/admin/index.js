// /api/admin is one door with a section per file. Each section keeps its own
// paths, so every endpoint is exactly what it was before the split.
const express = require('express');
const router = express.Router();
const { authRequired, adminRequired } = require('../../middleware/auth');

router.use(authRequired, adminRequired);

router.use(require('./stats'));
router.use(require('./orders'));
router.use(require('./categories'));
router.use(require('./products'));
router.use(require('./messages'));
router.use(require('./faqs'));
router.use(require('./content'));
router.use(require('./social'));

module.exports = router;
