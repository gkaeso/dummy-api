import { describe, expect, it } from "bun:test";
import { AppContext, getContext, withContext } from "./context";
import { InvalidContextError } from './errors';

describe('getContext', () => {

    it('when no context, should throw', () => {
        expect(() => getContext()).toThrowError(InvalidContextError);
    });

    it('when context, should get context', () => {
        const context: AppContext = {
            user: {
                id: "1",
                name: "abc",
                email: "abc@mail.com",
            },
        };
        expect(withContext(context, () => getContext())).toEqual(context);
    });

});

describe("withContext", () => {

    it("should execute callback", async () => {
        const context: AppContext = {
            user: {
                id: "1",
                name: "abc",
                email: "abc@mail.com",
            },
        };
        expect(withContext(context, () => ({ user: { ...context.user, name: 'def' } }))).toEqual({
            user: {
                id: '1',
                name: 'def',
                email: 'abc@mail.com'
            }
        });
    });

    it("contexts should not leak between concurrent requests", async () => {
        const results: Record<string, AppContext | unknown> = {};

        const simulateRequest = async (id: string, delayMs: number): Promise<unknown> => {
            return new Promise((resolve) => {
                setTimeout(() => {
                    try {
                        results[id] = getContext();
                    } catch (err: unknown) {
                        results[id] = err;
                    }
                    resolve(undefined);
                }, delayMs);
            });
        };

        const context1: AppContext = { user: { id: "1", name: "abc", email: "abc@mail.com" } };
        const context2: AppContext = { user: { id: "2", name: "def", email: "def@mail.com" } };

        await Promise.all([
            withContext(context1, () => simulateRequest("req1", 50)),
            withContext(context2, () => simulateRequest("req2", 10)),
        ]);

        expect(results["req1"]).toEqual(context1);
        expect(results["req2"]).toEqual(context2);
    });

});
