// Every HTTP call here is a fake: fetch is replaced before each test, so
// nothing leaves the machine and no real API token is needed. The faked
// answers have the shape the Deskwoot API sends.
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Deskwoot, DeskwootError } from "../dist/index.js";

const API = "https://api.deskwoot.com/v1";
const ACCOUNT = `${API}/accounts/acc-1`;
const realFetch = globalThis.fetch;

let calls = [];
let answers = [];

/** The next answer fetch gives. */
function answer(status, body) {
  answers.push({ status, body });
}

beforeEach(() => {
  calls = [];
  answers = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      method: init.method,
      url: String(url),
      headers: init.headers,
      body: init.body === undefined ? undefined : JSON.parse(init.body),
    });
    const next = answers.shift();
    assert.ok(next, `No answer prepared for ${init.method} ${url}`);
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), { status: next.status });
  };
});

afterEach(() => {
  globalThis.fetch = realFetch;
  assert.equal(answers.length, 0, "An answer was prepared that no call asked for");
});

const client = () => new Deskwoot({ apiToken: "test-token", accountId: "acc-1" });

/** The only call: its verb, address and body, and the headers every call has. */
function assertCall(method, url, body) {
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, method);
  assert.equal(calls[0].url, url);
  assert.deepEqual(calls[0].body, body);
  assert.equal(calls[0].headers.Authorization, "Bearer test-token");
  assert.equal(calls[0].headers["Content-Type"], "application/json");
}

const conversation = { id: "conv-1", displayId: 7, status: "OPEN", inboxId: "inbox-1", contactId: "contact-1" };
const message = { id: "msg-1", conversationId: "conv-1", content: "Hello", messageType: "OUTGOING" };
const contact = { id: "contact-1", name: "Jane Doe", email: "jane@example.com" };

