import { beforeEach, describe, expect, it } from 'bun:test';
import { dummiesRoutes } from './dummies';
import { DummyCreate, DummyService } from '../core/dummies';
import { DummyRepository, InMemoryDummyRepository } from '../db/database';
import { AnyElysia } from 'elysia';

describe('DummyApi', () => {

    const url = 'http://localhost/dummies';

    let repository: DummyRepository;
    let service: DummyService;
    let api: AnyElysia;

    beforeEach(() => {
        repository = new InMemoryDummyRepository();
        service = new DummyService(repository);
        api = dummiesRoutes(service);
    });

    describe('find all', () => {
        it('should return success', async () => {
            const response = await api.handle(new Request(url));

            expect(response.status).toEqual(200);
        });

        it('when no value, should return empty array', async () => {
            const response = await api.handle(new Request(url));

            expect(await response.json()).toEqual([]);
        });
    });

    describe('create', () => {
        it('should return created', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };

            const response = await api.handle(new Request(url, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify(dummyCreate),
            }));

            expect(response.status).toEqual(201);
        });

        it('should create and return object', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };

            const response = await api.handle(new Request(url, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify(dummyCreate),
            })).then(r => r.json());

            expect(response.id).toBeTruthy();
            expect(response.value).toEqual(dummyCreate.value);
        });

        it('should create different resources', async () => {
            const dummyCreate1: DummyCreate = { value: 'one' };
            const dummyCreate2: DummyCreate = { value: 'two' };

            const response1 = await api.handle(new Request(url, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify(dummyCreate1),
            })).then(r => r.json());

            const response2 = await api.handle(new Request(url, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify(dummyCreate2),
            })).then(r => r.json());

            expect(response1.id).not.toEqual(response2.id);
        });

        it('when wrong body, should return bad request', async () => {
            const wrongRequest = { data: 'one' };

            const response = await api.handle(new Request(url, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify(wrongRequest),
            }));

            expect(response.status).toEqual(400);
        });
    });

    describe('find by id', () => {
        it('should return success', async () => {
            const dummy = await repository.create({ value: 'one' });

            const response = await api.handle(new Request(`${url}/${dummy.id}`));

            expect(response.status).toEqual(200);
        });

        it('should return object', async () => {
            const dummy = await repository.create({ value: 'one' });

            const response = await api.handle(new Request(`${url}/${dummy.id}`)).then(r => r.json());

            expect(response).toEqual(dummy);
        });

        it('when wrong path id, should return bad request', async () => {
            const response = await api.handle(new Request(`${url}/12345`));

            expect(response.status).toEqual(400);
        });

        it('when no resource, should return not found', async () => {
            const response = await api.handle(new Request(`${url}/${crypto.randomUUID()}`));

            expect(response.status).toEqual(404);
        });
    });

    describe('update', () => {
        it('should return success', async () => {
            const dummy = await repository.create({ value: 'one' });

            const response = await api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ ...dummy }),
            }));

            expect(response.status).toEqual(200);
        });

        it('should update and return object', async () => {
            const dummy = await repository.create({ value: 'one' });

            const response = await api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ ...dummy, value: 'two' }),
            }));

            expect(await response.json()).toEqual({
                ...dummy,
                value: 'two',
            });
        });

        it('when wrong body, should return bad request', async () => {
            const dummy = await repository.create({ value: 'one' });

            const response = await api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ data: 'two' }),
            }));

            expect(response.status).toEqual(400);
        });

        it('when no resource, should return not found', async () => {
            const response = await api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ value: 'one' }),
            }));

            expect(response.status).toEqual(404);
        });
    });

    describe('delete by id', () => {
        it('should return no content', async () => {
            const dummy = await repository.create({ value: 'one' });

            const response = await api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'DELETE',
                headers: {
                    'content-type': 'application/json'
                }
            }));

            expect(response.status).toEqual(204);
        });

        it('when wrong path id, should return bad request', async () => {
            const response = await api.handle(new Request(`${url}/12345`, {
                method: 'DELETE',
                headers: {
                    'content-type': 'application/json'
                }
            }));

            expect(response.status).toEqual(400);
        });

        it('when no resource, should work', async () => {
            const response = await api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
                method: 'DELETE',
                headers: {
                    'content-type': 'application/json'
                }
            }));

            expect(response.status).toEqual(204);
        });
    });

});
