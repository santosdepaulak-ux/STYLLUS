import { describe, expect, it } from "vitest";
import { adminSlotState, clientSlotState } from "../lib/slot-state";

const appointments = [
  { startMin: 480, endMin: 540, status: "PENDING", userId: "me" },
  { startMin: 600, endMin: 660, status: "SCHEDULED", userId: "me" },
  { startMin: 720, endMin: 840, status: "SCHEDULED", userId: "other" },
];

function client(startMin: number, extra: { blocked?: boolean; started?: boolean } = {}) {
  return clientSlotState({
    startMin,
    started: extra.started ?? false,
    blocked: extra.blocked ?? false,
    appointments,
    viewerId: "me",
  });
}

describe("slot colors for the client", () => {
  it("shows the client's own pending and accepted times", () => {
    expect(client(480)).toBe("aguardando");
    expect(client(600)).toBe("aceito");
  });

  it("shows another client's time as taken, including every hour it covers", () => {
    expect(client(720)).toBe("ocupado");
    expect(client(780)).toBe("ocupado");
  });

  it("shows blocked times and keeps free times free", () => {
    expect(client(900, { blocked: true })).toBe("bloqueado");
    expect(client(960)).toBe("livre");
  });
});

describe("slot colors for the admin", () => {
  it("uses yellow for pending, green for accepted, and red for blocked or day off", () => {
    expect(adminSlotState({ dayOff: false, blocked: false, status: "PENDING" })).toBe("aguardando");
    expect(adminSlotState({ dayOff: false, blocked: false, status: "SCHEDULED" })).toBe("aceito");
    expect(adminSlotState({ dayOff: false, blocked: true })).toBe("bloqueado");
    expect(adminSlotState({ dayOff: true, blocked: false })).toBe("folga");
    expect(adminSlotState({ dayOff: false, blocked: false })).toBe("livre");
  });
});
