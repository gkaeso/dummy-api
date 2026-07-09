import { Dummy, DummyCreate } from "../core/dummies";
import { ResourceNotFoundError } from '../core/errors';

/**
 * 
 * @param dummy updates the dummy
 * @returns the updated dummy
 * @throws @see ResourceNotFoundError if the dummy does not
 */
export interface DummyRepository {
    findAll: () => Promise<Dummy[]>;
    findById: (id: string) => Promise<Dummy | null>;
    create(dummy: DummyCreate): Promise<Dummy>;
    update: (dummy: Dummy) => Promise<Dummy>;
    deleteById: (id: string) => Promise<void>;
}

export class InMemoryDummyRepository implements DummyRepository {

    private readonly cache = new Map<string, Dummy>();

    async findAll(): Promise<Dummy[]> {
        return Array.from(this.cache.values());
    }

    async findById(id: string): Promise<Dummy | null> {
        return this.cache.get(id) ?? null;
    }

    async create(value: DummyCreate): Promise<Dummy> {
        const dummy: Dummy = {
            ...value,
            id: crypto.randomUUID(),
        };
        this.cache.set(dummy.id, dummy);
        return dummy;
    }

    async update(dummy: Dummy): Promise<Dummy> {
        if (!this.cache.has(dummy.id)) {
            throw new ResourceNotFoundError();
        }
        this.cache.set(dummy.id, dummy);
        return dummy;
    }

    async deleteById(id: string): Promise<void> {
        this.cache.delete(id);
    }

}
