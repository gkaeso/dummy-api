import { AnyElysia, Elysia, status, t } from "elysia";
import { ErrorDto, UUIDto } from './dto';
import { DummyService } from '../core/dummies';
import { ResourceNotFoundError } from '../core/errors';

const DummyDto = t.Object({
    id: UUIDto,
    value: t.String(),
});

const DummyCreateDto = t.Object({
    value: t.String(),
});
const DummyUpdateDto = t.Object({
    value: t.String(),
});

export const dummiesRoutes = (dummyService: DummyService): AnyElysia => new Elysia({ prefix: "dummies" })
    .onBeforeHandle(({ request, set }) => {
        if (request.method === 'POST') {
            set.status = 201;
        }
    })
    .onError(({ error, status }) => {
        if ('code' in error && error.code === 'VALIDATION') {
            return status(400, error);
        }
        if (error instanceof ResourceNotFoundError) {
            return status(404, error);
        }
        console.log('error is', error);
        return error;
    })
    .get(
        "/",
        async () => dummyService.findAll(),
        {
            response: {
                200: t.Array(DummyDto),
            },
        },
    )
    .post(
        "/",
        async ({ body }) => dummyService.create(body),
        {
            body: DummyCreateDto,
            response: {
                201: DummyDto,
                400: ErrorDto,
            },
        },
    )
    .get(
        "/:id",
        async ({ params: { id } }) => {
            const dummy = await dummyService.findById(id);
            return dummy ?? status(404, { message: 'Resource not found' });
        },
        {
            params: t.Object({ id: UUIDto }),
            response: {
                200: DummyDto,
                400: ErrorDto,
                404: ErrorDto,
            },
        },
    )
    .put(
        "/:id",
        async ({ params: { id }, body }) => dummyService.update({ id, ...body, }),
        {
            params: t.Object({ id: UUIDto }),
            body: DummyUpdateDto,
            response: {
                200: DummyDto,
                400: ErrorDto,
                404: ErrorDto,
            },
        },
    )
    .delete(
        "/:id",
        async ({ params: { id } }) => {
            await dummyService.deleteById(id);
            return new Response(null, { status: 204 }); // Elysia won't accept status(204) - https://github.com/elysiajs/elysia/pull/1833
        },
        {
            params: t.Object({ id: UUIDto }),
            response: {
                204: t.Void(),
                400: ErrorDto,
            },
        },
    );
