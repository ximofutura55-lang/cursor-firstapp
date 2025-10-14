const { PrismaClient } = require('@prisma/client');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

/**
 * Enviar notificación a un usuario específico
 */
async function sendNotification(req, res) {
  try {
    const { subscriptionId, channel = 'email' } = req.body;

    if (!subscriptionId) {
      return res.status(400).json({
        success: false,
        error: 'subscriptionId is required'
      });
    }

    // Obtener suscripción con datos del usuario
    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: { user: true }
    });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        error: 'Subscription not found'
      });
    }

    // Obtener settings para configuración
    const settings = await prisma.settings.findFirst();
    const updatePaymentLink = `${process.env.FRONTEND_URL}/update-payment/${subscription.id}`;

    let notificationType;
    let sent = false;

    // Determinar tipo de notificación y enviar
    if (subscription.riskReason === 'card_expiring' || subscription.riskReason === 'card_expired') {
      const daysUntilExpiry = calculateDaysUntilExpiry(
        subscription.cardExpMonth,
        subscription.cardExpYear
      );

      sent = await emailService.sendExpiringCardEmail(
        subscription.user.email,
        subscription.user.name,
        daysUntilExpiry,
        updatePaymentLink
      );

      notificationType = 'expiring_card';

    } else if (subscription.riskReason === 'payment_failed') {
      const gracePeriodDays = settings?.gracePeriodDays || 7;

      sent = await emailService.sendFailedPaymentEmail(
        subscription.user.email,
        subscription.user.name,
        gracePeriodDays,
        updatePaymentLink
      );

      notificationType = 'failed_payment';
    }

    if (sent) {
      // Guardar registro de notificación
      await prisma.notification.create({
        data: {
          subscriptionId: subscription.id,
          userId: subscription.userId,
          channel,
          type: notificationType
        }
      });

      logger.info(`Notification sent to ${subscription.user.email}`);

      res.json({
        success: true,
        message: 'Notification sent successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to send notification'
      });
    }

  } catch (error) {
    logger.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send notification'
    });
  }
}

/**
 * Enviar email de prueba
 */
async function sendTestNotification(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'email is required'
      });
    }

    const sent = await emailService.sendTestEmail(email);

    if (sent) {
      res.json({
        success: true,
        message: 'Test email sent successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to send test email'
      });
    }

  } catch (error) {
    logger.error('Error sending test notification:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send test notification'
    });
  }
}

/**
 * Obtener historial de notificaciones de un usuario
 */
async function getNotificationHistory(req, res) {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      include: {
        subscription: true
      },
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { sentAt: 'desc' }
    });

    const total = await prisma.notification.count({
      where: { userId }
    });

    res.json({
      success: true,
      data: notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    logger.error('Error getting notification history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch notification history'
    });
  }
}

function calculateDaysUntilExpiry(expMonth, expYear) {
  const now = new Date();
  const expiryDate = new Date(expYear, expMonth, 0);
  const daysUntilExpiry = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
  return daysUntilExpiry > 0 ? daysUntilExpiry : 0;
}

module.exports = {
  sendNotification,
  sendTestNotification,
  getNotificationHistory
};