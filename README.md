# ChurnGuard

Previene el churn involuntario en Whop detectando pagos fallidos y tarjetas por vencer, notificando proactivamente a los clientes.

## Stack
- Frontend: React 18 + Vite + TailwindCSS (Vercel)
- Backend: Node.js + Express (Railway)
- Database: PostgreSQL + Prisma ORM
- APIs: Whop API, Stripe API, SendGrid

## Estructura del monorepo
```
.
├── backend/
│   ├── src/
│   │   ├── api/
│   │   │   ├── controllers/
│   │   │   ├── schemas/
│   │   │   └── validators/
│   │   ├── jobs/
│   │   │   ├── schedulers/
│   │   │   └── workers/
│   │   ├── lib/
│   │   │   ├── config/
│   │   │   ├── logger/
│   │   │   ├── prisma/
│   │   │   ├── sendgrid/
│   │   │   ├── stripe/
│   │   │   └── whop/
│   │   ├── db/
│   │   │   ├── migrations/
│   │   │   └── seed/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   │   ├── v1/
│   │   │   └── v2/
│   │   ├── services/
│   │   │   ├── billing/
│   │   │   ├── notifications/
│   │   │   ├── subscriptions/
│   │   │   └── webhooks/
│   │   ├── utils/
│   │   │   ├── errors/
│   │   │   └── types/
│   │   └── webhooks/
│   ├── prisma/
│   │   └── migrations/
│   ├── tests/
│   ├── __mocks__/
│   ├── scripts/
│   ├── config/
│   ├── types/
│   └── docs/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   ├── forms/
│   │   │   ├── modals/
│   │   │   ├── notifications/
│   │   │   └── ui/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── lib/
│   │   │   ├── analytics/
│   │   │   ├── api/
│   │   │   ├── sendgrid/
│   │   │   ├── stripe/
│   │   │   └── whop/
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── customers/
│   │   │   ├── dashboard/
│   │   │   └── settings/
│   │   ├── routes/
│   │   ├── styles/
│   │   │   ├── base/
│   │   │   ├── components/
│   │   │   └── utilities/
│   │   └── utils/
│   ├── tests/
│   │   ├── e2e/
│   │   ├── integration/
│   │   └── unit/
│   ├── __mocks__/
│   ├── scripts/
│   ├── config/
│   ├── types/
│   └── docs/
├── .gitignore
├── docker-compose.yml
└── package.json
```

## Desarrollo local (opcional)
1. Requisitos: Node.js 18+, Docker.
2. Base de datos: `docker compose up -d postgres pgadmin`.
3. Crea `.env` en `backend/` y `frontend/` con tus claves (Whop, Stripe, SendGrid, DB URL).

## Despliegue
- Frontend en Vercel.
- Backend en Railway (usa la misma DB o una gestionada en Railway).