// Each method: what it calls, what the API answers and what comes back.
const methods = [
  {
    name: "listConversations",
    run: (c) => c.listConversations(),
    method: "GET",
    url: `${ACCOUNT}/conversations`,
    answer: { data: [conversation], meta: { page: 1, pageSize: 25 } },
    result: [conversation],
  },
  {
    name: "listConversations with every filter",
    run: (c) =>
      c.listConversations({ status: "OPEN,SNOOZED", assigneeId: "user-1", teamId: "team-1", inboxId: "inbox-1", labelId: "label-1", page: 2, pageSize: 50 }),
    method: "GET",
    url: `${ACCOUNT}/conversations?status=OPEN%2CSNOOZED&assignee_id=user-1&team_id=team-1&inbox_id=inbox-1&label_id=label-1&page=2&pageSize=50`,
    answer: { data: [], meta: { page: 2, pageSize: 50 } },
    result: [],
  },
  {
    name: "getConversation",
    run: (c) => c.getConversation("conv-1"),
    method: "GET",
    url: `${API}/conversations/conv-1`,
    answer: conversation,
    result: conversation,
  },
  {
    name: "createConversation",
    run: (c) => c.createConversation({ inboxId: "inbox-1", contactId: "contact-1", content: "Hello" }),
    method: "POST",
    url: `${ACCOUNT}/conversations`,
    body: { inboxId: "inbox-1", contactId: "contact-1", content: "Hello" },
    answer: { conversationId: "conv-1", messageId: "msg-1" },
    result: { conversationId: "conv-1", messageId: "msg-1" },
  },
  {
    name: "updateConversation",
    run: (c) => c.updateConversation("conv-1", { status: "RESOLVED", priority: null, assigneeId: null, muted: false }),
    method: "PATCH",
    url: `${API}/conversations/conv-1`,
    body: { status: "RESOLVED", priority: null, assigneeId: null, muted: false },
    answer: { ...conversation, status: "RESOLVED" },
    result: { ...conversation, status: "RESOLVED" },
  },
  {
    name: "bulkConversationAction",
    run: (c) => c.bulkConversationAction({ action: "change_status", conversationIds: ["conv-1", "conv-2"], value: "RESOLVED" }),
    method: "POST",
    url: `${ACCOUNT}/conversations/bulk`,
    body: { action: "change_status", conversationIds: ["conv-1", "conv-2"], value: "RESOLVED" },
    answer: { success: true, affected: 2, failed: [] },
    result: { success: true, affected: 2, failed: [] },
  },
  {
    name: "listMessages",
    run: (c) => c.listMessages("conv-1"),
    method: "GET",
    url: `${API}/conversations/conv-1/messages`,
    answer: [message],
    result: [message],
  },
  {
    name: "sendMessage",
    run: (c) => c.sendMessage("conv-1", { content: "Hello", contentType: "HTML", private: true, cc: ["cc@example.com"], bcc: ["bcc@example.com"] }),
    method: "POST",
    url: `${API}/conversations/conv-1/messages`,
    body: { content: "Hello", contentType: "HTML", private: true, cc: ["cc@example.com"], bcc: ["bcc@example.com"] },
    status: 201,
    answer: message,
    result: message,
  },
  {
    name: "listContacts",
    run: (c) => c.listContacts(),
    method: "GET",
    url: `${ACCOUNT}/contacts`,
    answer: { contacts: [contact], total: 1, page: 1, pageSize: 25 },
    result: [contact],
  },
  {
    name: "listContacts with every filter",
    run: (c) => c.listContacts({ search: "jane@example.com", segment: "has-email", page: 2, pageSize: 50 }),
    method: "GET",
    url: `${ACCOUNT}/contacts?search=jane%40example.com&segment=has-email&page=2&pageSize=50`,
    answer: { contacts: [], total: 1, page: 2, pageSize: 50 },
    result: [],
  },
  {
    name: "getContact",
    run: (c) => c.getContact("contact-1"),
    method: "GET",
    url: `${ACCOUNT}/contacts/contact-1`,
    answer: contact,
    result: contact,
  },
  {
    name: "createContact",
    run: (c) => c.createContact({ name: "Jane Doe", email: "jane@example.com", customAttributes: { plan: "enterprise" } }),
    method: "POST",
    url: `${ACCOUNT}/contacts`,
    body: { name: "Jane Doe", email: "jane@example.com", customAttributes: { plan: "enterprise" } },
    status: 201,
    answer: contact,
    result: contact,
  },
  {
    name: "updateContact",
    run: (c) => c.updateContact("contact-1", { company: "Acme Inc" }),
    method: "PATCH",
    url: `${ACCOUNT}/contacts/contact-1`,
    body: { company: "Acme Inc" },
    answer: { ...contact, company: "Acme Inc" },
    result: { ...contact, company: "Acme Inc" },
  },
  {
    name: "listInboxes",
    run: (c) => c.listInboxes(),
    method: "GET",
    url: `${ACCOUNT}/inboxes`,
    answer: [{ id: "inbox-1", name: "Website", channelType: "WEBSITE" }],
    result: [{ id: "inbox-1", name: "Website", channelType: "WEBSITE" }],
  },
  {
    name: "getInbox",
    run: (c) => c.getInbox("inbox-1"),
    method: "GET",
    url: `${ACCOUNT}/inboxes/inbox-1`,
    answer: { id: "inbox-1", name: "Website", channelType: "WEBSITE", preChatFormEnabled: false },
    result: { id: "inbox-1", name: "Website", channelType: "WEBSITE", preChatFormEnabled: false },
  },
  {
    name: "createInbox",
    run: (c) => c.createInbox({ name: "Support Email", channelType: "EMAIL", emailAddress: "support@example.com" }),
    method: "POST",
    url: `${ACCOUNT}/inboxes`,
    body: { name: "Support Email", channelType: "EMAIL", emailAddress: "support@example.com" },
    status: 201,
    answer: { id: "inbox-2", name: "Support Email", channelType: "EMAIL", forwardingAddress: "acme@forward.example" },
    result: { id: "inbox-2", name: "Support Email", channelType: "EMAIL", forwardingAddress: "acme@forward.example" },
  },
  {
    name: "listLabels",
    run: (c) => c.listLabels(),
    method: "GET",
    url: `${ACCOUNT}/labels`,
    answer: [{ id: "label-1", title: "VIP", color: "#FF5733" }],
    result: [{ id: "label-1", title: "VIP", color: "#FF5733" }],
  },
  {
    name: "addLabelToConversation",
    run: (c) => c.addLabelToConversation("conv-1", "label-1"),
    method: "POST",
    url: `${API}/conversations/conv-1/labels`,
    body: { labelId: "label-1" },
    status: 201,
    answer: { conversationId: "conv-1", labelId: "label-1" },
    result: undefined,
  },
  {
    name: "removeLabelFromConversation",
    run: (c) => c.removeLabelFromConversation("conv-1", "label-1"),
    method: "DELETE",
    url: `${API}/conversations/conv-1/labels`,
    body: { labelId: "label-1" },
    answer: { success: true },
    result: undefined,
  },
  {
    name: "listTeams",
    run: (c) => c.listTeams(),
    method: "GET",
    url: `${ACCOUNT}/teams`,
    answer: [{ id: "team-1", name: "Billing", _count: { members: 3 } }],
    result: [{ id: "team-1", name: "Billing", _count: { members: 3 } }],
  },
  {
    name: "listAgents",
    run: (c) => c.listAgents(),
    method: "GET",
    url: `${ACCOUNT}/agents`,
    answer: {
      agents: [
        {
          id: "membership-1",
          userId: "user-1",
          role: "AGENT",
          availability: "ONLINE",
          createdAt: "2026-12-01T09:00:00.000Z",
          user: { id: "user-1", name: "Sam Lee", email: "sam@example.com" },
        },
      ],
    },
    result: [
      { id: "user-1", name: "Sam Lee", email: "sam@example.com", role: "AGENT", availability: "ONLINE", createdAt: "2026-12-01T09:00:00.000Z" },
    ],
  },
  {
    name: "listCannedResponses",
    run: (c) => c.listCannedResponses(),
    method: "GET",
    url: `${ACCOUNT}/canned-responses`,
    answer: [{ id: "canned-1", shortCode: "thanks", content: "Thank you!" }],
    result: [{ id: "canned-1", shortCode: "thanks", content: "Thank you!" }],
  },
  {
    name: "listAutomationRules",
    run: (c) => c.listAutomationRules(),
    method: "GET",
    url: `${ACCOUNT}/automation-rules`,
    answer: [{ id: "rule-1", name: "Assign billing", eventName: "CONVERSATION_CREATED", active: true }],
    result: [{ id: "rule-1", name: "Assign billing", eventName: "CONVERSATION_CREATED", active: true }],
  },
  {
    name: "createAutomationRule",
    run: (c) =>
      c.createAutomationRule({
        name: "Assign billing",
        eventName: "CONVERSATION_CREATED",
        conditions: [{ attribute: "content", operator: "contains", value: "billing" }],
        actions: [{ actionName: "assign_team", actionParams: "team-1" }],
      }),
    method: "POST",
    url: `${ACCOUNT}/automation-rules`,
    body: {
      name: "Assign billing",
      eventName: "CONVERSATION_CREATED",
      conditions: [{ attribute: "content", operator: "contains", value: "billing" }],
      actions: [{ actionName: "assign_team", actionParams: "team-1" }],
    },
    status: 201,
    answer: { id: "rule-1", name: "Assign billing" },
    result: { id: "rule-1", name: "Assign billing" },
  },
  {
    name: "listWebhooks",
    run: (c) => c.listWebhooks(),
    method: "GET",
    url: `${ACCOUNT}/webhooks`,
    answer: [{ id: "hook-1", url: "https://example.com/hook", subscriptions: ["message.created"], enabled: true }],
    result: [{ id: "hook-1", url: "https://example.com/hook", subscriptions: ["message.created"], enabled: true }],
  },
];

