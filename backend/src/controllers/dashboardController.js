const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

/**
 * Obtener métricas del dashboard
 */
async function getDashboardMetrics(req, res) {
  try {
    // Obtener fecha de hace 30 días
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 1. Usuarios en riesgo (at_risk o failed)
    const usersAtRisk = await prisma.subscription.count({
      where: {
        OR: [
          { status: 'at_risk' },
          { status: 'failed' }
        ]
      }
    });

    // 2. Subscripciones recuperadas este mes (que estaban at_risk y ahora están active)
    // Para simplificar, contamos las notificaciones exitosas
    const recoveredThisMonth = await prisma.notification.count({
      where: {
        sentAt: { gte: thirtyDaysAgo },
        clicked: true
      }
    });

    // 3. Calcular MRR salvado (suma de amounts de suscripciones recuperadas)
    const recoveredSubscriptions = await prisma.subscription.findMany({
      where: {
        status: 'active',
        updatedAt: { gte: thirtyDaysAgo }
      },
      select: {
        amount: true
      }
    });

    const mrrSaved = recoveredSubscriptions.reduce((sum, sub) => sum + (sub.amount || 0), 0);

    // 4. Tasa de recuperación (% de notificaciones que resultaron en acción)
    const totalNotifications = await prisma.notification.count({
      where: {
        sentAt: { gte: thirtyDaysAgo }
      }
    });

    const recoveryRate = totalNotifications > 0 
      ? ((recoveredThisMonth / totalNotifications) * 100).toFixed(1)
      : 0;

    // 5. Churn prevenido ($) - suma de MRR de usuarios que habrían cancelado
    const churnPrevented = mrrSaved * 12; // Anualizado

    res.json({
      success: true,
      data: {
        usersAtRisk,
        churnPrevented: parseFloat(churnPrevented.toFixed(2)),
        recoveryRate: parseFloat(recoveryRate),
        mrrSaved: parseFloat(mrrSaved.toFixed(2)),
        period: '30 days'
      }
    });

  } catch (error) {
    logger.error('Error getting dashboard metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard metrics'
    });
  }
}

/**
 * Obtener lista de usuarios en riesgo
 */
async function getAtRiskUsers(req, res) {
  try {
    const { page = 1, limit = 20, filter } = req.query;
    const skip = (page - 1) * limit;

    // Construir filtro
    const where = {
      OR: [
        { status: 'at_risk' },
        { status: 'failed' }
      ]
    };

    if (filter === 'card_expiring') {
      where.riskReason = 'card_expiring';
    } else if (filter === 'payment_failed') {
      where.riskReason = 'payment_failed';
    }

    // Obtener suscripciones con info del usuario
    const subscriptions = await prisma.subscription.findMany({
      where,
      include: {
        user: true,
        notifications: {
          orderBy: { sentAt: 'desc' },
          take: 1
        }
      },
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { updatedAt: 'desc' }
    });

    // Total para paginación
    const total = await prisma.subscription.count({ where });

    // Formatear respuesta
    const formattedUsers = subscriptions.map(sub => ({
      id: sub.id,
      userId: sub.userId,
      userName: sub.user.name,
      userEmail: sub.user.email,
      cardLastFour: sub.cardLastFour,
      cardExpMonth: sub.cardExpMonth,
      cardExpYear: sub.cardExpYear,
      nextBillingDate: sub.nextBillingDate,
      status: sub.status,
      riskReason: sub.riskReason,
      amount: sub.amount,
      lastNotification: sub.notifications[0] ? sub.notifications[0].sentAt : null,
      daysUntilExpiry: sub.cardExpMonth && sub.cardExpYear 
        ? calculateDaysUntilExpiry(sub.cardExpMonth, sub.cardExpYear)
        : null
    }));

    res.json({
      success: true,
      data: formattedUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    logger.error('Error getting at-risk users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch at-risk users'
    });
  }
}

/**
 * Calcular días hasta expiración de tarjeta
 */
function calculateDaysUntilExpiry(expMonth, expYear) {
  const now = new Date();
  const expiryDate = new Date(expYear, expMonth, 0);
  const daysUntilExpiry = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
  return daysUntilExpiry > 0 ? daysUntilExpiry : 0;
}

module.exports = {
  getDashboardMetrics,
  getAtRiskUsers
};