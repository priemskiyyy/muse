/**
 * Ends an answer of the provider when the signal says so, also when `fetch` does not hear of it.
 *
 * The adapter for OpenRouter puts the signal into a `Request` that nobody holds, and Node passes nothing on to one that it has forgotten. The provider would go on writing, and that is paid.
 */
export const endWith = (answer: Promise<Response>, signal: AbortSignal) => {
  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), {
      once: true,
    });
  });

  // One that comes after the stop ends here, too, as soon as it is there.
  const cut = answer.then(
    (response) =>
      new Response(
        response.body?.pipeThrough(new TransformStream(), { signal }),
        response,
      ),
  );

  return Promise.race([cut, stopped]);
};
