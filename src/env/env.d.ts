declare module "bun" {
    interface Env {
        ENV_NAME: string;
        PORT: number;
        DATABASE_URL: string;
        BETTER_AUTH_SECRET: string;
        BETTER_AUTH_URL: string;
    }
}
