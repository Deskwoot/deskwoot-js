# deskwoot-js

Official JavaScript/TypeScript client for the [Deskwoot](https://deskwoot.com) API.

**Deskwoot** is an AI customer support platform with one shared inbox for 13 channels: live chat, email, WhatsApp, Telegram, LINE, SMS, X, Microsoft Teams, Discord, Facebook Messenger, Instagram, phone through 3CX, and a REST API for your own channels (Enterprise plan). It also has an AI chatbot, AI copilot, help center, automation engine, and integrations with Shopify, Stripe, WooCommerce, and more. AI is included in the paid plans, and you don't need an API key from an AI provider. This package is the API client for building custom integrations on top of Deskwoot.

> Not sure what Deskwoot is? Check out [deskwoot.com](https://deskwoot.com) to see the full platform.

## Install

```bash
npm install deskwoot
```

## Quick Start

```typescript
import { Deskwoot } from "deskwoot";

const client = new Deskwoot({
  apiToken: "your-api-token",
  accountId: "your-account-id",
});

// List open conversations
const conversations = await client.listConversations({ status: "OPEN" });

// Send a message
await client.sendMessage(conversations[0].id, {
  content: "Thanks for reaching out! We'll look into this.",
});

// Create a contact
const contact = await client.createContact({
  name: "Jane Doe",
  email: "jane@example.com",
  company: "Acme Inc",
});
```

## API Coverage

| Resource | Methods |
|----------|---------|
| Conversations | list, get, create, update, bulk actions |
| Messages | list, send (text/html, private notes, cc/bcc) |
| Contacts | list, get, create, update (delete and merge them in the dashboard) |
| Inboxes | list, get, create for email and live chat (set up other channels, change and delete inboxes in the dashboard) |
| Labels | list, add/remove from conversations (create, change and delete them in the dashboard) |
| Teams | list (create, change and delete them and their members in the dashboard) |
| Agents | list (invite, change and remove them in the dashboard) |
| Canned Responses | list (create, change and delete them in the dashboard) |
| Automation Rules | list, create (change and delete them in the dashboard) |
| Webhooks | list, only with an administrator's token (create, change and delete them in the dashboard) |

## Authentication

The REST API is part of the Enterprise plan, and the free trial includes it. Generate an API token in your Deskwoot dashboard under **Settings > API Tokens**.

```typescript
const client = new Deskwoot({
  apiToken: "your-api-token",
  accountId: "your-account-id",
  baseUrl: "https://deskwoot.com", // optional, defaults to https://deskwoot.com
});
```

## Error Handling

```typescript
import { Deskwoot, DeskwootError } from "deskwoot";

try {
  await client.getConversation("invalid-id");
} catch (err) {
  if (err instanceof DeskwootError) {
    console.log(err.status); // 404
    console.log(err.message); // "Conversation not found"
  }
}
```

## Examples

### List conversations by inbox

```typescript
const conversations = await client.listConversations({
  inboxId: "inbox-id",
  status: "OPEN",
  page: 1,
  pageSize: 25,
});
```

### Resolve a conversation

```typescript
await client.updateConversation("conversation-id", {
  status: "RESOLVED",
});
```

### Bulk assign conversations

```typescript
await client.bulkConversationAction({
  action: "assign_agent",
  conversationIds: ["conv-1", "conv-2", "conv-3"],
  value: "agent-id",
});
```

### Search contacts

```typescript
const contacts = await client.listContacts({
  search: "jane@example.com",
});
```

### Webhooks

Create, change and delete webhooks in your Deskwoot dashboard under **Settings > Webhooks**. The webhook's secret is shown once, right after you create it, so copy it then. An administrator's API token can list the webhooks of your workspace:

```typescript
const webhooks = await client.listWebhooks();
```

## Links

- [Deskwoot Platform](https://deskwoot.com)
- [API Documentation](https://deskwoot.com/docs/api)
- [Sign up free](https://deskwoot.com/signup)

## License

MIT
