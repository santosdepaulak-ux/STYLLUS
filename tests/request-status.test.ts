import { describe, expect, it } from "vitest";
import { pickRequestStatus } from "../lib/request-status";

const today = "2026-12-26";

describe("request status on the agenda", () => {
  it("shows a pending request as waiting", () => {
    expect(pickRequestStatus([
      {
        status: "PENDING",
        dateISO: "2026-12-28",
        startMin: 480,
        serviceName: "Corte",
        cancelReason: null,
        updatedAt: "2026-12-26T12:00:00.000Z",
      },
    ], today)).toMatchObject({ label: "AGUARDANDO", tone: "waiting" });
  });

  it("shows an accepted appointment", () => {
    expect(pickRequestStatus([
      {
        status: "SCHEDULED",
        dateISO: "2026-12-28",
        startMin: 540,
        serviceName: "Barba",
        cancelReason: null,
        updatedAt: "2026-12-26T12:00:00.000Z",
      },
    ], today)).toMatchObject({ label: "ACEITO", tone: "accepted" });
  });

  it("shows the latest refusal when nothing is open", () => {
    expect(pickRequestStatus([
      {
        status: "CANCELED",
        dateISO: "2026-12-27",
        startMin: 600,
        serviceName: "Corte",
        cancelReason: "Horário indisponível",
        updatedAt: "2026-12-26T15:00:00.000Z",
      },
    ], today)).toMatchObject({
      label: "RECUSADO",
      tone: "refused",
      reason: "Horário indisponível",
    });
  });
});