for (const m of methods) {
  test(m.name, async () => {
    answer(m.status ?? 200, m.answer);
    const result = await m.run(client());
    assertCall(m.method, m.url, m.body);
    assert.deepEqual(result, m.result);
  });
}

test("every method of the client has a test, and none is there that an API token may not use", () => {
  const inPackage = Object.getOwnPropertyNames(Deskwoot.prototype).filter((n) => !["constructor", "request", "basePath"].includes(n));
  const tested = new Set(methods.map((m) => m.name.split(" ")[0]));
  assert.deepEqual(inPackage.sort(), [...tested].sort());
});

test("an error answer becomes a DeskwootError with status and message", async () => {
  answer(404, { error: "Conversation not found" });
  await assert.rejects(client().getConversation("invalid-id"), (err) => {
    assert.ok(err instanceof DeskwootError);
    assert.ok(err instanceof Error);
    assert.equal(err.status, 404);
    assert.equal(err.message, "Conversation not found");
    return true;
  });
});

test("an error answer without JSON still becomes a DeskwootError", async () => {
  globalThis.fetch = async () => new Response("<html>", { status: 502, statusText: "Bad Gateway" });
  await assert.rejects(client().listLabels(), (err) => {
    assert.ok(err instanceof DeskwootError);
    assert.equal(err.status, 502);
    assert.equal(err.message, "Bad Gateway");
    return true;
  });
});

