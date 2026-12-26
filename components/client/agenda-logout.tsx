"use client";

import { Button } from "@/components/ui/button";
import { logoutAction } from "@/server/actions/auth";

export function AgendaLogout() {
  return (
    <Button type="button" variant="ghost" onClick={() => void logoutAction()}>
      Sair
    </Button>
  );
}
