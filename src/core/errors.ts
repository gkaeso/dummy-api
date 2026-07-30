
export class ResourceNotFoundError extends Error {
    constructor() {
        super('Resource not found');
    }
}

export class InvalidContextError extends Error {
    constructor(message?: string) {
        super(message);
    }
}
