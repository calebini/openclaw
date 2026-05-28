import { DEFAULT_ACCOUNT_ID, resolveAccountEntry } from "openclaw/plugin-sdk/account-core";
import type { OpenClawConfig } from "openclaw/plugin-sdk/config-contracts";
import { redactIdentifier } from "openclaw/plugin-sdk/logging-core";

type WhatsAppGroupListenOnlyEntry = {
  listenOnly?: unknown;
};

type WhatsAppGroupConfigMap = Record<string, WhatsAppGroupListenOnlyEntry | undefined>;

function readGroupMap(value: unknown): WhatsAppGroupConfigMap | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  return value as WhatsAppGroupConfigMap;
}

function readGroups(value: unknown): WhatsAppGroupConfigMap | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  return readGroupMap((value as { groups?: unknown }).groups);
}

function readListenOnly(groups: WhatsAppGroupConfigMap | undefined, groupId: string) {
  const exact = groups?.[groupId]?.listenOnly;
  if (typeof exact === "boolean") {
    return exact;
  }
  const wildcard = groups?.["*"]?.listenOnly;
  return typeof wildcard === "boolean" ? wildcard : undefined;
}

export function normalizeWhatsAppListenOnlyGroupId(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.replace(/^whatsapp:/i, "").trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.endsWith("@g.us") ? trimmed : null;
}

export function resolveWhatsAppGroupListenOnly(params: {
  cfg: OpenClawConfig;
  groupId?: string | null;
  accountId?: string | null;
}): boolean {
  const groupId = normalizeWhatsAppListenOnlyGroupId(params.groupId);
  if (!groupId) {
    return false;
  }

  const whatsapp = params.cfg.channels?.whatsapp;
  if (!whatsapp || typeof whatsapp !== "object" || Array.isArray(whatsapp)) {
    return false;
  }

  const accountId = params.accountId?.trim() || whatsapp.defaultAccount || DEFAULT_ACCOUNT_ID;
  const accounts = whatsapp.accounts as Record<string, unknown> | undefined;
  const scoped = resolveAccountEntry(accounts, accountId);
  const scopedValue = readListenOnly(readGroups(scoped), groupId);
  if (typeof scopedValue === "boolean") {
    return scopedValue;
  }

  if (accountId !== DEFAULT_ACCOUNT_ID) {
    const defaultValue = readListenOnly(
      readGroups(resolveAccountEntry(accounts, DEFAULT_ACCOUNT_ID)),
      groupId,
    );
    if (typeof defaultValue === "boolean") {
      return defaultValue;
    }
  }

  return readListenOnly(readGroups(whatsapp), groupId) === true;
}

export function assertWhatsAppGroupEgressAllowed(params: {
  cfg: OpenClawConfig;
  to: string;
  accountId?: string | null;
  action: "message" | "poll" | "reaction";
}): void {
  const groupId = normalizeWhatsAppListenOnlyGroupId(params.to);
  if (
    !groupId ||
    !resolveWhatsAppGroupListenOnly({
      cfg: params.cfg,
      groupId,
      accountId: params.accountId,
    })
  ) {
    return;
  }

  throw new Error(
    `WhatsApp ${params.action} blocked: group ${redactIdentifier(groupId)} is configured listenOnly`,
  );
}
