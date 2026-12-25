"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { maskPhoneInput } from "@/lib/phone";

export function PhoneField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Telefone</Label>
      <Input
        id={id}
        inputMode="tel"
        autoComplete="tel"
        placeholder="(44) 99999-9999"
        value={value}
        onChange={(event) => onChange(maskPhoneInput(event.target.value))}
      />
    </div>
  );
}
