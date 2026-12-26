import { describe, expect, it } from "vitest";
import { cardPurchaseMessage } from "../lib/shop-message";

describe("shop purchase message", () => {
  it("asks for the item with card payment", () => {
    expect(cardPurchaseMessage("Pomada Modeladora")).toBe(
      "Olá, gostaria de comprar o item Pomada Modeladora com a opção de pagamento cartão",
    );
  });
});
