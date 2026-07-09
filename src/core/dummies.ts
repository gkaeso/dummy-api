import { DummyRepository, InMemoryDummyRepository } from "../db/database";

export interface Dummy {
    id: string;
    value: string;
}

export type DummyCreate = Omit<Dummy, "id">;

export class DummyService {

    constructor(
        private readonly dummyRepository: DummyRepository,
    ) { }

    async findAll(): Promise<Dummy[]> {
        return this.dummyRepository.findAll();
    };

    async findById(id: string): Promise<Dummy | null> {
        return this.dummyRepository.findById(id);
    };

    async create(dummy: DummyCreate): Promise<Dummy> {
        return this.dummyRepository.create(dummy);
    };

    async update(dummy: Dummy): Promise<Dummy> {
        return this.dummyRepository.update(dummy);
    };

    async deleteById(id: string): Promise<void> {
        return this.dummyRepository.deleteById(id);
    };

};

export const dummyService: DummyService = new DummyService(new InMemoryDummyRepository());
