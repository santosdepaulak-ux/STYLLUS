"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeShopSlug } from "@/lib/shop-path";

export function OpenShopForm() {
  const [value, setValue] = useState("");
  return (
    <form
      className="space-y-2 border-t border-line pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        const slug = normalizeShopSlug(value.replace(/^https?:\/\/[^/]+\/?/, "").replace(/^\/+/, "").split("/")[0] ?? "");
        if (slug) window.location.assign(`/${slug}`);
      }}
    >
      <Label htmlFor="open-shop">Já tem uma barbearia? Digite o link dela</Label>
      <div className="flex gap-2">
        <Input id="open-shop" placeholder="minha-barbearia" value={value} onChange={(event) => setValue(event.target.value)} />
        <Button type="submit" variant="outline">Abrir</Button>
      </div>
    </form>
  );
}
