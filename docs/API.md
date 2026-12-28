# Deskwoot REST API Reference

Full documentation: [deskwoot.com/docs/api](https://deskwoot.com/docs/api)

## Base URL

```
https://api.deskwoot.com/v1
```

## Authentication

Bearer token authentication. The REST API is part of the Enterprise plan, and the free trial includes it. Generate tokens in **Settings > API Tokens**.

```
Authorization: Bearer dw_your_api_token_here
```

A token acts as the member who created it: it has that member's permissions and sees the conversations that member sees.

### Scopes

| Scope | Description |
|-------|-------------|
| `read` | Read access to all resources |
| `write` | Write access to all resources, except `inbound:ingest` |
| `contacts:read` | Read contacts only |
| `contacts:write` | Create and update contacts |
| `conversations:read` | Read conversations and messages |
| `conversations:write` | Create and update conversations, send messages |
| `help_center:read` | Read portals, articles and categories |
| `help_center:write` | Create and update portals, articles and categories |
| `fynn:read` | Read the setup of Fynn, the AI bot |
| `fynn:write` | Set up Fynn |
| `deployments:read` | Read the latest deploys your CI reported |
| `deployments:write` | Report a deploy from your CI |
| `inbound:ingest` | Send incoming customer messages into a REST API inbox |

## Rate Limits

Every token has a request budget per minute, and all tokens of a workspace together have one too. Past it the answer is `429` with a `Retry-After` header in seconds. Messages to customers also have a daily limit.

---

## Conversations

### List conversations

```
GET /v1/accounts/{accountId}/conversations
```

Query parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | `OPEN`, `PENDING`, `RESOLVED`, `SNOOZED`, comma separated, or `ALL` (default: `OPEN,PENDING`) |
| `assignee_id` | string | Filter by assigned agent |
| `team_id` | string | Filter by team |
| `inbox_id` | string | Filter by inbox |
| `label_id` | string | Filter by label |
| `page` | number | Page number (default: 1) |
| `pageSize` | number | Items per page (default: 25, max: 100) |

### Get conversation

```
GET /v1/conversations/{conversationId}
```

### Create conversation

```
POST /v1/accounts/{accountId}/conversations
```

```json
{
  "inboxId": "inbox-id",
  "contactId": "contact-id",
  "content": "Initial message content"
}
```

The answer holds `conversationId` and `messageId`. Set the status, agent or team with "Update conversation".

### Update conversation

```
PATCH /v1/conversations/{conversationId}
```

```json
{
  "status": "RESOLVED",
  "priority": "HIGH",
  "assigneeId": "agent-id",
  "teamId": "team-id",
  "muted": false
}
```

### Bulk actions

```
POST /v1/accounts/{accountId}/conversations/bulk
```

```json
{
  "action": "change_status",
  "conversationIds": ["conv-1", "conv-2"],
  "value": "RESOLVED"
}
```

At most 500 conversations per request.

Actions: `change_status`, `set_ticket_status`, `set_category`, `assign_agent`, `assign_team`, `change_priority`, `add_label`, `mute`, `unmute`, `mark_unread`, `snooze`

Delete conversations in the dashboard.

---

## Messages

### List messages

```
GET /v1/conversations/{conversationId}/messages
```

### Send message

```
POST /v1/conversations/{conversationId}/messages
```

```json
{
  "content": "Your message here",
  "contentType": "TEXT",
  "private": false,
  "cc": ["cc@example.com"],
  "bcc": ["bcc@example.com"]
}
```

`contentType` is `TEXT` or `HTML`. With `private` set to `true`, only your team sees the message.

### Upload attachment

```
POST /v1/conversations/{conversationId}/attachments
```

Multipart form data. Repeat the field `file` to send up to 10 files with one message, 10 MB per file and 20 MB in total. Supported: images, videos, audio, documents.

### Manage labels

```
POST /v1/conversations/{conversationId}/labels
DELETE /v1/conversations/{conversationId}/labels
```

```json
{ "labelId": "label-id" }
```

---

## Contacts

### List contacts

```
GET /v1/accounts/{accountId}/contacts
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `search` | string | Search by name, email, phone |
| `segment` | string | `active-7d`, `active-30d`, `no-email`, `has-email`, `has-phone`, `new` |
| `page` | number | Page number (default: 1) |
| `pageSize` | number | Items per page (default: 25, max: 100) |

### Create contact

```
POST /v1/accounts/{accountId}/contacts
```

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1234567890",
  "company": "Acme Inc",
  "city": "New York",
  "customAttributes": { "plan": "enterprise" }
}
```

A contact needs a name or an email.

### Update contact

```
PATCH /v1/accounts/{accountId}/contacts/{contactId}
```

Delete and merge contacts in the dashboard.

---

## Inboxes

### List inboxes

```
GET /v1/accounts/{accountId}/inboxes
```

### Create inbox

```
POST /v1/accounts/{accountId}/inboxes
```

```json
{
  "name": "Support Email",
  "channelType": "EMAIL",
  "emailAddress": "support@example.com"
}
```

Channel types: `EMAIL`, `WEBSITE` (live chat)

Set up other channels, change and delete inboxes in the dashboard.

---

## Labels

```
GET /v1/accounts/{accountId}/labels
```

Create, change and delete labels in the dashboard.

---

## Teams

```
GET /v1/accounts/{accountId}/teams
```

Create, change and delete teams and their members in the dashboard.

---

## Agents

```
GET /v1/accounts/{accountId}/agents
```

Invite, change and remove agents in the dashboard.

---

## Canned Responses

```
GET /v1/accounts/{accountId}/canned-responses
```

Create, change and delete canned responses in the dashboard.

---

## Automation Rules

```
GET    /v1/accounts/{accountId}/automation-rules
POST   /v1/accounts/{accountId}/automation-rules
```

```json
{
  "name": "Assign billing conversations",
  "eventName": "CONVERSATION_CREATED",
  "conditions": [{ "attribute": "content", "operator": "contains", "value": "billing" }],
  "actions": [{ "actionName": "assign_team", "actionParams": "billing-team-id" }]
}
```

Change and delete automation rules in the dashboard.

---

## Webhooks

```
GET    /v1/accounts/{accountId}/webhooks
```

The list needs the token of an administrator. Webhooks are created, changed and deleted in the dashboard under **Settings > Webhooks**, not with an API token. The secret is shown once, right after you create the webhook.

Webhook payloads include `X-Deskwoot-Signature` header (HMAC-SHA256).

---

## Bots & AI

```
GET    /v1/accounts/{accountId}/fynn/settings
PATCH  /v1/accounts/{accountId}/bots/{botId}
```

```json
{ "replyLength": "SHORT", "botTone": "casual" }
```

The first call reads Fynn's settings, the second changes them. Create, test and delete bots in the dashboard.

### Training Sources

```
GET    /v1/accounts/{accountId}/training-sources
POST   /v1/accounts/{accountId}/training-sources
PATCH  /v1/accounts/{accountId}/training-sources/{sourceId}
DELETE /v1/accounts/{accountId}/training-sources/{sourceId}
```

---

## Help Center (Public)

No authentication required:

```
GET /v1/public/portals/{portalSlug}
GET /v1/public/portals/{portalSlug}/articles
GET /v1/public/portals/{portalSlug}/articles/{articleSlug}
```

---

## Account

See and change account settings, billing and audit logs in the dashboard.

---

## HTTP Status Codes

| Code | Description |
|------|-------------|
| `200` | Success |
| `201` | Resource created |
| `400` | Invalid parameters |
| `401` | Missing or invalid token |
| `402` | No AI conversations left for a message to a customer |
| `403` | Missing scope or permission, or not in your plan |
| `404` | Resource not found |
| `409` | Duplicate resource or conflict |
| `429` | Rate limit exceeded |
| `500` | Server error |

---

## Support

- Email: hello@deskwoot.com
- Live Chat: [deskwoot.com](https://deskwoot.com)
- Docs: [deskwoot.com/docs/api](https://deskwoot.com/docs/api)
