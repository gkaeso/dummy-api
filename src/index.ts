import Elysia from 'elysia';
import { env } from 'bun';

const api = new Elysia()
    .get('/', () => ({
        uptime: Bun.nanoseconds(),
    }))
    .listen(env.PORT);

export type Api = typeof api;

console.log(`🚀 Server is running at ${api.server?.hostname}:${api.server?.port}`);
