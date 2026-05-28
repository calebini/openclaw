import { describe, expect, it } from "vitest";
import { resolveWhatsAppGroupListenOnly } from "./listen-only.js";

describe("WhatsApp listenOnly group resolution", () => {
  it("resolves exact root group entries", () => {
    expect(
      resolveWhatsAppGroupListenOnly({
        cfg: {
          channels: {
            whatsapp: {
              groups: {
                "123@g.us": { listenOnly: true },
              },
            },
          },
        } as never,
        groupId: "123@g.us",
      }),
    ).toBe(true);
  });

  it("allows account scoped entries to override root wildcard defaults", () => {
    const cfg = {
      channels: {
        whatsapp: {
          groups: {
            "*": { listenOnly: true },
          },
          accounts: {
            work: {
              groups: {
                "456@g.us": { listenOnly: false },
              },
            },
          },
        },
      },
    };

    expect(
      resolveWhatsAppGroupListenOnly({
        cfg: cfg as never,
        accountId: "work",
        groupId: "456@g.us",
      }),
    ).toBe(false);
    expect(
      resolveWhatsAppGroupListenOnly({
        cfg: cfg as never,
        accountId: "work",
        groupId: "789@g.us",
      }),
    ).toBe(true);
  });

  it("does not apply group listenOnly to direct chats", () => {
    expect(
      resolveWhatsAppGroupListenOnly({
        cfg: {
          channels: {
            whatsapp: {
              groups: {
                "*": { listenOnly: true },
              },
            },
          },
        } as never,
        groupId: "+15551234567",
      }),
    ).toBe(false);
  });
});
