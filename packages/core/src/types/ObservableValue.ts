/**
 * A value that changes. `get` gives the same object until it does, and `subscribe` never calls back at once. This is what `useSyncExternalStore` wants.
 *
 * @example
 * ```ts
 * const stop = run.subscribe(() => render(run.get()));
 * ```
 */
export type ObservableValue<Value> = {
  get: () => Value;
  subscribe: (listener: () => void) => () => void;
};
