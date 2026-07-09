import { t } from 'elysia';

export const UUIDto = t.String({ format: "uuid" });

export const ErrorDto = t.Object({ message: t.String() });
