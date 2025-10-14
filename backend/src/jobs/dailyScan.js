const cron = require('node-cron');
const subscriptionScanner = require('../services/subscriptionScanner');
const emailService = require('../services/emailService');
const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

/**
 * Función que ejecuta el escaneo diario
 */
async function runDailyScan() {
  try {
    logger.info('🕐 Starting daily subscription scan...');

    // Obtener todas las compañías con configuración
    const allSettings = await prisma.settings.findMany({
      where: {
        emailEnabled: true // Solo escanear si emails están activados
      }
    });

    if (allSettings.length === 0) {
      logger.info('No companies configured for scanning');
      return;
    }

    for (const settings of allSettings) {
      try {
        logger.info(`Scanning company: ${settings.whopCompanyId}`);

        // Ejecutar escaneo para esta compañía
        const atRiskSubs = await subscriptionScanner.scanAllSubscriptions(
          settings.whopCompanyId
        );

        logger.info(`Found ${atRiskSubs.length} at-risk subscriptions for ${settings.whopCompanyId}`);

        // Procesar notificaciones según días configurados
        const notifyDaysBefore = Array.isArray(settings.notifyDaysBefore) 
          ? settings.notifyDaysBefore 
          : [30, 15, 5, 1];

        for (const { subscription, user, daysUntilExpiry, reason } of atRiskSubs) {
          try {
            // Verificar si hoy corresponde enviar notificación
            const shouldNotify = notifyDaysBefore.includes(daysUntilExpiry);

            if (!shouldNotify) {
              continue;
            }

            // Verificar si ya enviamos notificación hoy
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const alreadySentToday = await prisma.notification.findFirst({
              where: {
                subscriptionId: subscription.id,
                sentAt: { gte: today }
              }
            });

            if (alreadySentToday) {
              logger.info(`Already notified ${user.email} today, skipping`);
              continue;
            }

            // Enviar notificación según el tipo de riesgo
            const updatePaymentLink = `${process.env.FRONTEND_URL}/update-payment/${subscription.id}`;
            let sent = false;
            let notificationType = '';

            if (reason === 'card_expiring' || reason === 'card_expired') {
              sent = await emailService.sendExpiringCardEmail(
                user.email,
                user.name,
                daysUntilExpiry,
                updatePaymentLink
              );
              notificationType = 'expiring_card';

            } else if (reason === 'payment_failed') {
              sent = await emailService.sendFailedPaymentEmail(
                user.email,
                user.name,
                settings.gracePeriodDays,
                updatePaymentLink
              );
              notificationType = 'failed_payment';
            }

            if (sent) {
              // Guardar registro de notificación
              await prisma.notification.create({
                data: {
                  subscriptionId: subscription.id,
                  userId: user.id,
                  channel: 'email',
                  type: notificationType
                }
              });

              logger.info(`✅ Notified ${user.email} about ${reason} (${daysUntilExpiry} days)`);
            }

          } catch (error) {
            logger.error(`Error notifying user ${user.email}:`, error.message);
            continue;
          }
        }

      } catch (error) {
        logger.error(`Error scanning company ${settings.whopCompanyId}:`, error.message);
        continue;
      }
    }

    logger.info('✅ Daily scan completed successfully');

  } catch (error) {
    logger.error('❌ Error in daily scan:', error);
  }
}

/**
 * Iniciar cron jobs
 */
function startCronJobs() {
  // Ejecutar todos los días a las 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    logger.info('⏰ Cron job triggered: Daily scan');
    await runDailyScan();
  }, {
    timezone: "America/New_York" // Ajustar según tu zona horaria
  });

  logger.info('✅ Cron jobs initialized - Daily scan scheduled for 8:00 AM');

  // Opcional: Ejecutar inmediatamente en desarrollo
  if (process.env.NODE_ENV === 'development') {
    logger.info('🔧 Development mode - Running initial scan in 30 seconds...');
    setTimeout(async () => {
      await runDailyScan();
    }, 30000); // 30 segundos después de iniciar
  }
}

module.exports = {
  startCronJobs,
  runDailyScan // Exportar para testing manual
};
