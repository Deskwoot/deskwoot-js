import type {
  DeskwootConfig,
  Conversation,
  ConversationFilters,
  ConversationPriority,
  ConversationStatus,
  CreatedConversation,
  BulkAction,
  BulkActionResult,
  Message,
  Contact,
  ContactFilters,
  Inbox,
  InboxSetup,
  Label,
  Team,
  CannedResponse,
  Agent,
  AutomationAction,
  AutomationCondition,
  AutomationEvent,
  AutomationRule,
  Webhook,
} from "./types";

export class Deskwoot {
  private apiToken: string;
  private accountId: string;
  private apiRoot: string;

  constructor(config: DeskwootConfig) {
    this.apiToken = config.apiToken;
    this.accountId = config.accountId;
    const baseUrl = (config.baseUrl || "https://deskwoot.com").replace(/\/+$/, "");
    // deskwoot.com serves the REST API at its own host; any other Deskwoot at <baseUrl>/api/v1.
    this.apiRoot = /^https?:\/\/(www\.)?deskwoot\.com$/i.test(baseUrl) ? "https://api.deskwoot.com/v1" : `${baseUrl}/api/v1`;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${this.apiRoot}${path}`;
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiToken}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const error = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new DeskwootError(res.status, error?.error || res.statusText);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  private get basePath() {
    return `/accounts/${this.accountId}`;
  }

  // =========================================================================
  // Conversations
  // =========================================================================

  async listConversations(filters?: ConversationFilters): Promise<Conversation[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.set("status", filters.status);
    if (filters?.assigneeId) params.set("assignee_id", filters.assigneeId);
    if (filters?.teamId) params.set("team_id", filters.teamId);
    if (filters?.inboxId) params.set("inbox_id", filters.inboxId);
    if (filters?.labelId) params.set("label_id", filters.labelId);
    if (filters?.page) params.set("page", String(filters.page));
    if (filters?.pageSize) params.set("pageSize", String(filters.pageSize));
    const qs = params.toString();
    const res = await this.request<{ data: Conversation[] }>("GET", `${this.basePath}/conversations${qs ? `?${qs}` : ""}`);
    return res.data;
  }

  async getConversation(conversationId: string): Promise<Conversation> {
    return this.request("GET", `/conversations/${conversationId}`);
  }

  // Set the status, agent or team afterwards with updateConversation.
  async createConversation(data: {
    inboxId: string;
    contactId: string;
    content: string;
  }): Promise<CreatedConversation> {
    return this.request("POST", `${this.basePath}/conversations`, data);
  }

  async updateConversation(conversationId: string, data: {
    status?: ConversationStatus;
    priority?: ConversationPriority | null;
    assigneeId?: string | null;
    teamId?: string | null;
    muted?: boolean;
  }): Promise<Conversation> {
    return this.request("PATCH", `/conversations/${conversationId}`, data);
  }

  // Conversations are deleted in the dashboard.
  async bulkConversationAction(action: BulkAction): Promise<BulkActionResult> {
    return this.request("POST", `${this.basePath}/conversations/bulk`, action);
  }

  // =========================================================================
  // Messages
  // =========================================================================

  async listMessages(conversationId: string): Promise<Message[]> {
    return this.request("GET", `/conversations/${conversationId}/messages`);
  }

  async sendMessage(conversationId: string, data: {
    content: string;
    messageType?: "OUTGOING";
    contentType?: "TEXT" | "HTML";
    private?: boolean;
    cc?: string[];
    bcc?: string[];
  }): Promise<Message> {
    return this.request("POST", `/conversations/${conversationId}/messages`, data);
  }

  // =========================================================================
  // Contacts
  // =========================================================================

  // Contacts are deleted and merged in the dashboard.
  async listContacts(filters?: ContactFilters): Promise<Contact[]> {
    const params = new URLSearchParams();
    if (filters?.search) params.set("search", filters.search);
    if (filters?.segment) params.set("segment", filters.segment);
    if (filters?.page) params.set("page", String(filters.page));
    if (filters?.pageSize) params.set("pageSize", String(filters.pageSize));
    const qs = params.toString();
    const res = await this.request<{ contacts: Contact[] }>("GET", `${this.basePath}/contacts${qs ? `?${qs}` : ""}`);
    return res.contacts;
  }

  async getContact(contactId: string): Promise<Contact> {
    return this.request("GET", `${this.basePath}/contacts/${contactId}`);
  }

  // A contact needs a name or an email.
  async createContact(data: {
    name?: string;
    email?: string;
    phone?: string;
    company?: string;
    city?: string;
    country?: string;
    description?: string;
    customAttributes?: Record<string, unknown>;
  }): Promise<Contact> {
    return this.request("POST", `${this.basePath}/contacts`, data);
  }

  async updateContact(contactId: string, data: Partial<{
    name: string;
    email: string;
    phone: string;
    company: string;
    location: string;
    city: string;
    country: string;
    description: string;
    customAttributes: Record<string, unknown>;
  }>): Promise<Contact> {
    return this.request("PATCH", `${this.basePath}/contacts/${contactId}`, data);
  }

  // =========================================================================
  // Inboxes
  // =========================================================================

  // Other channels are set up, and inboxes changed and deleted, in the dashboard.
  async listInboxes(): Promise<Inbox[]> {
    return this.request("GET", `${this.basePath}/inboxes`);
  }

  async getInbox(inboxId: string): Promise<InboxSetup> {
    return this.request("GET", `${this.basePath}/inboxes/${inboxId}`);
  }

  async createInbox(data: {
    name: string;
    channelType: "EMAIL" | "WEBSITE";
    emailAddress?: string;
  }): Promise<Inbox> {
    return this.request("POST", `${this.basePath}/inboxes`, data);
  }

  // =========================================================================
  // Labels
  // =========================================================================

  // Labels are created, changed and deleted in the dashboard.
  async listLabels(): Promise<Label[]> {
    return this.request("GET", `${this.basePath}/labels`);
  }

  async addLabelToConversation(conversationId: string, labelId: string): Promise<void> {
    await this.request("POST", `/conversations/${conversationId}/labels`, { labelId });
  }

  async removeLabelFromConversation(conversationId: string, labelId: string): Promise<void> {
    await this.request("DELETE", `/conversations/${conversationId}/labels`, { labelId });
  }

  // =========================================================================
  // Teams
  // =========================================================================

  // Teams and their members are changed in the dashboard.
  async listTeams(): Promise<Team[]> {
    return this.request("GET", `${this.basePath}/teams`);
  }

  // =========================================================================
  // Agents
  // =========================================================================

  // Agents are invited, changed and removed in the dashboard.
  async listAgents(): Promise<Agent[]> {
    const res = await this.request<{
      agents: Array<{
        userId: string;
        role: Agent["role"];
        availability?: Agent["availability"];
        createdAt: string;
        user: { name?: string | null; email: string };
      }>;
    }>("GET", `${this.basePath}/agents`);
    return res.agents.map((a) => ({
      id: a.userId,
      name: a.user.name,
      email: a.user.email,
      role: a.role,
      availability: a.availability,
      createdAt: a.createdAt,
    }));
  }

  // =========================================================================
  // Canned Responses
  // =========================================================================

  // Canned responses are created, changed and deleted in the dashboard.
  async listCannedResponses(): Promise<CannedResponse[]> {
    return this.request("GET", `${this.basePath}/canned-responses`);
  }

  // =========================================================================
  // Automation Rules
  // =========================================================================

  // Automation rules are changed and deleted in the dashboard.
  async listAutomationRules(): Promise<AutomationRule[]> {
    return this.request("GET", `${this.basePath}/automation-rules`);
  }

  async createAutomationRule(data: {
    name: string;
    description?: string;
    active?: boolean;
    eventName: AutomationEvent;
    conditions: AutomationCondition[];
    actions: AutomationAction[];
  }): Promise<AutomationRule> {
    return this.request("POST", `${this.basePath}/automation-rules`, data);
  }

  // =========================================================================
  // Webhooks
  // =========================================================================

  // Webhooks are created, changed and deleted in the dashboard under
  // Settings > Webhooks. The API token of an administrator can list them.
  async listWebhooks(): Promise<Webhook[]> {
    return this.request("GET", `${this.basePath}/webhooks`);
  }
}

export class DeskwootError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "DeskwootError";
    this.status = status;
  }
}
