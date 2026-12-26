import { describe, expect, it } from "vitest";
import { cardPurchaseMessage, pixPaidMessage } from "../lib/shop-message";

describe("shop purchase message", () => {
  it("asks for the item with card payment", () => {
    expect(cardPurchaseMessage("Pomada Modeladora")).toBe(
      "Olá, gostaria de comprar o item Pomada Modeladora com a opção de pagamento cartão",
    );
  });

  it("tells the admin the Pix payment was already made", () => {
    expect(pixPaidMessage("Pomada Modeladora")).toBe(
      "Olá, comprei o item Pomada Modeladora com a forma de pagamento PIX e já foi pago!",
    );
  });
});
