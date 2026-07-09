
export class InvalidStateError extends Error { }

export class ResourceNotFoundError extends Error {
    constructor() {
        super('Resource not found');
    }
}
