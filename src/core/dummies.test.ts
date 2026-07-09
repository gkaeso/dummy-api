import { describe, expect, it, mock } from 'bun:test';
import { Dummy, DummyCreate, DummyService } from './dummies';
import { DummyRepository } from '../db/database';
import { ResourceNotFoundError } from './errors';

describe('DummyService', () => {

    const repository: DummyRepository = {
        findAll: mock(),
        findById: mock(),
        create: mock(),
        update: mock(),
        deleteById: mock(),
    };
    const service = new DummyService(repository);

    describe('findAll', () => {
        it('should return all', async () => {
            const dummies: Dummy[] = [
                { id: crypto.randomUUID(), value: 'one' },
                { id: crypto.randomUUID(), value: 'two' },
            ];
            repository.findAll = mock(async () => dummies);

            expect(await service.findAll()).toEqual(dummies);
        });
    });


    describe('findById', () => {
        it('when exists, should return', async () => {
            const dummy: Dummy = { id: crypto.randomUUID(), value: 'one' };
            repository.findById = mock(async () => dummy);

            expect(await service.findById(dummy.id)).toEqual(dummy);
        });

        it('when not exists, should be null', async () => {
            repository.findById = mock(async () => null);

            expect(await service.findById(crypto.randomUUID())).toBe(null);
        });
    });


    describe('create', () => {
        it('should create and return', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };
            const dummy: Dummy = { ...dummyCreate, id: crypto.randomUUID() };
            repository.create = mock(async () => dummy);

            expect(await service.create(dummyCreate)).toEqual(dummy);
        });
    });


    describe('update', () => {
        it('should update and return', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };
            const dummy: Dummy = { ...dummyCreate, id: crypto.randomUUID() };
            repository.create = mock(async () => dummy);

            expect(await service.create(dummyCreate)).toEqual(dummy);
        });

        it('when not exists, should throw', async () => {
            const dummy: Dummy = { id: crypto.randomUUID(), value: 'one' };
            repository.update = mock(async () => { throw new ResourceNotFoundError(); });

            expect(() => service.update(dummy)).toThrowError(ResourceNotFoundError);
        });
    });


    describe('deleteById', () => {
        it('should delete', async () => {
            expect(await service.deleteById(crypto.randomUUID())).toBeUndefined();
        });
    });

});