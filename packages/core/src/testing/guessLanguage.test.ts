import { guessLanguage } from "src/testing/guessLanguage";
import { expect, test } from "vitest";

test.each([
  ["en", "The moon drifts away from us by four centimetres a year."],
  ["en", "Your order has been sent and will be there on Monday."],
  ["de", "Der Mond entfernt sich jedes Jahr um vier Zentimeter von uns."],
  ["de", "Ihre Bestellung wurde verschickt und kommt am Montag an."],
  ["fr", "La Lune s'éloigne de nous de quatre centimètres par an."],
  ["fr", "Votre commande est partie et elle sera chez vous lundi."],
  ["es", "La Luna se aleja de nosotros cuatro centímetros cada año."],
  ["es", "Su pedido ya está en camino y llega el lunes."],
  ["it", "La Luna si allontana da noi di quattro centimetri all'anno."],
  ["it", "Il suo ordine è stato spedito e arriva lunedì con il corriere."],
  ["pt", "A Lua afasta-se de nós quatro centímetros por ano."],
  ["pt", "O seu pedido foi enviado e chega na segunda-feira."],
  ["nl", "De maan drijft elk jaar vier centimeter van ons weg."],
  ["nl", "Uw bestelling is verzonden en komt maandag aan met de post."],
  ["pl", "Księżyc oddala się od nas o cztery centymetry na rok."],
  ["pl", "Zamówienie zostało wysłane i będzie w poniedziałek."],
  [
    "tr",
    "Ay her yıl bizden dört santimetre daha uzaklaşıyor ve bu değişmiyor.",
  ],
  ["tr", "Siparişiniz yola çıktı ve pazartesi günü sizde olacak, bu kadar."],
  ["ru", "Луна удаляется от нас на четыре сантиметра в год."],
  ["uk", "Місяць віддаляється від нас на чотири сантиметри на рік."],
  ["el", "Το φεγγάρι απομακρύνεται από εμάς."],
  ["he", "הירח מתרחק מאיתנו."],
  ["ar", "القمر يبتعد عنا كل عام."],
  ["hi", "चाँद हर साल हमसे दूर जाता है।"],
  ["th", "ดวงจันทร์ห่างออกไปทุกปี"],
  ["zh", "月亮每年离我们远四厘米。"],
  ["ja", "月は毎年私たちから遠ざかっています。"],
  ["ko", "달은 매년 우리에게서 멀어진다."],
])("%s: %s", (language, text) => {
  expect(guessLanguage(text)).toBe(language);
});

test.each([
  ["nothing", ""],
  ["a title", "Moon"],
  ["a number", "42"],
  ["two names", "Ada Lovelace, Alan Turing"],
  ["a name that is as Spanish as it is French", "De la Rosa"],
  ["a language that it does not know", "Kuu loittonee meistä vuosittain."],
  ["Cyrillic letters that several have", "Привет"],
])("%s says no language", (_, text) => {
  expect(guessLanguage(text)).toBeNull();
});

test("a name in other letters does not change the language", () => {
  expect(guessLanguage("The word φεγγάρι is what they say for the moon.")).toBe(
    "en",
  );
  expect(
    guessLanguage("В Berlin Hauptbahnhof вы это увидите сразу после выхода."),
  ).toBe("ru");
});
