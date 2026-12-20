# Production Deployment Guide — Risho AI Customer Support Agent

## 1. Recommended Providers

- **Frontend (`apps/web`)**: **Vercel** (native Next.js App Router & Turbopack support, automatic HTTPS, edge CDN).
- **Backend (`apps/api`)**: **Render**, **Railway**, or **Fly.io** (long-lived Node.js server supporting SSE streaming without serverless timeout limits).
- **Database**: **MongoDB Atlas** (managed replica set, automated point-in-time backups, and Atlas Vector Search).
- **File Storage (Knowledge Base)**: Configure an S3-compatible bucket (AWS S3 / Cloudflare R2) if deploying `apps/api` to ephemeral containers.

---

## 2. Environment Variables

### Backend (`apps/api`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes | Set to `production` |
| `PORT` | Yes | Listening port (e.g. `8000`) |
| `CLIENT_URL` | Yes | Primary frontend origin (e.g. `https://support.yourdomain.com`) |
| `CORS_ORIGINS` | Optional | Comma-separated additional allowed origins |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | Yes | Strong random secret (min 32+ chars) |
| `JWT_REFRESH_SECRET` | Yes | Separate strong random secret |
| `JWT_ACCESS_EXPIRES_IN` | Optional | Default `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Optional | Default `7d` |
| `OPENAI_API_KEY` | Yes | Backend-only AI provider key |
| `OPENAI_BASE_URL` | Optional | For OpenAI-compatible providers (Gemini, Groq, etc.) |
| `OPENAI_MODEL` | Yes | Chat model (e.g. `gpt-4o-mini` or `gemini-3.5-flash-lite`) |
| `OPENAI_EMBEDDING_MODEL` | Yes | Embedding model (e.g. `text-embedding-3-small`) |
| `EMBEDDING_DIMENSIONS` | Optional | Default `1536` (must match Atlas Vector Search index) |
| `MAX_CONTEXT_MESSAGES` | Optional | Default `20` |
| `OPENAI_MAX_OUTPUT_TOKENS` | Optional | Default `1024` |
| `OPENAI_TIMEOUT_MS` | Optional | Default `30000` |
| `AI_DAILY_USER_REQUEST_LIMIT` | Optional | Per-user daily AI requests (`100` default, `0` = unlimited) |
| `AI_DAILY_USER_TOKEN_LIMIT` | Optional | Per-user daily token budget (`100000` default, `0` = unlimited) |
| `VECTOR_INDEX_NAME` | Optional | Default `knowledge_vector_index` |
| `STORAGE_PROVIDER` | Optional | `local` (persistent disk) or `s3` |
| `LOG_LEVEL` | Optional | `error`, `warn`, `info` (default), or `debug` |

### Frontend (`apps/web`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Yes | Public backend API base URL (e.g. `https://api.yourdomain.com/api`) |

---

## 3. MongoDB Atlas Setup

1. **Network Access**: Restrict Atlas IP access to your backend host's outbound IPs (never leave `0.0.0.0/0` open in production if static egress IPs are available).
2. **Vector Search Index**: On the `knowledgechunks` collection, create a Vector Search index named `knowledge_vector_index`:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 1536,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "userId"
    },
    {
      "type": "filter",
      "path": "documentId"
    }
  ]
}
```

3. **Backups & Restore**:
   - Enable **MongoDB Atlas Cloud Backups** (daily snapshots + Continuous Cloud Backup for point-in-time recovery).
   - For manual verification or emergency snapshot export: `mongodump --uri="$MONGODB_URI" --archive=backup-$(date +%F).gz --gzip`.
   - Restore via Atlas UI (Point-in-Time Restore to staging cluster first) or `mongorestore --uri="$MONGODB_URI" --archive=backup.gz --gzip`.

---

## 4. Initial Admin Provisioning

Run once against the target database with `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` set in the environment:

```bash
node apps/api/src/scripts/seedAdmin.js
```

---

## 5. Health & Readiness Checks

- **Liveness**: `GET /api/health` → returns `200` with uptime and DB state.
- **Readiness**: `GET /api/ready` → returns `200` when MongoDB is connected, `503` when disconnected.

---

## 6. CORS, Cookies & HTTPS

- Both frontend and backend **must** be served over **HTTPS** in production so `httpOnly` refresh cookies (`secure: true`, `sameSite: "lax"`) are transmitted securely.
- Set `CLIENT_URL` / `CORS_ORIGINS` to your exact HTTPS frontend domain(s).

---

## 7. Rollback Procedure

1. **Frontend (Vercel)**: Instant rollback to the previous verified deployment from the Vercel Deployments dashboard.
2. **Backend (Render / Fly / Railway)**: Roll back to the previous container/release image.
3. **Database**: Never run destructive schema drops on rollback. Restore from the most recent Atlas snapshot into a staging cluster first to verify data integrity before promoting.