test("deskwoot.com goes to api.deskwoot.com, any other address to its own /api/v1", async () => {
  const cases = [
    [undefined, "https://api.deskwoot.com/v1/accounts/acc-1/labels"],
    ["https://deskwoot.com", "https://api.deskwoot.com/v1/accounts/acc-1/labels"],
    ["https://www.deskwoot.com/", "https://api.deskwoot.com/v1/accounts/acc-1/labels"],
    ["https://support.example.com/", "https://support.example.com/api/v1/accounts/acc-1/labels"],
  ];
  for (const [baseUrl, url] of cases) {
    calls = [];
    answer(200, []);
    await new Deskwoot({ apiToken: "test-token", accountId: "acc-1", baseUrl }).listLabels();
    assertCall("GET", url, undefined);
  }
});

// The examples of the README run as they stand there.
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

/** The code under a heading of the README, without its import line. */
function example(heading) {
  const section = readme.split(`${heading}\n`)[1];
  assert.ok(section, `The README has no heading "${heading}"`);
  return section.split("```typescript\n")[1].split("```")[0].replace(/^import .*$/m, "");
}

const AsyncFunction = (async () => {}).constructor;

/** Runs the example; names are the constants it should hand back. */
function runExample(heading, scope, names = []) {
  const code = `${example(heading)}\nreturn { ${names.join(", ")} };`;
  return new AsyncFunction(...Object.keys(scope), code)(...Object.values(scope));
}

test("README: Quick Start", async () => {
  answer(200, { data: [conversation], meta: {} });
  answer(201, message);
  answer(201, contact);
  const result = await runExample("## Quick Start", { Deskwoot }, ["conversations", "contact"]);
  assert.deepEqual(result, { conversations: [conversation], contact });
  assert.deepEqual(
    calls.map((c) => [c.method, c.url]),
    [
      ["GET", `${API}/accounts/your-account-id/conversations?status=OPEN`],
      ["POST", `${API}/conversations/conv-1/messages`],
      ["POST", `${API}/accounts/your-account-id/contacts`],
    ],
  );
  assert.equal(calls[1].body.content, "Thanks for reaching out! We'll look into this.");
  assert.deepEqual(calls[2].body, { name: "Jane Doe", email: "jane@example.com", company: "Acme Inc" });
});

test("README: Authentication", async () => {
  answer(200, []);
  const result = await runExample("## Authentication", { Deskwoot }, ["client"]);
  await result.client.listLabels();
  assert.equal(calls[0].url, `${API}/accounts/your-account-id/labels`);
});

test("README: Error Handling", async () => {
  answer(404, { error: "Conversation not found" });
  const lines = [];
  await runExample("## Error Handling", { client: client(), DeskwootError, console: { log: (line) => lines.push(line) } });
  assert.deepEqual(lines, [404, "Conversation not found"]);
});

test("README: Examples", async () => {
  answer(200, { data: [conversation], meta: {} });
  assert.deepEqual(await runExample("### List conversations by inbox", { client: client() }, ["conversations"]), { conversations: [conversation] });
  answer(200, { ...conversation, status: "RESOLVED" });
  await runExample("### Resolve a conversation", { client: client() });
  answer(200, { success: true, affected: 3, failed: [] });
  await runExample("### Bulk assign conversations", { client: client() });
  answer(200, { contacts: [contact], total: 1, page: 1, pageSize: 25 });
  assert.deepEqual(await runExample("### Search contacts", { client: client() }, ["contacts"]), { contacts: [contact] });
  answer(200, []);
  assert.deepEqual(await runExample("### Webhooks", { client: client() }, ["webhooks"]), { webhooks: [] });
  assert.deepEqual(
    calls.map((c) => c.method),
    ["GET", "PATCH", "POST", "GET", "GET"],
  );
});
