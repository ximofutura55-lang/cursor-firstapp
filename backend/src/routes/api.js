const express = require('express');
const router = express.Router();

// Controllers
const dashboardController = require('../controllers/dashboardController');
const notificationController = require('../controllers/notificationController');
const settingsController = require('../controllers/settingsController');
const webhookController = require('../controllers/webhookController');
const subscriptionScanner = require('../services/subscriptionScanner');

// Dashboard routes
router.get('/dashboard', dashboardController.getDashboardMetrics);
router.get('/users/at-risk', dashboardController.getAtRiskUsers);

// Notification routes
router.post('/notifications/send', notificationController.sendNotification);
router.post('/notifications/test', notificationController.sendTestNotification);
router.get('/notifications/history/:userId', notificationController.getNotificationHistory);

// Settings routes
router.get('/settings', settingsController.getSettings);
router.put('/settings', settingsController.updateSettings);

// Webhook routes (Stripe)
router.post('/webhooks/stripe', express.raw({ type: 'application/json' }), webhookController.handleStripeWebhook);

// Test/Debug routes (REMOVER EN PRODUCCIÓN)
router.post('/test/scan', async (req, res) => {
  try {
    const { companyId } = req.body;
    if (!companyId) {
      return res.status(400).json({ error: 'companyId required' });
    }
    const results = await subscriptionScanner.scanAllSubscriptions(companyId);
    res.json({
      success: true,
      message: `Scan complete. Found ${results.length} at-risk subscriptions`,
      data: results
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
