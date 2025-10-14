const { PrismaClient } = require('@prisma/client');
const whopService = require('./whopService');
const stripeService = require('./stripeService');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

class SubscriptionScanner {
  /**
   * Escanear todas las suscripciones y detectar riesgos
   * @param {string} companyId - ID de la compañía en Whop
   * @returns {Promise<Array>} Suscripciones en riesgo
   */
  async scanAllSubscriptions(companyId) {
    try {
      logger.info('🔍 Starting subscription scan...');
      
      // 1. Obtener todas las suscripciones activas de Whop
      const whopSubscriptions = await whopService.getActiveSubscriptions(companyId);
      logger.info(`Found ${whopSubscriptions.length} active subscriptions in Whop`);
      
      const atRiskSubscriptions = [];

      // 2. Para cada suscripción, verificar en Stripe
      for (const whopSub of whopSubscriptions) {
        try {
          // Skip si no tiene Stripe ID
          if (!whopSub.stripe_subscription_id) {
            continue;
          }

          // Obtener método de pago de Stripe
          const paymentMethod = await stripeService.getPaymentMethod(whopSub.stripe_subscription_id);
          
          if (!paymentMethod || !paymentMethod.card) {
            continue;
          }

          // Verificar si la tarjeta está por vencer
          const expiryCheck = stripeService.isCardExpiring(
            paymentMethod.card.expMonth,
            paymentMethod.card.expYear
          );

          let riskReason = null;
          let status = 'active';

          if (expiryCheck.isExpired) {
            riskReason = 'card_expired';
            status = 'at_risk';
          } else if (expiryCheck.isExpiring) {
            riskReason = 'card_expiring';
            status = 'at_risk';
          }

          // Verificar pagos fallidos recientes
          const failedPayments = await stripeService.getFailedPayments(whopSub.stripe_customer_id, 7);
          
          if (failedPayments.length > 0) {
            riskReason = 'payment_failed';
            status = 'failed';
          }

          // Obtener próxima fecha de cobro
          const nextBillingDate = await stripeService.getNextBillingDate(whopSub.stripe_subscription_id);

          // Buscar o crear usuario
          let user = await prisma.user.findUnique({
            where: { whopUserId: whopSub.user_id }
          });

          if (!user) {
            const userDetails = await whopService.getUserDetails(whopSub.user_id);
            user = await prisma.user.create({
              data: {
                whopUserId: whopSub.user_id,
                email: userDetails.email,
                name: userDetails.name
              }
            });
          }

          // Actualizar o crear suscripción en BD
          const subscriptionData = {
            userId: user.id,
            whopSubId: whopSub.id,
            stripeSubId: whopSub.stripe_subscription_id,
            status,
            cardLastFour: paymentMethod.card.lastFour,
            cardExpMonth: paymentMethod.card.expMonth,
            cardExpYear: paymentMethod.card.expYear,
            nextBillingDate: nextBillingDate || new Date(),
            amount: whopSub.amount ? whopSub.amount / 100 : null,
            riskReason
          };

          const subscription = await prisma.subscription.upsert({
            where: { whopSubId: whopSub.id },
            update: subscriptionData,
            create: subscriptionData
          });

          if (status !== 'active') {
            atRiskSubscriptions.push({
              subscription,
              user,
              daysUntilExpiry: expiryCheck.daysUntilExpiry,
              reason: riskReason
            });
          }

        } catch (error) {
          logger.error(`Error processing subscription ${whopSub.id}:`, error.message);
          continue;
        }
      }

      logger.info(`✅ Scan complete. Found ${atRiskSubscriptions.length} at-risk subscriptions`);
      return atRiskSubscriptions;

    } catch (error) {
      logger.error('Error in subscription scanner:', error);
      throw error;
    }
  }
}

module.exports = new SubscriptionScanner();