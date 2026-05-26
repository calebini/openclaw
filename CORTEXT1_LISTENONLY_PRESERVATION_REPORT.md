# Cortext1 ListenOnly Preservation Report

## Purpose

This repo is the durable working fork for Caleb's Cortext1 OpenClaw changes. It is separate from live deployment/state directories so future OpenClaw upgrades can rebase or cherry-pick the custom listenOnly patch set without carrying staging credentials, runtime state, or generated gateway artifacts.

## Baseline

- Source lane: `/home/agent/projects/openclaw-source-lane-2026.5.12`
- Baseline branch observed there: `lane-v2026.5.12`
- Baseline commit: `d00ace239f0317b61c353c9ba6fac6f986058e2b`
- Durable repo path: `/home/agent/projects/openclaw-cortext1`
- Durable branch: `cortext1/listenonly-2026.5.12`

## Imported Patch Set

Runtime implementation:

- `extensions/whatsapp/src/listen-only.ts`
- `extensions/whatsapp/src/auto-reply/deliver-reply.ts`
- `extensions/whatsapp/src/auto-reply/monitor/inbound-dispatch.ts`
- `extensions/whatsapp/src/auto-reply/monitor/on-message.ts`
- `extensions/whatsapp/src/auto-reply/monitor/process-message.ts`
- `extensions/whatsapp/src/send.ts`

Tests and schema/config contract:

- `extensions/whatsapp/src/listen-only.test.ts`
- `extensions/whatsapp/src/auto-reply/monitor/inbound-dispatch.test.ts`
- `extensions/whatsapp/src/auto-reply/monitor/process-message.test.ts`
- `extensions/whatsapp/src/send.test.ts`
- `src/config/types.whatsapp.ts`
- `src/config/zod-schema.providers-whatsapp.ts`
- `src/config/zod-schema.providers-whatsapp.test.ts`
- `src/config/bundled-channel-config-metadata.generated.ts`

## Behavior Preserved

- Adds `channels.whatsapp.groups.<groupId>.listenOnly` as a WhatsApp group config key.
- Resolves listenOnly settings from account-scoped group config, default account config, root group config, and wildcard group entries.
- Suppresses WhatsApp auto-replies, ack reactions, audio preflight, typing indicators, message sends, poll sends, and reaction sends to configured listenOnly groups.
- Keeps inbound processing active so a listenOnly source can trigger a separate approved destination send, such as Parley translating into a bucket group.
- Adds a listenOnly-specific source-system prompt telling the agent not to post/react/type in the source group and to use only explicit non-source destinations when forwarding/translating.

## Deployment Separation

Do not commit live deployment material into this repo:

- `.state-*` directories
- `config/live.json`, `config/fresh-live.json`, and backups containing live tokens or group-specific staging state
- WhatsApp credentials/session files
- gateway logs, task databases, generated runtime state

Operational overlays and upgrade runbooks belong under `/home/agent/ops-core`, not in this source repo.

## Future Upgrade Procedure

1. Fetch upstream OpenClaw into `upstream`.
2. Create a new upgrade branch from the desired upstream tag/commit.
3. Cherry-pick or rebase this listenOnly patch series.
4. Run targeted WhatsApp tests and config schema tests.
5. Build or validate generated config metadata if schema files changed.
6. Deploy to staging only.
7. Apply sanitized ops overlay for Parley/listenOnly bindings.
8. Canary: source ingress, no source egress, destination egress, correct agent/session binding.
9. Promote only after the upgrade journal gates pass.

## Canary Lesson From 2026-05-26

The Parley staging canary proved listenOnly egress safety, but initially failed bucket output because the source-session effective tools lacked `message` under global `tools.profile: "coding"`. The deployment overlay must grant message tool access agent-locally, e.g. `agents.list[id=parley].tools.alsoAllow: ["message"]`, while retaining denied tools such as `exec` and `browser`.
