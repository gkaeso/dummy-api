import Elysia from "elysia";
import { env } from "bun";
import { dummiesRoutes } from './routes/dummies';
import { DummyService } from './core/dummies';
import { InMemoryDummyRepository } from './db/database';

const dummyService = new DummyService(new InMemoryDummyRepository());

const api = new Elysia()
    .use(dummiesRoutes(dummyService))
    .listen(env.PORT);

export type Api = typeof api;

console.log(`🚀 Server is running at ${api.server?.hostname}:${api.server?.port}`);
