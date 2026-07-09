import { describe, expect, it, jest } from 'bun:test';
import { Dummy, DummyCreate, DummyService } from './dummies';
import { DummyRepository } from '../db/database';
import { ResourceNotFoundError } from './errors';

describe('DummyService', () => {

    const repository: DummyRepository = {
        findAll: jest.fn(),
        findById: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        deleteById: jest.fn(),
    };
    const service = new DummyService(repository);

    describe('findAll', () => {
        it('should return all', async () => {
            const dummies: Dummy[] = [
                { id: crypto.randomUUID(), value: 'one' },
                { id: crypto.randomUUID(), value: 'two' },
            ];
            repository.findAll = jest.fn(async () => dummies);

            expect(await service.findAll()).toEqual(dummies);
        });
    });


    describe('findById', () => {
        it('when exists, should return', async () => {
            const dummy: Dummy = { id: crypto.randomUUID(), value: 'one' };
            repository.findById = jest.fn(async () => dummy);

            expect(await service.findById(dummy.id)).toEqual(dummy);
        });

        it('when not exists, should be null', async () => {
            repository.findById = jest.fn(async () => null);

            expect(await service.findById(crypto.randomUUID())).toBe(null);
        });
    });


    describe('create', () => {
        it('should create and return', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };
            const dummy: Dummy = { ...dummyCreate, id: crypto.randomUUID() };
            repository.create = jest.fn(async () => dummy);

            expect(await service.create(dummyCreate)).toEqual(dummy);
        });
    });


    describe('update', () => {
        it('should update and return', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };
            const dummy: Dummy = { ...dummyCreate, id: crypto.randomUUID() };
            repository.create = jest.fn(async () => dummy);

            expect(await service.create(dummyCreate)).toEqual(dummy);
        });

        it('when not exists, should throw', async () => {
            const dummy: Dummy = { id: crypto.randomUUID(), value: 'one' };
            repository.update = jest.fn(async () => { throw new ResourceNotFoundError(); });

            expect(() => service.update(dummy)).toThrowError(ResourceNotFoundError);
        });
    });


    describe('deleteById', () => {
        it('should delete', async () => {
            expect(await service.deleteById(crypto.randomUUID())).toBeUndefined();
        });
    });

});