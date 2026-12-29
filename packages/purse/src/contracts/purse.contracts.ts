import { Muse } from "@priemskiyyy/muse";
import type { Budget, Model } from "@priemskiyyy/muse";
import { createBooks } from "src/utils/createBooks.fixture";
import { purse, usd } from "src/index";
import type { UnitPrice } from "src/index";

declare const writer: Model;

const { ada, app } = await createBooks();

const flat: UnitPrice = 5;
const twice: UnitPrice = (dollars) => Math.ceil(dollars * 2_000);

export const budgets: Budget[] = [
  purse({ own: app.micros }),
  purse({ customer: ada.credits }),
  purse({ customer: ada.credits, price: flat }),
  purse({ own: app.micros, customer: ada.credits, price: twice }),
];

const muse = new Muse({ models: { writer }, prompts: {} });

export const { ask } = muse.budget(purse({ own: app.micros }));

await app.micros.give(usd(20), { for: "budget:2026-12", until: null });

// @ts-expect-error Somebody has to pay.
purse({});

// @ts-expect-error Your own money is counted as it is, so it has no price.
purse({ own: app.micros, price: 5 });

// @ts-expect-error An owner has several balances, and one of them pays.
purse({ own: app });

// @ts-expect-error A price is whole units of the balance, or a function that says them.
purse({ customer: ada.credits, price: "5" });
