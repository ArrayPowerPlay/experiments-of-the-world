/**
 * Long calculations cut into small steps, so that they can be spread over many frames without stopping the picture.
 * A calculation is a generator that pauses (`yield`) after every small piece of work and returns its result at the end.
 */

/** Work that pauses often and finally returns a T. */
export type Steps<T> = Generator<void, T, void>;

/** Does all remaining steps at once and returns the result. */
export function finish<T>(steps: Steps<T>): T {
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/** Does steps until `budgetMs` is used up. Returns the last step taken; its `done` says whether the work is finished. */
export function advance<T>(steps: Steps<T>, budgetMs: number): IteratorResult<void, T> {
  const end = performance.now() + budgetMs;
  for (;;) {
    const step = steps.next();
    if (step.done || performance.now() >= end) return step;
  }
}
