# CodeLens

CodeLens is an AI-powered code explanation workspace and API. Paste a code snippet, choose the language, explanation depth, and a Gemini model, then receive a structured explanation with line-by-line guidance, complexity analysis, key concepts, and improvement suggestions.

## Highlights

- Web interface for exploring code explanations
- Structured explanations powered by Google Gemini
- Beginner, Intermediate, and Deep Dive explanation levels
- Versioned API for programmatic access
- Bring-your-own Gemini API key support
- Optional signed webhooks for completed explanations

## Tech stack

- [Next.js](https://nextjs.org/) App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Google Gemini via [`@google/genai`](https://www.npmjs.com/package/@google/genai)

## Requirements

- Node.js 20 or newer
- npm
- A Google Gemini API key

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Then update `.env.local`:

   ```env
   GEMINI_API_KEY=your-gemini-api-key
   CLIENT_API_KEYS=dev-key-123
   WEBHOOK_SECRET=replace-with-a-long-random-secret
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

Complete API documentation is available at [http://localhost:3000/docs](http://localhost:3000/docs).

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes, unless every request supplies a key | Server-side fallback Gemini API key |
| `CLIENT_API_KEYS` | Yes for `/api/v1/*` access | Comma-separated keys accepted through `x-api-key` |
| `WEBHOOK_SECRET` | Recommended for webhooks | Secret used to sign outbound webhook payloads |

Never commit `.env.local` or real API keys. `.env.example` is safe to commit.

## API overview

All versioned endpoints require the `x-api-key` header.

### `GET /api/v1/health`

Returns the service status and current timestamp.

### `POST /api/v1/explain`

Generates a structured explanation for a code snippet.

```bash
curl -X POST http://localhost:3000/api/v1/explain \
  -H "Content-Type: application/json" \
  -H "x-api-key: dev-key-123" \
  -H "x-gemini-api-key: your-gemini-key" \
  -d '{
    "code": "function add(a, b) { return a + b; }",
    "language": "JavaScript",
    "level": "Beginner",
    "model": "gemini-2.0-flash"
  }'
```

Request fields include `code`, `language`, `level`, and optional `model`, `apiKey`, and `webhookUrl`. A Gemini key supplied through `x-gemini-api-key` takes precedence over the body and server-side fallback key.

### `POST /api/v1/webhooks/test`

Sends a test event to a supplied `webhookUrl` so delivery can be verified.

### `POST /api/models`

Lists available Gemini content-generation models. This endpoint does not require the CodeLens client API key and accepts an optional `apiKey` in the request body.

For complete request and response examples, see the in-app [API documentation](http://localhost:3000/docs).

## Webhooks

When `webhookUrl` is included in an explanation request, CodeLens sends a `POST` request after the explanation is generated. Payloads include the `code.explained` event, timestamp, completion status, and explanation data. Requests are signed with HMAC-SHA256 in the `x-codelens-signature` header using `WEBHOOK_SECRET`.

## Available scripts

```bash
npm run dev      # Start the development server
npm run build    # Create a production build
npm start        # Serve the production build
npm run lint     # Run ESLint
```

## Project structure

```text
src/
├── app/          # Pages, API routes, and global styles
├── components/   # Reusable interface components
└── lib/          # Gemini integration, auth, webhooks, and types
public/           # Static assets
```

## Deployment

CodeLens can be deployed to any platform that supports Next.js. For Vercel, import the repository, configure the environment variables above, and deploy. Use production `CLIENT_API_KEYS` and `WEBHOOK_SECRET` values before exposing the API publicly.

## License

No license has been specified for this project yet.
