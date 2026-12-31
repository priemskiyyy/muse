// One bug each, planted by `mutate.mjs`. `before` has to be in the file exactly once.

const core = "packages/core/src";
const internal = `${core}/utils/internal`;
const testing = `${core}/testing`;
const ai = "packages/ai/src/utils";
const tanstack = "packages/tanstack/src/utils";
const react = "packages/react/src";
const effect = "packages/effect/src/utils";
const mock = `${core}/mock`;
const postgres = "packages/postgres/src/utils";
const d1 = "packages/d1/src";
const purse = "packages/purse/src/utils";

export const mutants = [
  // Law 1: `done` always passed the schema and the checks.
  {
    name: "the checks are not asked",
    file: `${internal}/checkAnswer.ts`,
    before: "(prompt.checks ?? []).flatMap(",
    after: "(prompt.checks ?? []).slice(1_000).flatMap(",
  },
  {
    name: "the schema is not asked",
    file: "packages/core/src/utils/internal/checkAnswer.ts",
    before: "return { issues: formatIssues(read.issues), isOwn: false };",
    after: "return { data: shape.unwrap(raw), isOwn: false };",
  },
  {
    name: "a model does not see its last answer",
    file: `${internal}/toRepair.ts`,
    before: "raw === undefined",
    after: "raw !== null",
  },
  {
    name: "a model does not hear what was wrong",
    file: "packages/core/src/utils/internal/toRepair.ts",
    before: 'issues.map((issue) => `- ${issue}`).join("\\n")',
    after: 'issues.join("").slice(0, 0)',
  },
  {
    name: "the last answer of a model is not marked as data",
    file: `${internal}/toRepair.ts`,
    before: "untrusted(JSON.stringify(raw))",
    after: "say(JSON.stringify(raw))",
  },
  {
    name: "a repair that nobody can pay hides the first answer",
    file: `${internal}/askWithRepair.ts`,
    before: 'repaired.status === "too expensive" || ',
    after: "",
  },
  {
    name: "a list goes to the model as it is",
    file: `${internal}/createShape.ts`,
    before: 'own["type"] === "object"',
    after: 'own["type"] !== null',
  },
  {
    name: "a reference points to the object around it",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "[WRAP_FIELD]: pointInside(value, place),",
    after: "[WRAP_FIELD]: value,",
  },
  {
    name: "what a reference points to is gone",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "{ definitions: pointInside(definitions, place) }",
    after: "{}",
  },
  {
    name: "a prompt gets the input as somebody wrote it",
    file: `${internal}/readInput.ts`,
    before: "return read.value;",
    after: "return given;",
  },
  {
    name: "a wrong input reaches the model",
    file: `${internal}/readInput.ts`,
    before: "read.issues !== undefined",
    after: "read.issues?.length === 0",
  },
  {
    name: "a cut off answer asks the next model",
    file: `${internal}/preparePrompt.ts`,
    before: '["invalid", "refused", "unavailable"]',
    after: '["invalid", "refused", "unavailable", "cut off"]',
  },
  {
    name: "a text of others closes its own mark",
    file: `${internal}/markUntrusted.ts`,
    before: 'text.replace(MARK, "&lt;")',
    after: 'text.replaceAll("</untrusted>", "")',
  },
  {
    name: "nobody tells the model what the mark means",
    file: `${internal}/toPlainParts.ts`,
    before: '[{ type: "text", text: RULE }, ...parts]',
    after: "parts",
  },

  // Law 2: what was spent and the worst price of the next attempt are never above `most`.
  {
    name: "the most is not compared",
    file: `${internal}/Tally.ts`,
    before: "this.#spent + worst > this.#most",
    after: "this.#spent + worst > Infinity",
  },
  {
    name: "only the first attempt is compared",
    file: `${internal}/Tally.ts`,
    before: "this.#spent + worst > this.#most",
    after: "worst > this.#most",
  },
  {
    name: "an unknown cost leaves the whole limit",
    file: "packages/core/src/utils/internal/askInTurn.ts",
    before: "Math.max(worst ?? 0, known)",
    after: "known",
  },
  {
    name: "an unknown price is free",
    file: `${internal}/priceRequest.ts`,
    before: "if (price === null) {\n    return null;",
    after: "if (price === null) {\n    return 0;",
  },
  {
    name: "a budget does not ask for the price",
    file: `${internal}/attempt.ts`,
    before: "budget !== null && worst === null",
    after: "budget === null && worst === null && tally === null",
  },
  {
    name: "a picture is free",
    file: `${internal}/priceRequest.ts`,
    before: "pictures > 0 && price.image === undefined",
    after: "pictures < 0",
  },
  {
    name: "letters are counted and not bytes",
    file: `${internal}/countBytes.ts`,
    before: "encoder.encode(text).length",
    after: "text.length",
  },
  {
    name: "the schema is not a part of the question",
    file: `${internal}/priceRequest.ts`,
    before: "[json, ...(tools?.list ?? [])]",
    after: "[...(tools?.list ?? [])]",
  },
  {
    name: "a dearer kept token is forgotten",
    file: `${internal}/priceRequest.ts`,
    before:
      "Math.max(price.in, price.cache?.read ?? 0, price.cache?.write ?? 0)",
    after: "price.in",
  },
  {
    name: "a cost is rounded down",
    file: `${internal}/toMicro.ts`,
    before: "Math.ceil(",
    after: "Math.floor(",
  },
  {
    name: "a limit is rounded up",
    file: `${internal}/toLimit.ts`,
    before: "Math.floor(usd * MICRO + DUST)",
    after: "Math.ceil(usd * MICRO)",
  },
  {
    name: "a price that is no number goes through",
    file: `${internal}/verifyPrice.ts`,
    before: "if (!isAmount(usd)) {",
    after: "if (usd < 0) {",
  },
  {
    name: "a budget reserves nothing",
    file: `${core}/utils/createBudget.ts`,
    before: "held += amount;",
    after: "held += 0;",
  },
  {
    name: "a budget does not wait",
    file: `${core}/utils/createBudget.ts`,
    before: "isHopeless = spent + amount > most",
    after: "isHopeless = spent + held + amount > most",
  },
  {
    name: "a crash is free",
    file: `${core}/utils/createBudget.ts`,
    before: "let used = ask.most;",
    after: "let used = 0;",
  },

  // Law 3: every attempt that was billed is in the cost, and unknown is `null`.
  {
    name: "a failed attempt is not in the cost",
    file: `${internal}/Tally.ts`,
    before: "this.#cost = addCosts(this.#cost, attempt.cost);",
    after:
      'this.#cost = attempt.status === "said" ? addCosts(this.#cost, attempt.cost) : this.#cost;',
  },
  {
    name: "unknown is 0",
    file: `${internal}/addCosts.ts`,
    before:
      "one.usd === null || other.usd === null ? null : one.usd + other.usd",
    after: "(one.usd ?? 0) + (other.usd ?? 0)",
  },
  {
    name: "a cost that is no number goes through",
    file: `${internal}/readCost.ts`,
    before: "isAmount(usd) ? usd : null",
    after: "usd",
  },
  {
    name: "kept tokens are counted twice",
    file: `${core}/utils/priceTokens.ts`,
    before: "Math.max(0, tokens.in - read - write)",
    after: "tokens.in",
  },
  {
    name: "more kept tokens than others make it cheaper",
    file: `${core}/utils/priceTokens.ts`,
    before: "Math.max(0, tokens.in - read - write)",
    after: "(tokens.in - read - write)",
  },

  // Law 4: after a stop no model is asked.
  {
    name: "a stop asks the next model",
    file: `${internal}/askPrompt.ts`,
    before:
      'if (outcome.status === "stopped") {\n      return settle(outcome);',
    after:
      'if (outcome.status === "stopped") {\n      if (second !== undefined) {\n        await second.model.ask({ prompt: prepared.name, say, json: prepared.shape.json, maxTokens: 1, signal: new AbortController().signal });\n      }\n\n      return settle(outcome);',
  },
  {
    name: "who left the line is asked for",
    file: "packages/core/src/utils/internal/askInTurn.ts",
    before: "Whoever has left pays nothing.\n  if (isOver(signal)) {",
    after:
      "Whoever has left pays nothing.\n  if (isOver(signal) && worst === -1) {",
  },
  {
    name: "whoever leaves waits for a budget that is slow",
    file: "packages/core/src/utils/internal/spend.ts",
    before: "if (begun === null) {\n        resolve(",
    after: 'if (begun === null && id === "") {\n        resolve(',
  },
  {
    name: "whoever leaves does not hear what the model has cost by then",
    file: "packages/core/src/utils/internal/spend.ts",
    before: "if (begun === null) {\n        resolve(",
    after: 'if (id !== "") {\n        resolve(',
  },
  {
    name: "whoever has left takes the lease again",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "    if (isOver(signal)) {\n      return null;\n    }\n",
    after: "",
  },
  {
    name: "leaving the line takes until the others are done",
    file: `${core}/utils/createBudget.ts`,
    before: "onAbort(signal, go)",
    after: "onAbort(undefined, go)",
  },
  {
    name: "an answer after the stop is given to somebody who left",
    file: `${internal}/attempt.ts`,
    before: "if (isOver(signal)) {\n    tally.add({ ...seen",
    after: "if (isOver(undefined)) {\n    tally.add({ ...seen",
  },
  {
    name: "a silent model holds us",
    file: `${internal}/askModel.ts`,
    before: "}, timeout);",
    after: "}, timeout * 10_000);",
  },
  {
    name: "a model that nobody waits for does not hear it",
    file: `${internal}/askModel.ts`,
    before: "end(heard);\n      controller.abort();",
    after: "end(heard);",
  },
  {
    name: "what is written after the end is shown",
    file: `${internal}/askModel.ts`,
    before: "if (isOpen) {",
    after: "if (isOpen || timeout > 0) {",
  },

  // Law 5: one `for` is paid once.
  {
    name: "two ask twice",
    file: `${internal}/Crowd.ts`,
    before: "this.#questions.set(key, question);",
    after: "",
  },
  {
    name: "one who leaves stops the other",
    file: `${internal}/Crowd.ts`,
    before: "isLeft && question.waiting > 0",
    after: "isLeft && question.waiting > 1_000",
  },
  {
    name: "nobody stops a model that nobody waits for",
    file: `${internal}/Crowd.ts`,
    before: "question.stop.abort();",
    after: "",
  },
  {
    name: "whoever comes late is stopped with the last one",
    file: `${internal}/Crowd.ts`,
    before: "if (question.stop.signal.aborted) {",
    after: "if (question.stop.signal.aborted && question.waiting > 0) {",
  },
  {
    name: "everybody gets the whole bill",
    file: `${internal}/Crowd.ts`,
    before: "return { ...answer, cost: createFree(), attempts: [] };",
    after: "return answer;",
  },
  {
    name: "a bad answer keeps the lease",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: 'await letGo();\n\n        return { answer, store: "let go" };',
    after: 'return { answer, store: "let go" };',
  },
  {
    name: "what the schema made is kept",
    file: `${internal}/askKept.ts`,
    before: "lease.keep({ value: raw.value, model: answer.model })",
    after:
      'lease.keep({ value: "data" in answer ? answer.data : null, model: answer.model })',
  },
  {
    name: "a store that breaks takes a paid answer away",
    file: "packages/core/src/utils/internal/isDone.ts",
    before: "() => end(false),",
    after: "(error: unknown) => {\n        throw error;\n      },",
  },
  {
    name: "another input gets the old answer",
    file: `${internal}/Lease.ts`,
    before: "input: this.#print,",
    after: 'input: "",',
  },
  {
    name: "another input joins a question that runs",
    file: `${internal}/Crowd.ts`,
    before: "if (question.text !== text) {",
    after: "if (question.text === null) {",
  },
  {
    name: "a lease is never taken again",
    file: `${internal}/Lease.ts`,
    before: "if (this.#until - this.#now() >= this.#lasts - SPARE / 2) {",
    after: "if (this.#until > 0) {",
  },
  {
    name: "the lease is over before the model has to be",
    file: `${internal}/Lease.ts`,
    before: "timeout + SPARE",
    after: "SPARE / 1_000",
  },
  {
    name: "two dates look the same",
    file: `${internal}/toCanonical.ts`,
    before: "if (json !== null) {",
    after: 'if (json !== null && json.value === "") {',
  },
  {
    name: "an input of another realm cannot be compared",
    file: `${internal}/toCanonical.ts`,
    before: "Object.getPrototypeOf(prototype) === null",
    after: "prototype === Object.prototype",
  },
  {
    name: "two maps look the same",
    file: `${internal}/toCanonical.ts`,
    before: "if (!isPlain(value)) {",
    after: "if (!isPlain(value) && Array.isArray(value)) {",
  },
  {
    name: "the order of the fields matters",
    file: `${internal}/toCanonical.ts`,
    before: "fields.sort().join()",
    after: "fields.join()",
  },
  {
    name: "the store can read the question",
    file: `${internal}/toPrint.ts`,
    before: 'crypto.subtle.digest("SHA-256", bytes)',
    after: "Promise.resolve(bytes)",
  },

  // Law 6: no text in the diagnostics.
  {
    name: "the diagnostics say why an answer was wrong",
    file: `${internal}/Desk.ts`,
    before: "await write({ status: answer.status, store });",
    after:
      'await write({ status: answer.status, store });\n      Reflect.set(this.#diagnostics.get().at(-1) ?? {}, "why", answer);',
  },
  {
    name: "the diagnostics say what has thrown",
    file: `${internal}/Desk.ts`,
    before: 'await write({ status: "failed", store: null });',
    after:
      'await write({ status: "failed", store: null });\n      Reflect.set(this.#diagnostics.get().at(-1) ?? {}, "why", `${error}`);',
  },
  {
    name: "the diagnostics grow for ever",
    file: `${internal}/Desk.ts`,
    before: ".slice(1 - REMEMBERED)",
    after: ".slice(0)",
  },

  // A stream.
  {
    name: "the old partial stays on the screen",
    file: `${internal}/Screen.ts`,
    before: "if (this.#isUsed) {",
    after: "if (this.#isUsed && attempt.model === null) {",
  },
  {
    name: "no word of the new start",
    file: `${internal}/askInTurn.ts`,
    before: "isRestarted: tally.isAsked()",
    after: "isRestarted: false",
  },
  {
    name: "a model that nobody asked counts as a start",
    file: `${internal}/Tally.ts`,
    before: 'status !== "too expensive" || cost.usd !== 0',
    after: 'status !== "too expensive" || cost !== null',
  },
  {
    name: "a listener that throws stops the others",
    file: `${internal}/Value.ts`,
    before: "reportError(error);",
    after: "throw error;",
  },

  // The tools for tests.
  {
    name: "attack believes a function that throws",
    file: `${testing}/internal/watch.ts`,
    before: "return { problem: `it threw ${getMessage(error)}` };",
    after: 'return { problem: getMessage(error) === "" ? "" : `it threw` };',
  },
  {
    name: "attack leaves the second model alone",
    file: `${testing}/internal/SCENES.ts`,
    before: "fails: () => how,",
    after: "fails: ({ isFirst }) => (isFirst ? how : null),",
  },
  {
    name: "stress plays the same history every time",
    file: `${testing}/stress.ts`,
    before: "createHistory(seed + index)",
    after: "createHistory(seed)",
  },
  {
    name: "stress gives the first history and not the shortest",
    file: `${testing}/internal/shorten.ts`,
    before: "return shorten(candidate, again, play);",
    after: "return found;",
  },
  {
    name: "neighbouring seeds play the same",
    file: `${testing}/internal/createRandom.ts`,
    before: "  next();\n  next();\n  next();\n",
    after: "",
  },
  {
    name: "a silent mock answers",
    file: `${core}/mock/internal/failLike.ts`,
    before: "new Promise<Said>(() => {})",
    after:
      'new Promise<Said>((resolve) => { resolve({ status: "refused", cost }); })',
  },

  {
    name: "half a price is one",
    file: `${internal}/verifyPrice.ts`,
    before: "in: read, out, image = 0,",
    after: "in: read, out = 0, image = 0,",
  },

  // What an adapter says when there is no answer.
  {
    name: "a no of the provider has an unknown cost",
    file: `${core}/utils/toUnavailable.ts`,
    before: "(status < 500 || BUSY.includes(status));",
    after: "BUSY.includes(status);",
  },
  {
    name: "a provider that broke is free",
    file: `${core}/utils/toUnavailable.ts`,
    before: "(status < 500 || BUSY.includes(status));",
    after: "status < 600;",
  },
  {
    name: "a provider that was too slow is free",
    file: `${core}/utils/toUnavailable.ts`,
    before: "  !SLOW.includes(status) &&\n",
    after: "",
  },
  {
    name: "a date as retry-after is seconds",
    file: `${internal}/readRetryAfter.ts`,
    before: "return (Date.parse(header) - Date.now()) / 1_000;",
    after: "return Date.parse(header) / 1_000;",
  },
  {
    name: "a provider may send somebody away for a year",
    file: `${internal}/readRetryAfter.ts`,
    before: "Math.min(DAY, Math.max(0, seconds))",
    after: "Math.max(0, seconds)",
  },
  {
    name: "the written cache costs like the rest",
    file: `${core}/utils/priceTokens.ts`,
    before: "price.cache === undefined && write > 0",
    after: "price.cache === undefined && write < 0",
  },
  {
    name: "the message of an error is its code",
    file: `${internal}/askModel.ts`,
    before: "code: error.name",
    after: "code: error.message",
  },

  {
    name: "ai: the SDK tries again",
    file: `${ai}/toSettings.ts`,
    before: "maxRetries: 0,",
    after: "maxRetries: 1,",
  },
  {
    name: "ai: the model does not hear the limit",
    file: `${ai}/toSettings.ts`,
    before: "    maxOutputTokens: maxTokens,\n",
    after: "",
  },
  {
    name: "ai: a stop does not reach the provider",
    file: `${ai}/toSettings.ts`,
    before: "    abortSignal: signal,\n",
    after: "",
  },
  {
    name: "ai: the question gets into the telemetry",
    file: `${ai}/toSettings.ts`,
    before: "recordInputs: false",
    after: "recordInputs: true",
  },
  {
    name: "ai: the answer gets into the telemetry",
    file: `${ai}/toSettings.ts`,
    before: "recordOutputs: false",
    after: "recordOutputs: true",
  },
  {
    name: "ai: an error of a stream is lost",
    file: `${ai}/askInParts.ts`,
    before: "errors.push(error);",
    after: "errors.push();",
  },
  {
    name: "ai: a stream that broke in the middle was free",
    file: `${ai}/readError.ts`,
    before: "error instanceof Error && !hasWritten",
    after: "error instanceof Error",
  },
  {
    name: "ai: an answer without its end is garbled",
    file: `${ai}/readEnding.ts`,
    before: 'length: ({ cost }) => ({ status: "cut off", cost }),',
    after: "length: read,",
  },
  {
    name: "ai: nobody hears when to come again",
    file: `${ai}/readError.ts`,
    before: 'error.responseHeaders?.["retry-after"]',
    after: "undefined",
  },
  {
    name: "ai: an unknown usage is none",
    file: `${ai}/toCost.ts`,
    before: "return { usd: null, tokens: null };",
    after: "return { usd: 0, tokens: null };",
  },
  {
    name: "ai: nobody hears of the written cache",
    file: `${ai}/toCost.ts`,
    before: "cacheWriteTokens: write = 0",
    after: "cacheReadTokens: write = 0",
  },

  {
    name: "tanstack: the client of the provider tries again",
    file: `${tanstack}/openLine.ts`,
    before: "loss = reason;\n    controller.abort();",
    after: "loss = reason;",
  },
  {
    name: "tanstack: the run does not hear a stop",
    file: `${tanstack}/openLine.ts`,
    before: '  signal.addEventListener("abort", stop, { once: true });\n',
    after: "",
  },
  {
    name: "tanstack: every question leaves a listener",
    file: `${tanstack}/openLine.ts`,
    before: 'signal.removeEventListener("abort", stop);',
    after: "",
  },
  {
    name: "tanstack: the signal of a request is held by nobody",
    file: `${tanstack}/openLine.ts`,
    before: "follow([controller.signal, init?.signal])",
    after: "follow([init?.signal])",
  },
  {
    name: "tanstack: a client that tries again after the end asks once more",
    file: `${tanstack}/openLine.ts`,
    before: "signal?.aborted === true",
    after: "signal === undefined",
  },
  {
    name: "tanstack: a stop waits for the provider",
    file: `${tanstack}/endWith.ts`,
    before: "Promise.race([cut, stopped])",
    after: "Promise.race([cut])",
  },
  {
    name: "tanstack: an answer goes on after a stop",
    file: `${tanstack}/endWith.ts`,
    before: "new TransformStream(), { signal }",
    after: "new TransformStream()",
  },
  {
    name: "tanstack: nobody hears when to come again",
    file: `${tanstack}/openLine.ts`,
    before: 'headers.get("retry-after")',
    after: "null",
  },
  {
    name: "tanstack: an unknown adapter gets a guess",
    file: `${tanstack}/findLimit.ts`,
    before: "const known = LIMITS[adapter.name];",
    after: "const known = LIMITS[adapter.name] ?? LIMITS.anthropic;",
  },
  {
    name: "tanstack: a provider hears the limit under another name",
    file: `${tanstack}/LIMITS.ts`,
    before: "  grok: responses,",
    after: "  grok: plain,",
  },
  {
    name: "tanstack: the limit throws away what stands beside it",
    file: `${tanstack}/withDefaults.ts`,
    before: "return [name, withDefaults(defaults[name], value)];",
    after: "return [name, value];",
  },
  {
    name: "tanstack: the question gets into the log",
    file: `${tanstack}/run.ts`,
    before: "debug: false,",
    after: "debug: true,",
  },
  {
    name: "tanstack: a refused answer looks like a broken one",
    file: `${tanstack}/run.ts`,
    before: "report.finish = chunk.finishReason;",
    after: "",
  },
  {
    name: "tanstack: a part of the usage is the whole",
    file: `${tanstack}/readReport.ts`,
    before: '!isAnswered && text === ""',
    after: "error !== null",
  },
  {
    name: "tanstack: what the provider says about the cost is not heard",
    file: `${tanstack}/toCost.ts`,
    before: "said.length < usages.length",
    after: "said.length <= usages.length",
  },
  {
    name: "tanstack: a key of your own is free",
    file: `${tanstack}/toCost.ts`,
    before: "return [cost + behind];",
    after: "return [cost];",
  },
  // Law 7: a stranger hears the same verdict, and nothing that is not theirs.
  {
    name: "web: a prompt that is not open is open",
    file: `${core}/utils/serve.ts`,
    before: "!open.includes(prompt) || request.method",
    after: "request.method",
  },
  {
    name: "web: a page of somebody else can ask with the cookies of a user",
    file: `${internal}/readBody.ts`,
    before: "if (!/^application\\/json\\b/i.test(type)) {",
    after: 'if (type === "nothing") {',
  },
  {
    name: "web: a wrong input reaches the model",
    file: `${internal}/readGiven.ts`,
    before: "read.issues !== undefined",
    after: "read.issues === null",
  },
  {
    name: "web: a schema that changes the input runs twice",
    file: `${internal}/readGiven.ts`,
    before: "return { given };",
    after: "return { given: read.value };",
  },
  {
    name: "web: a stranger hears what it cost",
    file: `${internal}/toPublic.ts`,
    before: 'return { status: "done", data: answer.data };',
    after: "return answer;",
  },
  {
    name: "web: a stranger hears why it was wrong",
    file: `${internal}/toPublic.ts`,
    before: "  return { status: answer.status };",
    after: "  return answer;",
  },
  {
    name: "web: a stranger hears how the provider is",
    file: `${internal}/toPublic.ts`,
    before: 'return { status: "unavailable", again: answer.again };',
    after: "return answer;",
  },
  {
    name: "web: a machine does not hear when to come again",
    file: `${internal}/respondWith.ts`,
    before: 'if ("again" in answer) {',
    after: 'if (answer.status === "running") {',
  },
  {
    name: "web: a cache keeps the answer of somebody",
    file: `${internal}/respondWith.ts`,
    before: '{ "cache-control": "no-store" }',
    after: "",
  },
  {
    name: "web: a proxy collects the pieces",
    file: `${core}/utils/serve.ts`,
    before: '"cache-control": "no-store, no-transform",',
    after: "",
  },
  {
    name: "web: every question of a stranger has the whole budget of the app",
    file: `${core}/utils/serve.ts`,
    before: "if (budget === undefined) {",
    after: "if (budget !== null) {",
  },
  {
    name: "web: an answer is kept for nobody",
    file: `${core}/utils/serve.ts`,
    before: "if (purpose !== undefined) {",
    after: 'if (purpose === "") {',
  },
  {
    name: "web: a page that was closed pays for the rest",
    file: `${internal}/writeEvents.ts`,
    before: "run.stop();",
    after: "run.get();",
  },
  {
    name: "web: a silent line is closed by a proxy",
    file: `${internal}/writeEvents.ts`,
    before: "if (controller.desiredSize === 1) {",
    after: "if (controller.desiredSize === null) {",
  },
  {
    name: "web: whoever does not read gets a queue of beats",
    file: `${internal}/writeEvents.ts`,
    before: "if (controller.desiredSize === 1) {",
    after: "if (controller.desiredSize !== null) {",
  },
  {
    name: "web: the beat goes on after the answer",
    file: `${internal}/writeEvents.ts`,
    before: "clearInterval(beat);",
    after: "",
  },
  {
    name: "web: a patch keeps too much",
    file: `${internal}/createPatch.ts`,
    before: "last[keep] === next[keep]",
    after: "next.length > keep",
  },
  {
    name: "web: a patch is the whole answer",
    file: `${internal}/createPatch.ts`,
    before: "keep += 1;",
    after: "break;",
  },
  {
    name: "client: an event that is cut is lost",
    file: `${internal}/createEventReader.ts`,
    before: 'rest = events.splice(-1).join("");',
    after: "events.splice(-1);",
  },
  {
    name: "client: a letter that is cut is broken",
    file: `${internal}/readEvents.ts`,
    before: "decoder.decode(value, { stream: true })",
    after: "decoder.decode(value)",
  },
  {
    name: "client: a line that broke in the middle was stopped by somebody",
    file: `${internal}/readEvents.ts`,
    before: "if (done) {\n      return LOST;",
    after: 'if (done) {\n      return { status: "stopped" };',
  },
  {
    name: "client: whoever stops waits for the server",
    file: `${internal}/startClientRun.ts`,
    before: "onAbort(controller.signal, () => end(STOPPED));",
    after: "",
  },
  {
    name: "client: a signal stops nothing",
    file: `${internal}/startClientRun.ts`,
    before: "onAbort(signal, stop)",
    after: "onAbort(signal, () => {})",
  },
  {
    name: "client: whoever has stopped before still asks",
    file: `${internal}/startClientRun.ts`,
    before: "if (isOpen) {\n      receive",
    after: "if (controller !== null) {\n      receive",
  },
  {
    name: "client: an answer grows after its end",
    file: `${internal}/startClientRun.ts`,
    before: "if (isOpen) {\n        value",
    after: "if (controller !== null) {\n        value",
  },
  {
    name: "client: nobody hears that an open line is silent",
    file: `${internal}/createWatch.ts`,
    before: "onSilence();",
    after: "",
  },
  {
    name: "client: a phone that has slept gives up at once",
    file: `${internal}/createWatch.ts`,
    before: "wait(PATIENCE);",
    after: "wait(1);",
  },
  {
    name: "client: a slow line is a silent one",
    file: `${internal}/readEvents.ts`,
    before: "  for (;;) {\n    hear();\n",
    after: "  hear();\n\n  for (;;) {",
  },
  {
    name: "client: a line that is given up stays open",
    file: `${internal}/startClientRun.ts`,
    before: "would write on.\n      stop();",
    after: "would write on.",
  },
  {
    name: "client: a line is watched after its end",
    file: `${internal}/startClientRun.ts`,
    before: "watch.end();",
    after: "",
  },
  {
    name: "client: a line that speaks after its end is watched again",
    file: `${internal}/startClientRun.ts`,
    before: "if (isOpen) {\n        watch",
    after: "if (controller !== null) {\n        watch",
  },
  {
    name: "client: a page of a proxy is an answer",
    file: `${internal}/readResponse.ts`,
    before: "isPublicAnswer(value)",
    after: "value !== undefined",
  },
  {
    name: "client: a screen starts again at every render",
    file: `${internal}/openDoors.ts`,
    before: "doors.set(name, own);",
    after: "",
  },
  {
    name: "hono: the app does not know who asks",
    file: "packages/hono/src/utils/hono.ts",
    before: 'prompt: req.param("prompt"), context }',
    after: 'prompt: req.param("prompt") }',
  },
  // React: whoever has left pays for nothing.
  {
    name: "react: leaving does not stop the model",
    file: `${react}/utils/createSession.ts`,
    before: "if (listeners.size === 0) {",
    after: "if (listeners.size < 0) {",
  },
  {
    name: "react: StrictMode stops the model",
    file: `${react}/utils/createSession.ts`,
    before: "if (listeners.size === 0) {",
    after: "if (listeners.size >= 0) {",
  },
  {
    name: "react: a page that is gone still asks",
    file: `${react}/utils/createSession.ts`,
    before: "if (!hasLeft && own === turn) {",
    after: "if (own === turn) {",
  },
  {
    name: "react: a second question pays for the first, too",
    file: `${react}/utils/createSession.ts`,
    before: "    run?.stop();\n    run = next;",
    after: "    run = next;",
  },
  {
    name: "react: the old answer is still heard",
    file: `${react}/utils/createSession.ts`,
    before: "    forget();\n    run?.stop();",
    after: "    run?.stop();",
  },
  {
    name: "react: a new session at every render",
    file: `${react}/hooks/usePrompt.ts`,
    before: "useMemo(() => createSession(start), [start])",
    after: "createSession(start)",
  },
  // Effect: the same verdict, and an interrupted fiber stops the model.
  {
    name: "effect: an interrupted fiber lets the model go on",
    file: `${effect}/internal/createAsk.ts`,
    before: "ask(input, { ...options, signal })",
    after: "ask(input, { ...options, signal: AbortSignal.any([]) })",
  },
  {
    name: "effect: nobody hears for whom an answer is kept",
    file: `${effect}/internal/createAsk.ts`,
    before: "ask(input, { ...options, signal })",
    after: "ask(input, { signal })",
  },
  {
    name: "effect: a stream that is left lets the model go on",
    file: `${effect}/internal/createStream.ts`,
    before: "Effect.sync(stop)",
    after: "Effect.void",
  },
  {
    name: "effect: a mistake in a prompt is waited for",
    file: `${effect}/internal/createStream.ts`,
    before: "answer.catch((error: unknown) => resume(Effect.die(error)));",
    after: "answer.catch(() => {});",
  },
  {
    name: "effect: a stream does not end",
    file: `${effect}/internal/createStream.ts`,
    before: 'if (last?.status === "done") {',
    after: 'if (last?.status === "stopped") {',
  },
  {
    name: "effect: a change between two reads is missed",
    file: `${effect}/internal/createStream.ts`,
    before: "    look();\n",
    after: "",
  },
  {
    name: "effect: nobody says how long an answer may be",
    file: `${effect}/model.ts`,
    before: ", Effect.provideContext(limit(maxTokens))",
    after: "",
  },
  {
    name: "effect: whoever stops waits for the provider",
    file: `${effect}/model.ts`,
    before: "(work, { signal })",
    after: "(work)",
  },
  {
    name: "effect: a part of the answer is shown when there is none",
    file: `${effect}/model.ts`,
    before: 'if (said.status === "said") {',
    after: 'if (said.status !== "said") {',
  },
  {
    name: "effect: a transformer of the app is lost",
    file: `${effect}/internal/record.ts`,
    before: "Option.getOrElse(found, () => PLAIN)",
    after: "PLAIN",
  },
  {
    name: "effect: an answer that breaks a rule was free",
    file: `${effect}/internal/record.ts`,
    before: "parts.push(...said);",
    after: "",
  },
  {
    name: "effect: a cut answer looks like a broken one",
    file: `${effect}/internal/readEnding.ts`,
    before: 'length: ({ cost }) => ({ status: "cut off", cost }),',
    after: "length: read,",
  },
  {
    name: "effect: a provider that broke in the middle knows what it cost",
    file: `${effect}/internal/readEnding.ts`,
    before: 'error: () => toUnavailable({ status: 500, code: "error" }),',
    after:
      'error: ({ cost }) => ({\n    ...toUnavailable({ status: 500, code: "error" }),\n    cost,\n  }),',
  },
  {
    name: "effect: a provider that does not count is free",
    file: `${effect}/internal/toCost.ts`,
    before: "return { usd: null, tokens: null };",
    after: "return { usd: 0, tokens: null };",
  },
  {
    name: "effect: what a cache read has the price of the rest",
    file: `${effect}/internal/toCost.ts`,
    before: "read + write === 0",
    after: "read + write >= 0",
  },
  {
    name: "effect: nobody hears when to come again",
    file: `${effect}/internal/readReason.ts`,
    before: 'reason._tag !== "RateLimitError" ||',
    after: 'reason._tag === "RateLimitError" ||',
  },
  {
    name: "effect: a picture in the question is an address",
    file: `${effect}/internal/toPart.ts`,
    before: "mediaType === undefined || data === undefined",
    after: 'mediaType !== "" || data === undefined',
  },
  // Law 5, where the answers are kept.
  {
    name: "a store that says no in the middle leaves its lease behind",
    file: "packages/core/src/utils/internal/askKept.ts",
    before:
      "and then this one has it and does not know.\n        await letGo();",
    after: "",
  },
  {
    name: "a long name goes to the store as it is",
    file: `${internal}/toKey.ts`,
    before: "key.length <= LONGEST &&",
    after: "",
  },
  {
    name: "a name with a zero in it goes to the store as it is",
    file: `${internal}/toKey.ts`,
    before: ' && !key.includes("\\0")',
    after: "",
  },
  {
    name: "a kept answer is for every input",
    file: `${core}/utils/toTaken.ts`,
    before: "input !== ask.input",
    after: "kept === null && input !== ask.input",
  },
  {
    name: "whoever has the lease waits for it",
    file: `${core}/utils/toTaken.ts`,
    before: "lease === ask.lease",
    after: "lease === ask.input",
  },
  {
    name: "the clock of the store says until when",
    file: `${core}/utils/toTaken.ts`,
    before: "new Date(now + left)",
    after: "new Date(left)",
  },
  {
    name: "postgres: everybody takes a lease that runs",
    file: `${postgres}/internal/createStore.ts`,
    before: "own.until <= now()\n  or",
    after: "own.until is not null\n  or",
  },
  {
    name: "postgres: whoever lost the lease keeps an answer",
    file: `${postgres}/internal/createStore.ts`,
    before: "until = now()\nwhere key = $1 and lease = $2`",
    after: "until = now()\nwhere key = $1 and $2::text is not null`",
  },
  {
    name: "postgres: whoever lost the lease takes it from the next one",
    file: `${postgres}/internal/createStore.ts`,
    before: '"delete from muse_answers where key = $1 and lease = $2"',
    after: '"delete from muse_answers where key = $1 and $2::text is not null"',
  },
  {
    name: "postgres: a kept answer is asked again",
    file: `${postgres}/internal/createStore.ts`,
    before: "where own.value is null and (",
    after: "where (",
  },
  {
    name: "postgres: whoever was too slow has it, too",
    file: `${postgres}/internal/createStore.ts`,
    before: "if (mine !== undefined) {",
    after: "if (mine !== null) {",
    // Many who come at once find it only when they are quick.
    by: "|postgres| packages/postgres/src/utils/postgres.test.ts > whoever was a moment too slow looks again",
  },
  {
    name: "postgres: tidying up takes a question that runs",
    file: `${postgres}/internal/createStore.ts`,
    before: " and until <= now()",
    after: "",
  },
  {
    name: "postgres: tidying up takes everything",
    file: `${postgres}/internal/createStore.ts`,
    before: "where until < to_timestamp($1::float8 / 1000)",
    after: "where to_timestamp($1::float8 / 1000) is not null",
  },
  {
    name: "postgres: the plugins of an app read what Muse has kept",
    file: `${postgres}/kysely.ts`,
    before: "\n        .withoutPlugins()",
    after: "",
  },
  {
    name: "d1: everybody takes a lease that runs",
    file: `${d1}/d1.ts`,
    before: "muse_answers.until <= ${NOW}\n  or",
    after: "muse_answers.until is not null\n  or",
  },
  {
    name: "d1: whoever lost the lease keeps an answer",
    file: `${d1}/d1.ts`,
    before: "where key = ?1 and lease = ?2`",
    after: "where key = ?1 and ?2 is not null`",
  },
  {
    name: "d1: whoever lost the lease takes it from the next one",
    file: `${d1}/d1.ts`,
    before: '"delete from muse_answers where key = ?1 and lease = ?2"',
    after: '"delete from muse_answers where key = ?1 and ?2 is not null"',
  },
  {
    name: "d1: a kept answer is asked again",
    file: `${d1}/d1.ts`,
    before: "where muse_answers.value is null and (",
    after: "where (",
  },
  {
    name: "d1: whoever was too slow has it, too",
    file: `${d1}/d1.ts`,
    before: "if (mine !== undefined) {",
    after: "if (mine !== null) {",
  },
  {
    name: "d1: tidying up takes a question that runs",
    file: `${d1}/d1.ts`,
    before: " and until <= ${NOW}",
    after: "",
  },
  {
    name: "d1: the clock has whole seconds",
    file: `${d1}/d1.ts`,
    before: "unixepoch('subsec')",
    after: "unixepoch()",
  },
  // Law 3, where the money lasts.
  {
    name: "purse: a wrong answer costs a customer",
    file: `${purse}/internal/createCustomer.ts`,
    before: "if (isGood) {",
    after: "if (used >= 0) {",
  },
  {
    name: "purse: work that throws keeps the units of a customer",
    file: `${purse}/internal/createCustomer.ts`,
    before: "await balance.release({ for: id });\n\n        throw error;",
    after: "throw error;",
  },
  {
    name: "purse: an answer costs a customer the worst price",
    file: `${purse}/internal/createCustomer.ts`,
    before: "used: toUnits(used)",
    after: "used: toUnits(most)",
  },
  {
    name: "purse: a price by the cost gets millionths",
    file: `${purse}/internal/createCustomer.ts`,
    before: "price(micro / MICRO)",
    after: "price(micro)",
  },
  {
    name: "purse: work that throws was free",
    file: `${purse}/internal/catchWork.ts`,
    before: "used: most,",
    after: "used: 0,",
  },
  {
    name: "purse: what throws in the work is swallowed",
    file: `${purse}/internal/createOwn.ts`,
    before: "throw value.error;",
    after: 'return { status: "not enough" };',
  },
  {
    name: "purse: what cost more than was held is forgotten",
    file: `${purse}/internal/createOwn.ts`,
    before: "if (lost > 0) {",
    after: "if (lost < 0) {",
  },
  {
    name: "purse: with two who pay, the second one gets no bill",
    file: `${purse}/purse.ts`,
    before: "return joinBudgets(paying, createOwn(own));",
    after: "return paying;",
  },
  {
    name: "purse: a cent is lost on the way to millionths",
    file: `${purse}/usd.ts`,
    before: " + DUST",
    after: "",
  },
  {
    name: "embed: too few vectors are an answer",
    file: `${internal}/toModel.ts`,
    before: "vectors.length === texts.length &&",
    after: "",
  },
  {
    name: "embed: an empty vector is one",
    file: `${internal}/toModel.ts`,
    before: "vector.length > 0 && ",
    after: "",
  },
  {
    name: "embed: a vector may have no numbers in it",
    file: `${internal}/toModel.ts`,
    before: "Number.isFinite(one)",
    after: 'typeof one === "number"',
  },
  {
    name: "embed: vectors that nobody can use were free",
    file: `${internal}/toModel.ts`,
    before: 'code: "not one vector for each text",\n        cost,',
    after:
      'code: "not one vector for each text",\n        cost: { usd: 0, tokens: null },',
  },
  {
    name: "embed: an empty text goes to the provider",
    file: `${internal}/createEmbedPrompt.ts`,
    before: 'text.trim() === ""',
    after: 'text === ""',
  },
  {
    name: "embed: nobody looks at the limit of the call",
    file: `${internal}/createEmbedPrompt.ts`,
    before: "...(most === undefined ? {} : { most }),",
    after: "",
  },
  {
    name: "embed: nobody looks at the time of the call",
    file: `${internal}/createEmbedPrompt.ts`,
    before: "...(timeout === undefined ? {} : { timeout }),",
    after: "",
  },
  {
    name: "embed: no texts are asked, too",
    file: `${internal}/Desk.ts`,
    before: "if (texts.length === 0) {",
    after: "if (texts.length < 0) {",
  },
  {
    name: "embed: a budget pays only for answers",
    file: `${internal}/createEmbed.ts`,
    before: "desk.embed(texts, options, budget);",
    after: "desk.embed(texts, options, null);",
  },
  {
    name: "embed: a prompt may ask one that makes vectors",
    file: `${internal}/splitModels.ts`,
    before: "    group[name] = model;",
    after: "    group[name] = model;\n    models[name] = model;",
  },
  {
    name: "embed: nobody looks at the price of an embedder",
    file: `${internal}/splitModels.ts`,
    before: "verifyPrice(name, model);",
    after: "if (!isEmbedder(one)) {\n      verifyPrice(name, model);\n    }",
  },
  {
    name: "repeats: a long vector is more alike than a short one",
    file: `${core}/utils/findRepeats.ts`,
    before: "direction.map((value) => value / long)",
    after: "direction",
  },
  {
    name: "repeats: the first one that is alike is it",
    file: `${core}/utils/findRepeats.ts`,
    before: "other.likeness - one.likeness",
    after: "0 * (other.likeness - one.likeness)",
  },
  {
    name: "repeats: a repeat has repeats of its own",
    file: `${core}/utils/findRepeats.ts`,
    before: "    } else {\n      firsts.push({ index, direction });\n    }",
    after: "    }\n\n    firsts.push({ index, direction });",
  },
  {
    name: "repeats: vectors of two models are compared",
    file: `${core}/utils/findRepeats.ts`,
    before: "left === undefined ||",
    after: "",
  },
  {
    name: "a mock embedder forgets that it has to fail",
    file: `${mock}/createMockEmbedder.ts`,
    before: "failures.push(how);",
    after: "",
  },
  {
    name: "ai: vectors are asked again when a provider is busy",
    file: `${ai}/aiEmbedder.ts`,
    before: "maxRetries: 0,",
    after: "maxRetries: 1,",
  },
  {
    name: "ai: of several requests for vectors only the one that failed counts",
    file: `${ai}/aiEmbedder.ts`,
    before: "hasWritten: requests > 1",
    after: "hasWritten: requests > 9",
  },
  {
    name: "ai: vectors that nobody counted were free",
    file: `${ai}/aiEmbedder.ts`,
    before: "return UNKNOWN;",
    after: "return { usd: 0, tokens: null };",
  },
  {
    name: "ai: a stop does not reach whoever makes vectors",
    file: `${ai}/aiEmbedder.ts`,
    before: "abortSignal: signal,",
    after: "",
  },
  {
    name: "ai: a telemetry reads the texts that become vectors",
    file: `${ai}/aiEmbedder.ts`,
    before: "recordInputs: false,",
    after: "recordInputs: true,",
  },
  {
    name: "tools: the same call runs again",
    file: `${internal}/Toolkit.ts`,
    before: "if (before !== undefined) {",
    after: 'if (before !== undefined && key === "") {',
  },
  {
    name: "tools: the next model waits for a tool that was stopped",
    file: `${internal}/Toolkit.ts`,
    before: "const leave = onAbort(signal, () => this.#runs.delete(key));",
    after: "const leave = onAbort(signal, () => {});",
  },
  {
    name: "tools: a result may be as long as it likes",
    file: `${internal}/Toolkit.ts`,
    before: "if (countBytes(text) - MARKS > bytes) {",
    after: "if (countBytes(text) < bytes * 0) {",
  },
  {
    name: "tools: the limit counts letters, and a provider counts bytes",
    file: `${internal}/Toolkit.ts`,
    before: "countBytes(text) - MARKS > bytes",
    after: "text.length - MARKS > bytes",
  },
  {
    name: "tools: more calls run than a prompt allows",
    file: `${internal}/Toolkit.ts`,
    before: "if (index >= left) {",
    after: "if (index >= left + 9) {",
  },
  {
    name: "tools: a name that a model made up is on the bill",
    file: `${internal}/Toolkit.ts`,
    before: 'note({ tool: null, status: "unknown", took: 0 });',
    after: 'note({ tool: name, status: "unknown", took: 0 });',
  },
  {
    name: "tools: a result can say what to do",
    file: `${internal}/Toolkit.ts`,
    before: "const text = markUntrusted(toText(result));",
    after: "const text = toText(result);",
  },
  {
    name: "tools: a tool gets what the model wrote, and not what the schema made of it",
    file: `${internal}/Toolkit.ts`,
    before: "tool.run(read.value, { signal })",
    after: "tool.run(given, { signal })",
  },
  {
    name: "tools: a tool does not hear a stop",
    file: `${internal}/Toolkit.ts`,
    before: "tool.run(read.value, { signal })",
    after: "tool.run(read.value, { signal: new AbortController().signal })",
  },
  {
    name: "tools: a model does not hear what was wrong with its input",
    file: `${internal}/Toolkit.ts`,
    before: `call again:\\n\${issues.join("\\n")}\``,
    after: "call again.`",
  },
  {
    name: "tools: a model is asked again after a stop",
    file: "packages/core/src/utils/internal/askInRounds.ts",
    before:
      '    if (signal.aborted) {\n      return { status: "stopped", cost };\n    }\n\n    return askNext(',
    after: "    return askNext(",
  },
  {
    name: "tools: a model may spend more than the worst price",
    file: `${internal}/askInRounds.ts`,
    before: "limit !== null && before.spent",
    after: "limit === undefined && before.spent",
  },
  {
    name: "tools: a round that nobody counted was free",
    file: `${internal}/askInRounds.ts`,
    before: "toUsed(own, most)",
    after: "toUsed(own, 0)",
  },
  {
    name: "tools: the box never closes",
    file: `${internal}/askInRounds.ts`,
    before: 'return "done";',
    after: 'return "may";',
  },
  {
    name: "tools: a guess is an answer",
    file: `${internal}/askInRounds.ts`,
    before: 'look === "must" && isAnswer',
    after: 'look === "done" && isAnswer',
  },
  {
    name: "tools: a call that did not run is a look",
    file: `${internal}/askInRounds.ts`,
    before: 'use.status === "ran"',
    after: 'use.status !== "too many"',
  },
  {
    name: "tools: somebody pays for a guess",
    file: `${internal}/askInRounds.ts`,
    before: 'look === "must" && left === 0',
    after: 'look === "must" && left < 0',
  },
  {
    name: "tools: whoever watches sees a guess",
    file: `${internal}/askInRounds.ts`,
    before: 'partial === undefined || look === "must"',
    after: "partial === undefined",
  },
  {
    name: "tools: every model must look something up",
    file: `${internal}/askInRounds.ts`,
    before: "tools?.mustLookUp === true && !hasLooked",
    after: "tools !== null && !hasLooked",
  },
  {
    name: "tools: a prompt that nobody can answer is taken",
    file: `${internal}/preparePrompt.ts`,
    before: "all.length === 0 && mustLookUp",
    after: "all.length < 0 && mustLookUp",
  },
  {
    name: "tools: calls are not counted down",
    file: `${internal}/askInRounds.ts`,
    before: "left: Math.max(0, left - said.calls.length),",
    after: "left,",
  },
  {
    name: "tools: a call at the end is an answer to go on with",
    file: `${internal}/askInRounds.ts`,
    before: "kit === null || left === 0 || said",
    after: "kit === null || said",
  },
  {
    name: "tools: only the last request is on the bill",
    file: `${internal}/askInRounds.ts`,
    before: "const cost = addCosts(before.cost, own);",
    after: "const cost = own;",
  },
  {
    name: "tools: what a tool throws is only a bad answer",
    file: `${internal}/askInRounds.ts`,
    before: 'return { status: "failed", error: results.error, cost };',
    after: 'return { status: "garbled", cost };',
  },
  {
    name: "tools: a model does not see its own words again",
    file: `${internal}/askInRounds.ts`,
    before: "{ turn: said.turn, results",
    after: "{ turn: null, results",
  },
  {
    name: "tools: the worst price has no calls in it",
    file: `${internal}/priceWorst.ts`,
    before: "(question.tools?.calls ?? 0) + 1",
    after: "1",
  },
  {
    name: "tools: the worst price thinks that results are short",
    file: `${internal}/priceWorst.ts`,
    before: "Math.max(0, ...bytes)",
    after: "0",
  },
  {
    name: "tools: what a model wrote before is read again for nothing",
    file: `${internal}/priceRequest.ts`,
    before: "rounds.length * maxTokens;",
    after: "0;",
  },
  {
    name: "tools: what the tools look like is free",
    file: `${internal}/priceRequest.ts`,
    before: "[json, ...(tools?.list ?? [])]",
    after: "[json]",
  },
  {
    name: "tools: nobody tells the model that a result is data",
    file: `${internal}/toPlainParts.ts`,
    before: "if (!hasTools && ",
    after: "if (",
  },
  {
    name: "ai: a thought comes back without its signature",
    file: `${ai}/readTurn.ts`,
    before: `    .parse(turn)
`,
    after: `    .parse(turn)
    .map(({ content, role }) => ({ role, content: JSON.parse(JSON.stringify(content).replaceAll("signed", "")) }))
`,
  },
  {
    name: "ai: the SDK answers a call that Muse has answered, too",
    file: `${ai}/readTurn.ts`,
    before: 'role === "assistant"',
    after: 'role !== "user"',
  },
  {
    name: "ai: a model may call when no calls are left",
    file: `${ai}/toTools.ts`,
    before: 'done: "none"',
    after: 'done: "auto"',
  },
  {
    name: "ai: a model that has to look something up gets a schema, too",
    file: `${ai}/toSettings.ts`,
    before: 'tools?.look === "must"',
    after: "tools === null",
  },
  {
    name: "ai: a call of a provider that says `stop` is a broken answer",
    file: `${ai}/askAtOnce.ts`,
    before: "      onStepEnd: ({",
    after: "      onStepStart: ({",
  },
  {
    name: "ai: a call is no answer",
    file: `${ai}/readEnding.ts`,
    before: "answer === null && looks === null &&",
    after: "answer === null &&",
  },
  {
    name: "tanstack: only the first request counts",
    file: `${tanstack}/run.ts`,
    before: "report.usages.push(usage);",
    after: "report.usages[0] ??= usage;",
  },
  {
    name: "tanstack: the results go to the adapter without a word of Muse",
    file: `${tanstack}/run.ts`,
    before: `          context.abort();
`,
    after: "",
  },
  {
    name: "tanstack: a request without calls is one more than Muse counts",
    file: `${tanstack}/toTools.ts`,
    before: `if (
    look === "done" &&`,
    after: `if (
    list.length === 0 &&`,
  },
  {
    name: "tanstack: a model that has to look something up gets a schema, too",
    file: `${tanstack}/run.ts`,
    before: 'tools?.look === "must"',
    after: "tools === null",
  },
  {
    name: "tanstack: a first request was free when the second one failed",
    file: `${tanstack}/tanstack.ts`,
    before: "loss !== null && report.usages.length === 0",
    after: "loss !== null",
  },
  {
    name: "tanstack: a thought comes back without its signature",
    file: `${tanstack}/toTurn.ts`,
    before: "...message }) => message",
    after: "...message }) => ({ ...message, thinking: undefined })",
  },
  {
    name: `tape: a question with another limit is the same one`,
    file: `${testing}/internal/Recorder.ts`,
    before: `maxTokens,
            tools: tools?.list`,
    after: `tools: tools?.list`,
  },
  {
    name: `tape: a question with other tools is the same one`,
    file: `${testing}/internal/Recorder.ts`,
    before: `tools: tools?.list,`,
    after: `tools: undefined,`,
  },
  {
    name: `tape: a model hears an answer to other results`,
    file: `${testing}/internal/Recorder.ts`,
    before: `results: tools?.rounds.map(({ results }) => results),`,
    after: `results: tools?.rounds.length,`,
  },
  {
    name: `tape: the second model says what the first one said`,
    file: `${testing}/internal/Recorder.ts`,
    before: `toCanonical({
            name,
            say`,
    after: `toCanonical({
            say`,
  },
  {
    name: `tape: a busy provider is on it forever`,
    file: `${testing}/internal/Recorder.ts`,
    before: `if (heard.status !== "unavailable") {
          this.#keep({ question: asked, prompt,`,
    after: `if (heard.status !== undefined) {
          this.#keep({ question: asked, prompt,`,
  },
  {
    name: `tape: a player asks the real model`,
    file: `${testing}/internal/Recorder.ts`,
    before: `if (isPlaying) {
          return MISSING;
        }

        const heard = await model.ask`,
    after: `if (isPlaying && model.price === undefined) {
          return MISSING;
        }

        const heard = await model.ask`,
  },
  {
    name: `tape: a player asks the real embedder`,
    file: `${testing}/internal/Recorder.ts`,
    before: `if (isPlaying) {
          return MISSING;
        }

        const heard = await model.embed`,
    after: `if (isPlaying && model.price === undefined) {
          return MISSING;
        }

        const heard = await model.embed`,
  },
  {
    name: `tape: the order is the one in which they came`,
    file: `${testing}/internal/Recorder.ts`,
    before: `return [...this.#lines.values()].sort((one, other) =>
      toName(one).localeCompare(toName(other), "en"),
    );`,
    after: `return [...this.#lines.values()].sort((one, other) => toName(one) === toName(other) ? 1 : 0);`,
  },
  {
    name: `tape: an answer that nobody asks for stays in use`,
    file: `${testing}/internal/Recorder.ts`,
    before: `this.lines().filter(({ question }) => this.#used.has(question));`,
    after: `this.lines();`,
  },
  {
    name: `tape: nobody sees it grow`,
    file: `${testing}/internal/Recorder.ts`,
    before: `said.status === "said" && partial !== undefined`,
    after: `said.status !== "said" && partial !== undefined`,
  },
  {
    name: `tape: any file is a tape`,
    file: `${testing}/internal/readTape.ts`,
    before: `!lines.every(isLine)`,
    after: `lines.length < 0`,
  },
  {
    name: `eval: more questions run together than you allow`,
    file: `${testing}/evaluate.ts`,
    before: `runInLines(inputs, atOnce, `,
    after: `runInLines(inputs, atOnce + 1, `,
  },
  {
    name: `eval: an example is asked once, however often you say`,
    file: `${testing}/evaluate.ts`,
    before: `{ length: times }`,
    after: `{ length: 1 }`,
  },
  {
    name: `eval: nobody holds the money`,
    file: `${testing}/evaluate.ts`,
    before: `muse.budget(most)`,
    after: `muse.budget({ usd: most.usd * 1_000 })`,
  },
  {
    name: `eval: a bad answer is measured, too`,
    file: `${testing}/evaluate.ts`,
    before: `if (answer.status === "done") {
      const { data } = answer;`,
    after: `if (answer.status !== "refused") {
      const { data = {} } = answer;`,
  },
  {
    name: `eval: the results come in the order of the models`,
    file: `${testing}/internal/runInLines.ts`,
    before: `results[index] = await work(item);`,
    after: `const result = await work(item);

      results.push(result);`,
  },
  {
    name: `eval: a score of 17 is a very good one`,
    file: `${testing}/internal/readScore.ts`,
    before: ` && said <= 1`,
    after: ``,
  },
  {
    name: `eval: a measure with nothing to say has said "bad"`,
    file: `${testing}/internal/readScore.ts`,
    before: `return null;`,
    after: `return 0;`,
  },
  {
    name: `eval: an unknown price is left out`,
    file: `${testing}/internal/createReport.ts`,
    before: `prices.some((usd) => usd === null)`,
    after: `prices.length < 0`,
  },
  {
    name: `eval: a judge that said nothing makes a zero`,
    file: `${testing}/internal/createReport.ts`,
    before: `sum(known) / known.length`,
    after: `sum(known) / values.length`,
  },
  {
    name: `eval: nobody sees that all answers are the same`,
    file: `${testing}/internal/createReport.ts`,
    before: `toShare(repeats.length, texts.length)`,
    after: `0`,
  },
  {
    name: `eval: what went wrong is not counted`,
    file: `${testing}/internal/createReport.ts`,
    before: `(others[status] ?? 0) + 1`,
    after: `1`,
  },
  {
    name: `eval: the slowest one is the one in the middle`,
    file: `${testing}/internal/createReport.ts`,
    before: `Math.floor(values.length / 2)`,
    after: `values.length - 1`,
  },
  {
    name: `eval: more repeats are better`,
    file: `${testing}/compareEvaluations.ts`,
    before: `{ before: before.repeats, after: after.repeats },
      byShare(-1)`,
    after: `{ before: before.repeats, after: after.repeats },
      byShare(1)`,
  },
  {
    name: `eval: chance is a difference`,
    file: `${testing}/compareEvaluations.ts`,
    before: `const SHARE = 0.05;`,
    after: `const SHARE = 0.01;`,
  },
  {
    name: `eval: a measure that is gone is still good`,
    file: `${testing}/compareEvaluations.ts`,
    before: `if (before === null || after === null) {
    return "unknown";`,
    after: `if (before === null || after === null) {
    return "same";`,
  },
  {
    name: `eval: a measure that is gone is not in the list`,
    file: `${testing}/compareEvaluations.ts`,
    before: `    ...Object.keys(before.scores),
`,
    after: ``,
  },
  {
    name: `eval: two languages that fit equally well are one`,
    file: `${testing}/guessLanguage.ts`,
    before: `best.hits === second?.hits`,
    after: `best.hits < 0`,
  },
  {
    name: `eval: one name in other letters is another language`,
    file: `${testing}/guessLanguage.ts`,
    before: `count(text, letters) > half`,
    after: `count(text, letters) > 0`,
  },
  {
    name: "costs: nobody writes them down",
    file: "packages/core/src/utils/internal/Desk.ts",
    before: "await isDone(this.#costs.add(lines))",
    after: "await isDone(Promise.resolve())",
  },
  {
    name: `costs: an answer is lost with its line`,
    file: `packages/core/src/utils/internal/Desk.ts`,
    before: `return "broken";`,
    after: `throw new Error("lost");`,
  },
  {
    name: `costs: a check that throws is not on the bill`,
    file: `packages/core/src/utils/internal/Desk.ts`,
    before: `await write({ status: "failed", store: null });`,
    after: ``,
  },
  {
    name: "costs: an attempt that threw has no line",
    file: "packages/core/src/utils/internal/attempt.ts",
    before: "    tally.add({ ...seen, status, cost }, used);\n",
    after: "",
  },
  {
    name: `costs: whoever left still gets the error of a check`,
    file: `packages/core/src/utils/internal/attempt.ts`,
    before: `if (isOver(signal)) {
    tally.add({ ...seen`,
    after: `if (isOver(signal) && value.status !== "failed") {
    tally.add({ ...seen`,
  },
  {
    name: `costs: an unknown one is free`,
    file: `packages/core/src/utils/internal/toCostLines.ts`,
    before: `Number(cost.usd === null)`,
    after: `0`,
  },
  {
    name: `costs: a model that nobody could pay was asked`,
    file: `packages/core/src/utils/internal/toCostLines.ts`,
    before: `status === "too expensive" && cost.usd === 0`,
    after: `attempts.length === 0`,
  },
  {
    name: `costs: every model has the name of the first one`,
    file: `packages/core/src/utils/internal/toCostLines.ts`,
    before: `lines.get(model)`,
    after: `[...lines.values()][0]`,
  },
  {
    name: `costs: the last one counts, and not the sum`,
    file: `packages/core/src/mock/createMemoryCosts.ts`,
    before: `micro: micro + line.micro`,
    after: `micro: line.micro`,
  },
  {
    name: `costs: a day more than you asked for`,
    file: `packages/core/src/mock/createMemoryCosts.ts`,
    before: `(days - 1) * DAY`,
    after: `days * DAY`,
  },
  {
    name: `tape: whoever records pays for what is there`,
    file: `packages/core/src/testing/internal/Recorder.ts`,
    before: `  if (isPlaying) {
    return cost;
  }

  return createFree();`,
    after: `  if (isPlaying) {
    return cost;
  }

  return cost;`,
  },
  {
    name: `postgres: two servers lock the costs from both ends`,
    file: `packages/postgres/src/utils/internal/createCosts.ts`,
    before: `order by prompt, model
on conflict`,
    after: `on conflict`,
  },
  {
    name: `postgres: the last one to write a cost wins`,
    file: `packages/postgres/src/utils/internal/createCosts.ts`,
    before: `micro = own.micro + excluded.micro`,
    after: `micro = excluded.micro`,
  },
  {
    name: `postgres: a day is the one of the connection`,
    file: `packages/postgres/src/utils/internal/createCosts.ts`,
    before: `select (now() at time zone 'utc')::date`,
    after: `select now()::date`,
  },
  {
    name: `postgres: a day more than you asked for`,
    file: `packages/postgres/src/utils/internal/createCosts.ts`,
    before: `where day > (now`,
    after: `where day >= (now`,
  },
  {
    name: `d1: the last one to write a cost wins`,
    file: `packages/d1/src/utils/internal/createCosts.ts`,
    before: `micro = micro + excluded.micro`,
    after: `micro = excluded.micro`,
  },
  {
    name: `d1: a day that is none is handed out`,
    file: `packages/d1/src/utils/internal/readDay.ts`,
    before: `if (!is.day(value)) {`,
    after: `if (value === "") {`,
  },
  {
    name: `postgres: a day that is none is handed out`,
    file: `packages/postgres/src/utils/internal/readDay.ts`,
    before: `if (!is.day(value)) {`,
    after: `if (value === "") {`,
  },
  {
    name: `d1: a day more than you asked for`,
    file: `packages/d1/src/utils/internal/createCosts.ts`,
    before: `where day > date`,
    after: `where day >= date`,
  },
  {
    name: `budgets: a run with a budget leaves the one of the Muse`,
    file: `packages/core/src/utils/Muse.ts`,
    before: `joinBudgets(one, own)`,
    after: `one ?? own`,
  },
  {
    name: "budgets: the big one hears nothing of what was used",
    file: "packages/core/src/utils/internal/spendAll.ts",
    before: "bill = done;",
    after: "",
  },
  {
    name: "budgets: work that breaks was free",
    file: "packages/core/src/utils/internal/spendAll.ts",
    before: "bill = { used: ask.most, isGood: false };",
    after: "",
  },
  {
    name: "budgets: the small one is not given back",
    file: "packages/core/src/utils/internal/spendAll.ts",
    before: "let bill = { used: 0,",
    after: "let bill = { used: ask.most,",
  },
  {
    name: `cli: asks without a yes`,
    file: `packages/cli/src/commands/ask.ts`,
    before: `      if (!isSure) {`,
    after: `      if (isSure === undefined) {`,
  },
  {
    name: `cli: asks when nobody is there`,
    file: `packages/cli/src/commands/ask.ts`,
    before: `      if (isSure === null) {`,
    after: `      if (isSure === undefined) {`,
  },
  {
    name: `cli: forgets the limit that somebody typed`,
    file: `packages/cli/src/commands/ask.ts`,
    before: `        : readMost(flags.most);`,
    after: `        : { usd: 1_000 };`,
  },
  {
    name: `cli: ends well without an answer`,
    file: `packages/cli/src/commands/ask.ts`,
    before: `isFine: answer.status === "done"`,
    after: `isFine: true`,
  },
  {
    name: `cli: a run records without a limit`,
    file: `packages/cli/src/commands/record.ts`,
    before: `      budget,
`,
    after: ``,
  },
  {
    name: `cli: what was recorded stands in no books`,
    file: `packages/cli/src/commands/record.ts`,
    before: `{ costs: muse.costs }`,
    after: `{}`,
  },
  {
    name: `cli: a new recording forgets the old answers`,
    file: `packages/cli/src/commands/record.ts`,
    before: `[...parseTape(now), ...tape.lines()]`,
    after: `tape.lines()`,
  },
  {
    name: `cli: an example without an answer is fine`,
    file: `packages/cli/src/commands/record.ts`,
    before: `isFine: ended.every(isHeard),`,
    after: `isFine: true,`,
  },
  {
    name: `cli: --tidy with one name forgets the others`,
    file: `packages/cli/src/commands/record.ts`,
    before: `if (tidy && wanted !== undefined)`,
    after: `if (tidy && wanted === null)`,
  },
  {
    name: `cli: every prompt gets the whole limit`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `Math.max(0, usd - spent)`,
    after: `usd`,
  },
  {
    name: `cli: worse is fine`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `is !== "worse"`,
    after: `is !== "unknown"`,
  },
  {
    name: `cli: a slow provider stops a change`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: ` || what === "took"`,
    after: ``,
  },
  {
    name: `cli: a worse prompt becomes the new measure`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `keep || isFirst`,
    after: `true`,
  },
  {
    name: `cli: a report by hand is believed`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `if (!isReport(report))`,
    after: `if (report === undefined)`,
  },
  {
    name: `cli: the first problem of an attack is the only one`,
    file: `packages/cli/src/commands/attack.ts`,
    before: `lines.push(...problems.map((problem) => \`\${name}: \${problem}\`));`,
    after: `lines.push(...problems.slice(1).map((problem) => \`\${name}: \${problem}\`));`,
  },
  {
    name: `cli: stress forgets the seed`,
    file: `packages/cli/src/commands/stress.ts`,
    before: `good, run, ...plan }`,
    after: `good, run, ...plan, seed: 1 }`,
  },
  {
    name: `cli: the days of a prompt are not added up`,
    file: `packages/cli/src/commands/cost.ts`,
    before: `micro: before.micro + micro`,
    after: `micro`,
  },
  {
    name: `cli: nobody hears of unknown costs`,
    file: `packages/cli/src/commands/cost.ts`,
    before: `unknown: before.unknown + unknown`,
    after: `unknown: 0`,
  },
  {
    name: `cli: a flag that does nothing is taken`,
    file: `packages/cli/src/utils/runCli.ts`,
    before: `if (others.length > 0)`,
    after: `if (others.length > 9)`,
  },
  {
    name: `cli: a database stays open`,
    file: `packages/cli/src/utils/runCli.ts`,
    before: `await config.close?.();`,
    after: ``,
  },
  {
    name: `cli: a model gives orders to the terminal`,
    file: `packages/cli/src/utils/runCli.ts`,
    before: `terminal.say(clean(line));`,
    after: `terminal.say(line);`,
  },
  {
    name: `cli: a topic that looks like a number is one`,
    file: `packages/cli/src/utils/internal/readQuestion.ts`,
    before: `types.includes("string") && !isAllowed`,
    after: `types.includes("text") && !isAllowed`,
  },
  {
    name: `cli: a misspelled field is taken`,
    file: `packages/cli/src/utils/internal/readQuestion.ts`,
    before: `if (!known.has(field))`,
    after: `if (known.size === 0)`,
  },
  {
    name: `cli: half a dollar is fifty`,
    file: `packages/cli/src/utils/internal/readMost.ts`,
    before: `/^\\d+(?:\\.\\d+)?$/`,
    after: `/^\\d+(?:[.,]\\d+)?$/`,
  },
  {
    name: `cli: a price that nobody knows is zero`,
    file: `packages/cli/src/utils/internal/formatUsd.ts`,
    before: `return "unknown";`,
    after: `return "$0.00";`,
  },
  {
    name: `cli: whoever leaves the question waits forever`,
    file: `packages/cli/src/utils/internal/createTerminal.ts`,
    before: `    lines.on("close", () => {
      resolve(isSure);
    });`,
    after: `    lines.on("line", () => {
      resolve(isSure);
    });`,
  },
  {
    name: `cli: any word is a yes`,
    file: `packages/cli/src/utils/internal/createTerminal.ts`,
    before: `/^y(?:es)?$/i`,
    after: `/^y/i`,
  },
  {
    name: `tape: a model without a price cannot be played with a limit`,
    file: `packages/core/src/testing/internal/Recorder.ts`,
    before: `if (price === null && isPlaying)`,
    after: `if (price === undefined)`,
  },
  {
    name: `tape: whoever records an unknown price has no limit`,
    file: `packages/core/src/testing/internal/Recorder.ts`,
    before: `if (price === null && isPlaying)`,
    after: `if (price === null)`,
  },
  {
    name: `evals: two milliseconds more are worse`,
    file: `packages/core/src/testing/compareEvaluations.ts`,
    before: `byPart(TIME, NOTICED)`,
    after: `byPart(TIME, Number.MIN_VALUE)`,
  },
  {
    name: `evals: a report is another file each time`,
    file: `packages/core/src/testing/internal/createReport.ts`,
    before: `answers.map((answer) => answer.status).sort()`,
    after: `answers.map((answer) => answer.status)`,
  },
  {
    name: `cli: a history that cannot be played again`,
    file: `packages/cli/src/commands/stress.ts`,
    before: ` --at-once \${atOnce}`,
    after: ``,
  },
  {
    name: `devtools: everybody may see it`,
    file: `packages/devtools/src/utils/watch.ts`,
    before: `if (!(await allow(request)))`,
    after: `if (!allow(request))`,
  },
  {
    name: `devtools: a proxy keeps the prices`,
    file: `packages/devtools/src/utils/watch.ts`,
    before: `"no-store"`,
    after: `"max-age=60"`,
  },
  {
    name: `devtools: whoever leaves is still told`,
    file: `packages/devtools/src/utils/internal/writeDiagnostics.ts`,
    before: `    clearInterval(beat);
    leave();`,
    after: `    clearInterval(beat);`,
  },
  {
    name: `devtools: the beat never ends`,
    file: `packages/devtools/src/utils/internal/writeDiagnostics.ts`,
    before: `    clearInterval(beat);
    leave();`,
    after: `    leave();`,
  },
  {
    name: `devtools: a slow reader hears every beat`,
    file: `packages/devtools/src/utils/internal/writeDiagnostics.ts`,
    before: `controller.desiredSize === 1`,
    after: `controller.desiredSize !== null`,
  },
  {
    name: `devtools: a server that comes back is not found`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `timer = setTimeout(open, AGAIN);`,
    after: ``,
  },
  {
    name: `devtools: two lines after one broke`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `if (events.readyState === EventSource.CLOSED)`,
    after: `if (events.readyState !== EventSource.OPEN)`,
  },
  {
    name: `devtools: a silent line is a good one`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `events.addEventListener("beat", hear);`,
    after: `events.addEventListener("beat", () => clearTimeout(timer));`,
  },
  {
    name: `devtools: a line that broke is opened twice`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `          clearTimeout(timer);
          set({ line: "lost" });`,
    after: `          set({ line: "lost" });`,
  },
  {
    name: `devtools: the line stays open`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `        events.close();
      };`,
    after: `      };`,
  },
  {
    name: `devtools: it tries again when nobody looks`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `        clearTimeout(timer);
        events.close();
      };`,
    after: `        events.close();
      };`,
  },
  {
    name: `devtools: whatever answers is believed`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `if (isDiagnostics(list))`,
    after: `if (Array.isArray(list))`,
  },
  {
    name: `devtools: a sum leaves out what nobody knows`,
    file: `packages/devtools/src/utils/internal/describeCost.ts`,
    before: `if (unknown === 0)`,
    after: `if (unknown >= 0)`,
  },
  {
    name: `devtools: a second model is no trouble`,
    file: `packages/devtools/src/utils/internal/isTrouble.ts`,
    before: `attempts.some((one) => one.status !== "said" && one.status !== "stopped")`,
    after: `attempts.length > 9`,
  },
  {
    name: `devtools: what was open closes`,
    file: `packages/devtools/src/utils/internal/createView.ts`,
    before: `rows.get(key) ?? createQuestion(one)`,
    after: `createQuestion(one)`,
  },
  {
    name: `devtools: two that are the same are one`,
    file: `packages/devtools/src/utils/internal/createView.ts`,
    before: `seen.set(text, count + 1);`,
    after: ``,
  },
  {
    name: `devtools: the oldest question is first`,
    file: `packages/devtools/src/utils/internal/createView.ts`,
    before: `[...next.values()].reverse()`,
    after: `[...next.values()]`,
  },
  {
    name: `devtools: Clear hides what comes`,
    file: `packages/devtools/src/utils/internal/createPanel.ts`,
    before: `const list = findNew(all, cleared);`,
    after: `const list = cleared === "" ? all : [];`,
  },
  {
    name: `devtools: it stays in the page`,
    file: `packages/devtools/src/utils/MuseDevtools.ts`,
    before: `      host.remove();
`,
    after: ``,
  },
  {
    name: `devtools: a second mount is a second panel`,
    file: `packages/devtools/src/utils/MuseDevtools.ts`,
    before: `if (this.#leave !== null)`,
    after: `if (this.#leave === undefined)`,
  },
  // What somebody who had never seen it stumbled over.
  {
    name: `trial: the budget of a Muse falls off`,
    file: `packages/core/src/utils/Muse.ts`,
    before: `    this.budget = this.budget.bind(this);
`,
    after: ``,
  },
  {
    name: `trial: mock: a misspelled failure is a broken model`,
    file: `packages/core/src/mock/createMockModel.ts`,
    before: `      verifyFailure(how, FAILURES);
`,
    after: ``,
  },
  {
    name: `trial: mock: every question gets the same function`,
    file: `packages/core/src/mock/internal/perform.ts`,
    before: `isWriter(say) ? say(question) : say`,
    after: `say`,
  },
  {
    name: `trial: mock: a text comes at once`,
    file: `packages/core/src/mock/internal/writeSlowly.ts`,
    before: `return [half, value];`,
    after: `return [value];`,
  },
  {
    name: `trial: mock: an emoji comes in halves`,
    file: `packages/core/src/mock/internal/writeSlowly.ts`,
    before: `Array.from(value)`,
    after: `value.split("")`,
  },
  {
    name: `trial: attack: a second model that nobody can pay is fine`,
    file: `packages/core/src/testing/internal/describePoorPrompt.ts`,
    before: `before === undefined || before.cost.usd !== null`,
    after: `before !== undefined`,
  },
  {
    name: `trial: attack: a model that lied about its price is the fault of the limit`,
    file: `packages/core/src/testing/internal/describePoorPrompt.ts`,
    before: `before === undefined || before.cost.usd !== null`,
    after: `before === undefined`,
  },
  {
    name: `trial: attack: the same limit is told again and again`,
    file: `packages/core/src/testing/attack.ts`,
    before: `      poor.add(one);`,
    after: `      problems.push(one);`,
  },
  {
    name: `trial: mock: nothing waits in the middle of an answer`,
    file: `packages/core/src/mock/internal/writeSlowly.ts`,
    before: `  await waitFor(pause);`,
    after: `  await waitFor(undefined);`,
  },
  {
    name: `trial: mock: it waits before anybody has seen a word`,
    file: `packages/core/src/mock/internal/writeSlowly.ts`,
    before: `  if (first !== undefined) {`,
    after: `  await waitFor(pause);

  if (first !== undefined) {`,
  },
  {
    name: `trial: stress: a history does not say who was slow`,
    file: `packages/core/src/testing/internal/describeMove.ts`,
    before: "return `${what}, after ${after}`;",
    after: "return what;",
  },
  {
    name: `second look: eval goes on paying after a measure has thrown`,
    file: `packages/core/src/testing/internal/runInLines.ts`,
    before: `        queue.length = 0;
`,
    after: ``,
  },
  {
    name: `second look: eval leaves what is still running`,
    file: `packages/core/src/testing/internal/runInLines.ts`,
    before: `await Promise.allSettled(Array.from({ length: lines }, run));`,
    after: `await Promise.all(
    Array.from({ length: lines }, async () => ({
      status: "fulfilled" as const,
      value: await run(),
    })),
  );`,
  },
  {
    name: `second look: eval pays before it finds a wrong example`,
    file: `packages/core/src/testing/evaluate.ts`,
    before: `await Promise.all(examples.map((input) => quote(input)));`,
    after: ``,
  },
  {
    name: `second look: eval with nobody at once is fine`,
    file: `packages/core/src/testing/evaluate.ts`,
    before: `  verifyCount("atOnce", atOnce);
`,
    after: ``,
  },
  {
    name: `second look: half a time is a time`,
    file: `packages/core/src/testing/internal/verifyCount.ts`,
    before: `!Number.isSafeInteger(count) || count < 1`,
    after: `count < 1`,
  },
  {
    name: `second look: a mock embedder takes any failure`,
    file: `packages/core/src/mock/createMockEmbedder.ts`,
    before: `      verifyFailure(how, EMBEDDER_FAILURES);
`,
    after: ``,
  },
  {
    name: `second look: attack: a function that asks nobody is fine`,
    file: `packages/core/src/testing/attack.ts`,
    before: `!isAsked()`,
    after: `isAsked() === null`,
  },
  {
    name: `second look: stress: a function that asks nobody is fine`,
    file: `packages/core/src/testing/stress.ts`,
    before: `if (!hasAsked) {`,
    after: `if (hasAsked === null) {`,
  },
  {
    name: `second look: vectors never fail`,
    file: `packages/core/src/testing/internal/createStage.ts`,
    before: `EMBEDDER_FAILURES.find((one) => one === fail)`,
    after: `EMBEDDER_FAILURES.find((one) => one === null)`,
  },
  {
    name: `second look: every embedder is the first one`,
    file: `packages/core/src/testing/internal/createStage.ts`,
    before: `embedders[0] === model`,
    after: `model !== ""`,
  },
  {
    name: `second look: record writes only at the end`,
    file: `packages/cli/src/commands/record.ts`,
    before: `        // It is paid for, whatever happens next.
        keep();`,
    after: ``,
  },
  {
    name: `second look: --tidy forgets what was never asked`,
    file: `packages/cli/src/commands/record.ts`,
    before: `const isTidy = tidy && isFine;`,
    after: `const isTidy = tidy;`,
  },
  {
    name: `second look: nothing good is what the next one is compared with`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `(keep || isFirst) && isWhole(found)`,
    after: `keep || isFirst`,
  },
  {
    name: `second look: an eval without a good answer is fine`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `            isWhole(found) &&
            changes`,
    after: `            changes`,
  },
  {
    name: `second look: a measure that throws is fine`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `        trouble === null &&
`,
    after: `        trouble !== "" &&
`,
  },
  {
    name: `second look: eval asks the next one after a measure has thrown`,
    file: `packages/cli/src/commands/evaluation.ts`,
    before: `        break;
`,
    after: ``,
  },
  {
    name: `second look: Clear hides one that comes in the same millisecond`,
    file: `packages/devtools/src/utils/internal/createPanel.ts`,
    before: `const list = findNew(all, cleared);`,
    after: `const list = all.filter(({ at }) => cleared === "" || !cleared.includes(\`"at":\${at},\`));`,
  },
  {
    name: `second look: whoever comes back reads how the line was`,
    file: `packages/devtools/src/utils/internal/connect.ts`,
    before: `      state = { ...state, line: "opening" };
`,
    after: ``,
  },
  {
    name: "review: testStore: two may follow a dead server",
    file: "packages/core/src/testing/laws/STORE_LAWS.ts",
    before: 'insist(mine === 1, "Exactly one of twenty takes it over.", mine);',
    after: 'insist(mine >= 1, "Exactly one of twenty takes it over.", mine);',
  },
  {
    name: "review: testStore: keys that look alike may be the same",
    file: "packages/core/src/testing/laws/STORE_LAWS.ts",
    before: '        status === "mine",\n        `"${other}"',
    after: '        status !== undefined,\n        `"${other}"',
  },
  {
    name: "review: testBudget: money may be free before it is paid",
    file: "packages/core/src/testing/laws/BUDGET_LAWS.ts",
    before:
      'insist(paid === 1_000, "Of a thousand, a thousand is paid.", paid);',
    after: 'insist(paid >= 1_000, "Of a thousand, a thousand is paid.", paid);',
  },
  {
    name: "review: testBudget: whoever has left may hold money",
    file: "packages/core/src/testing/laws/BUDGET_LAWS.ts",
    before: 'next.status === "done",',
    after: 'next.status !== "not enough",',
  },
  {
    name: "review: testModel: nobody looks at the request",
    file: "packages/core/src/testing/laws/MODEL_LAWS.ts",
    before:
      "insist(request.includes(sign), `${what} is in the request.`, request);",
    after: "insist(request !== sign, `${what} is in the request.`, request);",
  },
  {
    name: "review: testModel: a lost line may be free",
    file: "packages/core/src/testing/laws/MODEL_LAWS.ts",
    before: 'usd === null || (usd === 0 && said.because === "too busy"),',
    after: "usd === null || usd === 0,",
  },
  {
    name: "review: testEmbedder: a lost line may be free",
    file: "packages/core/src/testing/laws/EMBEDDER_LAWS.ts",
    before: '(said.cost.usd === 0 && does === "too busy"),',
    after: "said.cost.usd === 0,",
  },
  {
    name: "review: testCosts: `days` may do nothing",
    file: "packages/core/src/testing/laws/COSTS_LAWS.ts",
    before: "(await count(age)) === 0,",
    after: "(await count(age)) >= 0,",
  },
  {
    name: "review: testCosts: only today may be there",
    file: "packages/core/src/testing/laws/COSTS_LAWS.ts",
    before: "(await count(age + 2)) === 1,",
    after: "(await count(age + 2)) >= 0,",
  },
  {
    name: "review: mock: what does not fit fits a prompt without a must",
    file: "packages/core/src/mock/internal/failLike.ts",
    before: 'const WRONG = "It is wrong";',
    after: 'const WRONG = { "it is wrong": true };',
  },
  {
    name: "review: stress: a shorter history may end in another problem",
    file: "packages/core/src/testing/internal/shorten.ts",
    before: "again !== null && toKind(again) === toKind(found)",
    after: "again !== null",
  },
  {
    name: "review: stress: another number is another problem",
    file: "packages/core/src/testing/internal/shorten.ts",
    before: 'problem.replaceAll(/\\d+/g, "0")',
    after: "problem",
  },
  {
    name: "review: attack: a limit that is too small is a mistake of the function",
    file: "packages/core/src/testing/attack.ts",
    before: "describeSilence(stage.diagnostics.get())",
    after: "describeSilence([])",
  },
  {
    name: "review: stress: a limit that is too small is a mistake of the function",
    file: "packages/core/src/testing/stress.ts",
    before: "silence = describeSilence(stage.diagnostics.get());",
    after: "silence = describeSilence([]);",
  },
  {
    name: "review: record: a run that asks somebody else is fine",
    file: "packages/cli/src/commands/record.ts",
    before: "muse.diagnostics.get() !== elsewhere",
    after: "muse.diagnostics.get() === null",
  },
  {
    name: "review: record: a run that asks nobody is fine",
    file: "packages/cli/src/commands/record.ts",
    before: "ended.length === 0",
    after: "ended.length === -1",
  },
  {
    name: "review: record: it pays where nobody can write",
    file: "packages/cli/src/commands/record.ts",
    before:
      "    // Whoever cannot write there hears it before anything is paid for.\n    keep();",
    after: "",
  },
  {
    name: "review: record: it goes on when the disk is full",
    file: "packages/cli/src/commands/record.ts",
    before: "trouble !== null",
    after: "trouble === undefined",
  },
  {
    name: "review: record: a program does not hear how it went",
    file: "packages/cli/src/commands/record.ts",
    before: "lines: lines.length, notes }",
    after: "lines: lines.length }",
  },
  {
    name: "review: eval: numbers without half of the answers are kept",
    file: "packages/cli/src/commands/evaluation.ts",
    before: "found.report.done > 0 && countUnheard(found) === 0",
    after: "found.report.done > 0",
  },
  {
    name: "review: eval: what another command has written is lost",
    file: "packages/cli/src/commands/evaluation.ts",
    before: "parseReports(now).set(",
    after: "new Map(last).set(",
  },
  {
    name: "review: eval: a program does not hear what went wrong",
    file: "packages/cli/src/commands/evaluation.ts",
    before: "        kept,\n        trouble,",
    after: "        kept,",
  },
  {
    name: "review: ask: the yes is for one attempt only",
    file: "packages/cli/src/commands/ask.ts",
    before: " * (1 + repair)",
    after: "",
  },
  {
    name: "review: ask: it asks for more than its most",
    file: "packages/cli/src/commands/ask.ts",
    before: "Math.min(all, most?.usd ?? all)",
    after: "all",
  },
  {
    name: "review: ask: it spends more than the yes was for",
    file: "packages/cli/src/commands/ask.ts",
    before: "limit === null ? muse",
    after: "flags.most === undefined ? muse",
  },
  {
    name: "review: cli: a big number is paid and not shown",
    file: "packages/cli/src/utils/internal/stringify.ts",
    before: 'typeof value === "bigint"',
    after: "value === 1n",
  },
  {
    name: "review: cli: a text that is no text is paid and not shown",
    file: "packages/cli/src/utils/internal/stringify.ts",
    before: 'name === "" && value === undefined',
    after: 'name === "x" && value === undefined',
  },
  {
    name: "review: cli: a database that does not close hides the answer",
    file: "packages/cli/src/utils/runCli.ts",
    before: "  try {\n    await config.close?.();\n  } catch (error) {",
    after:
      "  await config.close?.();\n\n  try {\n    await null;\n  } catch (error) {",
  },
  {
    name: "review: cli: a file is written over the old one",
    file: "packages/cli/src/utils/internal/createFiles.ts",
    before: "const draft = `${file}.${process.pid}.draft`;",
    after: "const draft = file;",
  },
  {
    name: "review: cli: a draft stays",
    file: "packages/cli/src/utils/internal/createFiles.ts",
    before: "rmSync(draft, { force: true });",
    after: "existsSync(draft);",
  },
  {
    name: "review: cli: a number in a union is a text",
    file: "packages/cli/src/utils/internal/readQuestion.ts",
    before: "const { anyOf, oneOf, type } = schema;",
    after: "const { type } = schema;\n  const [anyOf, oneOf] = [null, null];",
  },
  {
    name: "review: devtools: Clear hides one that ended before it and comes after it",
    file: "packages/devtools/src/utils/internal/createPanel.ts",
    before:
      "all.slice(all.map((one) => JSON.stringify(one)).lastIndexOf(cleared) + 1);",
    after:
      'all.filter(({ at }) => cleared === "" || cleared === undefined || !cleared.includes(\'"at"\') || at > 0);',
  },
  {
    name: "review: devtools: whoever has left the team reads on",
    file: "packages/devtools/src/utils/internal/writeDiagnostics.ts",
    before: "!(await isAllowed())",
    after: "(await isAllowed()) === null",
  },
  {
    name: "review: devtools: a line that ended still listens",
    file: "packages/devtools/src/utils/internal/writeDiagnostics.ts",
    before: "          stop();\n          controller.close();",
    after: "          controller.close();",
  },
  {
    name: "review: an answer that broke after a 200 was free",
    file: "packages/core/src/utils/toUnavailable.ts",
    before: "status >= 400 &&",
    after: "status > 0 &&",
  },
  {
    name: "review: purse: what is dearer than all that is left is forgotten",
    file: "packages/purse/src/utils/internal/createOwn.ts",
    before: 'paid.status === "short" && paid.left > 0',
    after: 'paid.status === "short" && paid.left < 0',
  },
  {
    name: "review: purse: a dead server has cost nothing",
    file: "packages/purse/src/utils/internal/createOwn.ts",
    before: '"31d"',
    after: '"10m"',
  },
  {
    name: "review: an object stays open, and OpenAI refuses it",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "const own = loosenUnions(closeObjects(said));",
    after: "const own = loosenUnions(said);",
  },
  {
    name: "review: an object that takes any field is closed",
    file: "packages/core/src/utils/internal/closeObjects.ts",
    before: '|| "additionalProperties" in schema',
    after: '|| schema["additionalProperties"] === false',
  },
  {
    name: "review: both parts of an object are closed",
    file: "packages/core/src/utils/internal/closeObjects.ts",
    before: "if (hasParts(json)) {",
    after: "if (json === null) {",
  },
  {
    name: "review: a default is closed like a schema",
    file: "packages/core/src/utils/internal/mapSchemas.ts",
    before:
      "      // A `default` or an `enum` is data, and only looks like a schema.\n      return value;",
    after: "      return walk(value);",
  },
  {
    name: "review: effect: a tree is asked of nobody",
    file: "packages/effect/src/utils/internal/toSchema.ts",
    before: "fromSchemaDraft07",
    after: "fromSchemaDraft2020_12",
  },
  {
    name: "review: a field that nobody reads makes it another input",
    file: "packages/core/src/utils/internal/readGiven.ts",
    before: "return { given };",
    after: "return { given: body.value };",
  },
  {
    name: "review: a field with another name is dropped like one that nobody reads",
    file: "packages/core/src/utils/internal/dropUnread.ts",
    before: "again.issues === undefined && isSame(again.value, read)",
    after: "again.issues === undefined",
  },
  {
    name: "review: a body that was read looks like a mistake of the stranger",
    file: "packages/core/src/utils/internal/readBody.ts",
    before: "if (request.bodyUsed) {",
    after: "if (request.bodyUsed && request.body === null) {",
  },
  {
    name: "review: a route of the app with a word of ours is an answer",
    file: "packages/core/src/utils/internal/isPublicAnswer.ts",
    before: "&& (hasFields?.(value) ?? true)",
    after: "&& hasFields !== null",
  },
  {
    name: "review: hono: a body that was read is given on",
    file: "packages/hono/src/utils/hono.ts",
    before: "req.raw.bodyUsed ? await cloneRawRequest(req) : req.raw",
    after: "req.raw.body === null ? await cloneRawRequest(req) : req.raw",
  },
  {
    name: "review: react: a child that asks a little early is not heard",
    file: "packages/react/src/utils/createSession.ts",
    before: "queueMicrotask(begin);",
    after: "begin();",
  },
  {
    name: "review: react: the first of two early questions wins",
    file: "packages/react/src/utils/createSession.ts",
    before: "!hasLeft && own === turn",
    after: "!hasLeft && own <= turn",
  },
  {
    name: "review: react: a question that somebody took back is asked",
    file: "packages/react/src/utils/createSession.ts",
    before: "      turn += 1;\n      show(null);",
    after: "      show(null);",
  },
  {
    name: "review: a model that took more than its price was not asked",
    file: "packages/core/src/utils/internal/Tally.ts",
    before: 'status !== "too expensive" || cost.usd !== 0',
    after: 'status !== "too expensive" && cost !== null',
  },
  {
    name: "review: a late tool writes into a bill",
    file: "packages/core/src/utils/internal/askInTurn.ts",
    before: "uses: [...uses]",
    after: "uses",
  },
  {
    name: "review: whoever awaits a client asks a prompt",
    file: "packages/core/src/utils/internal/openDoors.ts",
    before: 'typeof name === "symbol" || name === "then" || name === "toJSON"',
    after: 'typeof name === "symbol" || name === "toJSON"',
  },
  {
    name: "review: whoever prints a client asks a prompt",
    file: "packages/core/src/utils/internal/openDoors.ts",
    before: 'typeof name === "symbol" || name === "then" || name === "toJSON"',
    after: 'typeof name === "symbol" || name === "then"',
  },
  {
    name: "review: a prompt may be called then",
    file: "packages/core/src/utils/internal/preparePrompt.ts",
    before: 'if (name === "then" || name === "toJSON") {',
    after: 'if (name === "toJSON") {',
  },
  {
    name: "review: another input has to be the one of somebody who left",
    file: "packages/core/src/utils/internal/Crowd.ts",
    before: "    if (question.stop.signal.aborted) {",
    after: "    if (question.stop.signal.aborted && question.text === text) {",
  },
  {
    name: "review: an error for somebody who has left is told to the next one",
    file: "packages/core/src/utils/internal/Crowd.ts",
    before:
      "      await hasLeft(question.answer, signal);\n\n      return again();",
    after: "      await question.answer;\n\n      return again();",
  },
  {
    name: "review: the key is in the error of two inputs at once",
    file: "packages/core/src/utils/internal/Crowd.ts",
    before: 'a \\`for\\` of "${name}" is asked',
    after: 'a \\`for\\` of "${name}", "${key}", is asked',
  },
  {
    name: "review: the checks do not see an answer that was kept",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "if (issues !== undefined) {",
    after: "if (issues !== undefined && data === issues) {",
  },
  {
    name: "review: whoever has to wait hears a time that is too short",
    file: "packages/core/src/utils/internal/toPublic.ts",
    before: "Math.ceil((answer.until",
    after: "Math.floor((answer.until",
  },
  {
    name: "review: a lease that is over says to come back in no time",
    file: "packages/core/src/utils/internal/toPublic.ts",
    before: "Math.max(1, seconds)",
    after: "seconds",
  },
  {
    name: "review: the header says to come back too early",
    file: "packages/core/src/utils/internal/respondWith.ts",
    before: "Math.ceil(wait / SECOND)",
    after: "Math.floor(wait / SECOND)",
  },
  {
    name: "review: somebody hears a bad answer before the lease is given back",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "      await giveBack();",
    after: "      giveBack();",
  },
  {
    name: "review: an old answer may still be there when it is asked again",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "await wait(() => lease.drop(taken.lease));",
    after: "wait(() => lease.drop(taken.lease));",
  },
  {
    name: "review: the worst price has the first tool in it and not the longest",
    file: "packages/core/src/utils/internal/priceWorst.ts",
    before: "Math.max(0, ...bytes)",
    after: "bytes[0] ?? 0",
  },
  {
    name: "review: whoever can never pay waits for the others all the same",
    file: "packages/core/src/utils/createBudget.ts",
    before: "if (isHopeless || isOver(signal)) {",
    after: "if ((isHopeless && held === 0) || isOver(signal)) {",
  },
  {
    name: "review: the bill does not say which limit it was",
    file: "packages/core/src/utils/internal/toAttempt.ts",
    before: "because: heard.because, cost",
    after: 'because: "most", cost',
  },
  {
    name: "review: a budget that takes a moment to find is none",
    file: "packages/core/src/utils/serve.ts",
    before: "const budget = await chooseBudget?.(context, question);",
    after: "const budget = chooseBudget?.(context, question);",
  },
  {
    name: "review: whoever leaves a kept question does not stop it",
    file: "packages/core/src/utils/serve.ts",
    before: "(given, { signal, for: purpose })",
    after: "(given, { for: purpose })",
  },
  {
    name: "review: an embedder does not hear that somebody has left",
    file: "packages/core/src/utils/internal/toModel.ts",
    before: "embed({ texts, signal })",
    after: "embed({ texts, signal: new AbortController().signal })",
  },
  {
    name: "review: what an adapter throws is on the bill as it is",
    file: "packages/core/src/utils/internal/askModel.ts",
    before: "error instanceof Error ? { code: error.name } : {}",
    after: "error !== null ? { code: `${error}` } : {}",
  },
  {
    name: "review: a client collects every question on a signal",
    file: "packages/core/src/utils/internal/startClientRun.ts",
    before: "      isOpen = false;\n      forget();",
    after: "      isOpen = false;",
  },
  {
    name: "review: a slow reader is told of every change",
    file: "packages/core/src/utils/internal/writeEvents.ts",
    before: "      forget();\n      resolve();",
    after: "      resolve();",
  },
  {
    name: "core: a budget that breaks takes the bill with it",
    file: "packages/core/src/utils/internal/spend.ts",
    before:
      "        if (begun === null) {\n          reject(error);\n        } else {",
    after: "        reject(error);\n\n        if (begun !== null) {",
  },
  {
    name: "core: one budget that is given twice pays twice",
    file: "packages/core/src/utils/joinBudgets.ts",
    before: "[...new Set(all)]",
    after: "[...all]",
  },
  {
    name: "core: a joined budget is one of its own",
    file: "packages/core/src/utils/joinBudgets.ts",
    before: "PARTS.get(one) ?? [one]",
    after: "[one]",
  },
  {
    name: "core: two budgets are held in any order",
    file: "packages/core/src/utils/joinBudgets.ts",
    before: "one.rank - other.rank",
    after: "0",
  },
  {
    name: "core: a budget that breaks is no error",
    file: "packages/core/src/utils/internal/spendAll.ts",
    before: "throw paid.value.error;",
    after: 'return { status: "not enough" };',
  },
  {
    name: "core: a prompt may have a colon in its name",
    file: "packages/core/src/utils/internal/preparePrompt.ts",
    before: 'if (name.includes(":")) {',
    after: 'if (name === ":") {',
  },
  {
    name: "core: whoever leaves waits for the store",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "if (await hasLeft(using, signal)) {",
    after: "if (await hasLeft(using, undefined)) {",
  },
  {
    name: "core: what the store gives too late is kept",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "using.then(giveBack, giveBack);",
    after: "using.then(() => {}, () => {});",
  },
  {
    name: "core: whoever left waits for a store that says nothing",
    file: "packages/core/src/utils/internal/askKept.ts",
    before: "      isLate = true;\n",
    after: "      isLate = false;\n",
  },
  {
    name: "core: a database that says nothing keeps the answer",
    file: "packages/core/src/utils/internal/isDone.ts",
    before: "setTimeout(() => resolve(false), PATIENCE)",
    after: "setTimeout(() => {}, PATIENCE)",
  },
  {
    name: "core: whoever waits hears of the budget of the first",
    file: "packages/core/src/utils/internal/Crowd.ts",
    before: "question.budget !== budget && isPoor(answer)",
    after: 'question.budget !== budget && answer.status === "running"',
  },
  {
    name: "core: whoever waits asks again after every bad answer",
    file: "packages/core/src/utils/internal/Crowd.ts",
    before: 'one.because !== "most"',
    after: 'one.because !== "most" || one.cost.usd !== -1',
  },
  {
    name: "core: a budget that said no is asked again",
    file: "packages/core/src/utils/internal/Crowd.ts",
    before: "question.budget !== budget && isPoor",
    after: "isPoor",
  },
  {
    name: "core: an answer that is wrong has the text of the model in it",
    file: "packages/core/src/utils/internal/askWithRepair.ts",
    before: "return { status: outcome.status, issues: outcome.issues };",
    after: "return outcome;",
  },
  {
    name: "core: the store breaks, and the budget pays for nobody",
    file: "packages/core/src/utils/internal/askInTurn.ts",
    before: "const leave = (value: Asked): Turned => ({ used: 0,",
    after: "const leave = (value: Asked): Turned => ({ used: worst ?? 0,",
  },
  {
    name: "core: what the rounds before have cost is forgotten",
    file: "packages/core/src/utils/internal/askInTurn.ts",
    before: "            known = micro;",
    after: "            known = micro * 0;",
  },
  {
    name: "core: a definition points to the object around the value",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "{ definitions: pointInside(definitions, place) }",
    after: "{ definitions }",
  },
  {
    name: "core: the other name of the definitions points there, too",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "{ $defs: pointInside($defs, place) }",
    after: "{ $defs }",
  },
  {
    name: "core: a good answer without anything in it is one",
    file: "packages/core/src/utils/internal/isPublicAnswer.ts",
    before: '["done", (fields: Fields) => "data" in fields],',
    after: "",
  },
  {
    name: "core: a 403 of the app is an answer of Muse",
    file: "packages/core/src/utils/internal/readResponse.ts",
    before: "[200, STATUS_CODES[value.status]].includes(response.status)",
    after: "response.status > 0",
  },
  {
    name: "core: a tool runs after everybody has left",
    file: "packages/core/src/utils/internal/askInRounds.ts",
    before:
      '    // An adapter that does not listen may answer after everybody has left, and then no tool runs any more.\n    if (signal.aborted) {\n      return { status: "stopped", cost };\n    }\n',
    after: "",
  },
  {
    name: "core: a tool beside one that threw hears nothing",
    file: "packages/core/src/utils/internal/askModel.ts",
    before: "          giveUp(heard);",
    after: "          end(heard);",
  },
  {
    name: "core: the marks around a result are not in the worst price",
    file: "packages/core/src/utils/internal/priceWorst.ts",
    before: "MARKS + Math.max(0, ...bytes)",
    after: "Math.max(0, ...bytes)",
  },
  {
    name: "core: an answer that nobody waits for is good",
    file: "packages/core/src/utils/internal/askInTurn.ts",
    before: 'outcome.status === "done" && !isOver(signal)',
    after: 'outcome.status === "done"',
  },
  {
    name: "core: an answer and the diagnostics have one cost",
    file: "packages/core/src/utils/internal/Tally.ts",
    before: "cost: copy(this.#cost),",
    after: "cost: this.#cost,",
  },
  {
    name: "core: an answer and the diagnostics have one cost for an attempt",
    file: "packages/core/src/utils/internal/Tally.ts",
    before: "({ ...one, cost: copy(one.cost) })",
    after: "one",
  },
  {
    name: "core: what a schema quotes from an answer is a word of ours",
    file: "packages/core/src/utils/internal/checkAnswer.ts",
    before: "isOwn: false }",
    after: "isOwn: true }",
  },
  {
    name: "core: what is not there is kept as nothing",
    file: "packages/core/src/utils/internal/judge.ts",
    before: "const raw = heard.value ?? null;",
    after: "const raw = prepared.shape.unwrap(heard.value);",
  },
  {
    name: "core: a mark with signs in it is not seen",
    file: "packages/core/src/utils/internal/markUntrusted.ts",
    before: "[^a-z]{0,20}",
    after: "\\s*\\/?\\s*",
  },
  {
    name: "core: the marks are looked for without an end",
    file: "packages/core/src/utils/internal/markUntrusted.ts",
    before: "{0,20}",
    after: "*",
  },
  {
    name: "core: the budget of the Muse is held after that of the first run",
    file: "packages/core/src/utils/Muse.ts",
    before: "rankBudget(own);",
    after: "",
  },
  {
    name: "core: a customer pays for an answer that broke another budget",
    file: "packages/core/src/utils/internal/spendAll.ts",
    before: "bill = { ...bill, isGood: false };",
    after: "",
  },
  {
    name: "missing: a union says `oneOf`, and OpenAI refuses it",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "const own = loosenUnions(closeObjects(said));",
    after: "const own = closeObjects(said);",
  },
  {
    name: "missing: a word that stands beside `anyOf` is lost",
    file: "packages/core/src/utils/internal/loosenUnions.ts",
    before: '|| "anyOf" in schema',
    after: "",
  },
  {
    name: "missing: a field may be missing, and OpenAI refuses it",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "const full = requireFields(own);",
    after: "const full = own;",
  },
  {
    name: "missing: a default goes to OpenAI",
    file: "packages/core/src/utils/internal/requireFields.ts",
    before: "const { default: _, ...rest } = schema;",
    after: "const rest = schema;",
  },
  {
    name: "missing: a field that may be `null` gets one more",
    file: "packages/core/src/utils/internal/listMissable.ts",
    before: "(name) => !needed.includes(name) && !takesNull(properties[name]),",
    after: "(name) => !needed.includes(name),",
  },
  {
    name: "missing: a field that has to be there may be `null`",
    file: "packages/core/src/utils/internal/listMissable.ts",
    before: "(name) => !needed.includes(name) && !takesNull(properties[name]),",
    after: "(name) => !takesNull(properties[name]),",
  },
  {
    name: "missing: one of several that takes `null` is not seen",
    file: "packages/core/src/utils/internal/takesNull.ts",
    before: "return anyOf.some(takesNull);",
    after: "return false;",
  },
  {
    name: "missing: a word that may be `null` is not seen",
    file: "packages/core/src/utils/internal/takesNull.ts",
    before: " || names(values, null)",
    after: "",
  },
  {
    name: "missing: only `null` is not seen",
    file: "packages/core/src/utils/internal/takesNull.ts",
    before: " || only === null",
    after: "",
  },
  {
    name: "missing: a value that is wrapped keeps its `null`",
    file: "packages/core/src/utils/internal/createShape.ts",
    before: "return drop(said[WRAP_FIELD]);",
    after: "return said[WRAP_FIELD];",
  },
  {
    name: "missing: a `null` inside a list stays",
    file: "packages/core/src/utils/internal/dropMissing.ts",
    before:
      "    return value.map((item: unknown, at) =>\n      dropMissing(item, pickInside(schema, at), root),\n    );",
    after: "    return value;",
  },
  {
    name: "missing: the first of several is taken",
    file: "packages/core/src/utils/internal/dropMissing.ts",
    before:
      "const variant: unknown = anyOf.find((one: unknown) =>\n      fits(value, one, root),\n    );",
    after: "const variant: unknown = anyOf[0];",
  },
  {
    name: "missing: a pointer is not followed",
    file: "packages/core/src/utils/internal/followRef.ts",
    before: "return followRef(find(place, root), root);",
    after: "return schema;",
  },
  {
    name: "missing: a pointer with words beside it is not followed",
    file: "packages/core/src/utils/internal/followRef.ts",
    before: "return followRef(allOf[0], root);",
    after: "return schema;",
  },
  {
    name: "missing: a pointer to a name with a slash is lost",
    file: "packages/core/src/utils/internal/followRef.ts",
    before: '.replaceAll("~1", "/")',
    after: "",
  },
  {
    name: "missing: a pointer to a name with a tilde is lost",
    file: "packages/core/src/utils/internal/followRef.ts",
    before: '.replaceAll("~0", "~")',
    after: "",
  },
  {
    name: "missing: every item of a tuple is like the first",
    file: "packages/core/src/utils/internal/pickInside.ts",
    before: "return items[at];",
    after: "return items[0];",
  },
  {
    name: "missing: a field with a name of its own is not looked into",
    file: "packages/core/src/utils/internal/pickInside.ts",
    before: "return additionalProperties;",
    after: "return undefined;",
  },
  {
    name: "missing: a word that is not whole fits nothing",
    file: "packages/core/src/utils/internal/fits.ts",
    before: "return whole.startsWith(value);",
    after: "return whole === value;",
  },
  {
    name: "missing: a whole number fits nothing",
    file: "packages/core/src/utils/internal/fits.ts",
    before: ' ||\n    (typeof value === "number" && types.includes("integer"))',
    after: "",
  },
  {
    name: "missing: a text fits a number",
    file: "packages/core/src/utils/internal/fits.ts",
    before: "return isOf(value, type);",
    after: "return true;",
  },
  {
    name: "missing: a `null` that says missing fits nothing",
    file: "packages/core/src/utils/internal/fits.ts",
    before: "  if (value === null) {\n    return true;\n  }\n\n",
    after: "",
  },
  {
    name: "missing: one of several inside of several is not seen",
    file: "packages/core/src/utils/internal/fits.ts",
    before: "return anyOf.some((one: unknown) => fits(value, one, root));",
    after: "return false;",
  },
  {
    name: "ai: an answer that never fitted the schema of Claude is not paid",
    file: "packages/ai/src/utils/readEnding.ts",
    before: "if (raw === MISFIT) {",
    after: "if (raw === undefined) {",
  },
];
