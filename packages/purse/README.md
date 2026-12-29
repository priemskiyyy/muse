# @priemskiyyy/muse-purse

**Budgets of [Muse](https://github.com/priemskiyyy/muse) that last, in [Purse](https://github.com/priemskiyyy/purse).** A limit for the month over all of your servers, and customers who pay for good answers only.

> This is the first version. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-purse @priemskiyyy/purse
```

```ts
import { purse, usd } from "@priemskiyyy/muse-purse";
import { memory, monthly, Purse } from "@priemskiyyy/purse";

const books = new Purse({
  owners: ["app", "user"],
  units: { micros: { allow: monthly(usd(50)) }, credits: {} },
  store: memory(),
});

// const { ask } = muse.budget(createBudget("ada"));
export const createBudget = (user: string) =>
  purse({
    own: books.for({ type: "app", id: "muse" }).micros,
    customer: books.for({ type: "user", id: user }).credits,
    price: 5,
  });
```

- `own` is your money. It pays for wrong answers, too, because the provider bills those.
- `customer` pays the `price` for a good answer, and nothing for any other.
- The worst price is held on both sides before a model is asked.

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/purse.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
