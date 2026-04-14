# A²ES — AI for Energy & Sustainability

## Project Overview

Full-stack platform for Industry 4.0, ESG, and smart retrofit for Brazilian SMEs. Uses real OpenAI AI to analyze industrial machines via photo, video description, or text, generating energy diagnostics, CO₂ estimates, efficiency ratings, retrofit suggestions, and ESG/financing reports ready for BNDES.

Design inspired by Schneider Electric: green palette (#00B140, #007A33), white/gray, efficiency badges (red=inefficient, amber=average, green=optimized). All UI in Brazilian Portuguese. No emojis. Corporate style.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui + Recharts + Wouter
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI GPT-4V via Replit AI Integrations (@workspace/integrations-openai-ai-server)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- **Build**: esbuild (CJS bundle)

## Artifacts

- `artifacts/a2es` — React + Vite frontend (port 5173, previewPath "/")
- `artifacts/api-server` — Express API server (port 8080)

## Frontend Pages

- `/` — Home (hero + features)
- `/scan` — Scan machine (upload photo or text description + equipment form)
- `/suggestions` — AI suggestions selection (after analysis)
- `/results/:id` — Analysis results (stats, problems, retrofit recs, ROI)
- `/equipment` — Equipment inventory grid with filters
- `/equipment/:id` — Equipment detail page
- `/dashboard` — ESG Dashboard (KPIs + Recharts charts + retrofit priorities)
- `/chat` — AI Expert chat with SSE streaming
- `/reports/:id` — Technical + ESG + BNDES financing report

## API Routes

- `GET /api/health`
- `GET/POST /api/equipment`
- `GET/PUT/DELETE /api/equipment/:id`
- `GET /api/equipment/:id/analysis`
- `POST /api/analysis` — AI analysis (GPT-4V vision or text)
- `POST /api/analysis/:id/confirm` — Confirm AI suggestion
- `GET /api/dashboard/summary`, `/esg-metrics`, `/retrofit-priorities`
- `GET/POST /api/chat/sessions`
- `GET /api/chat/sessions/:id/messages` (SSE streaming POST for AI chat)
- `GET/POST /api/reports/:equipmentId`

## Database Tables

- `equipment` — Industrial equipment inventory
- `analysis` — AI analysis results per equipment
- `chat_sessions` — Chat session metadata
- `chat_messages` — Individual chat messages
- `reports` — Generated technical/ESG reports

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
