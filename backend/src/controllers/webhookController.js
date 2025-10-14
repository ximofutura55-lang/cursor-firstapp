const { PrismaClient } = require('@prisma/client');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const logger = require('../utils/logger');
const emailService = require('../services/emailService');

const prisma = new PrismaClient();

/**
 * Manejar webhooks de Stripe
 */
async function handleStripeWebhook(req, res) {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    logger.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Manejar diferentes tipos de eventos
  switch (event.type) {
    case 'payment_intent.payment_failed':
      await handlePaymentFailed(event.data.object);
      break;
    
    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object);
      break;
    
    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object);
      break;

    default:
      logger.info(`Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
}

/**
 * Manejar pago fallido
 */
async function handlePaymentFailed(paymentIntent) {
  try {
    logger.info(`Payment failed for customer: ${paymentIntent.customer}`);

    // Buscar suscripción por Stripe ID
    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubId: paymentIntent.subscription },
      include: { user: true }
    });

    if (!subscription) {
      logger.warn(`Subscription not found for payment intent: ${paymentIntent.id}`);
      return;
    }

    // Actualizar estado
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'failed',
        riskReason: 'payment_failed'
      }
    });

    // Enviar notificación
    const settings = await prisma.settings.findFirst();
    const gracePeriodDays = settings?.gracePeriodDays || 7;
    const updatePaymentLink = `${process.env.FRONTEND_URL}/update-payment/${subscription.id}`;

    await emailService.sendFailedPaymentEmail(
      subscription.user.email,
      subscription.user.name,
      gracePeriodDays,
      updatePaymentLink
    );

    // Guardar registro de notificación
    await prisma.notification.create({
      data: {
        subscriptionId: subscription.id,
        userId: subscription.userId,
        channel: 'email',
        type: 'failed_payment'
      }
    });

    logger.info(`Payment failed notification sent to ${subscription.user.email}`);

  } catch (error) {
    logger.error('Error handling payment failed:', error);
  }
}

/**
 * Manejar actualización de suscripción
 */
async function handleSubscriptionUpdated(stripeSubscription) {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubId: stripeSubscription.id }
    });

    if (subscription) {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: stripeSubscription.status === 'active' ? 'active' : 'at_risk',
          nextBillingDate: new Date(stripeSubscription.current_period_end * 1000)
        }
      });

      logger.info(`Subscription updated: ${subscription.id}`);
    }

  } catch (error) {
    logger.error('Error handling subscription updated:', error);
  }
}

/**
 * Manejar cancelación de suscripción
 */
async function handleSubscriptionDeleted(stripeSubscription) {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubId: stripeSubscription.id }
    });

    if (subscription) {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'canceled'
        }
      });

      logger.info(`Subscription canceled: ${subscription.id}`);
    }

  } catch (error) {
    logger.error('Error handling subscription deleted:', error);
  }
}

module.exports = {
  handleStripeWebhook
};