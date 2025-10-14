const express = require('express');
const router = express.Router();

router.get('/status', (req, res) => {
  return res.json({ ok: true });
});

module.exports = router;
