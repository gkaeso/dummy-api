import { AsyncLocalStorage } from "async_hooks";
import { InvalidContextError } from "./errors";

export interface AppContext {
    tenantId: string;
}

const storage = new AsyncLocalStorage<AppContext>();

export const getContext = (): AppContext => {
    const context = storage.getStore();
    if (!context) {
        throw new InvalidContextError('no tenancy context');
    }
    return context;
};

export const withContext = <T>(context: AppContext, func: () => T): T => {
    return storage.run(context, func);
};
