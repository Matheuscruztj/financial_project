# Swagger/OpenAPI

The API documentation is available via Swagger UI.

- URL: `http://localhost:30001/api-docs`
- Enabled when `NODE_ENV=development`.

To enable in production, remove the environment condition in `src/index.ts` (mounting Swagger UI at `/api-docs`).
