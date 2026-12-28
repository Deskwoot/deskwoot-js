export interface DeskwootConfig {
  apiToken: string;
  accountId: string;
  baseUrl?: string;
}

// Conversations
export type ConversationStatus = "OPEN" | "PENDING" | "RESOLVED" | "SNOOZED" | "SPAM";
export type ConversationPriority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export interface Conversation {
  id: string;
  displayId: number;
  accountId: string;
  inboxId: string | null;
  contactId: string | null;
  assigneeId?: string | null;
  teamId?: string | null;
  status: ConversationStatus;
  priority?: ConversationPriority | null;
  subject?: string | null;
  muted: boolean;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  contact?: Contact | null;
  /** The list holds only the latest message, getConversation the messages of the conversation. */
  messages?: Message[];
  /** In the list only id, title and color. */
  labels?: Array<Pick<Label, "id" | "title" | "color"> & Partial<Label>>;
}

export interface ConversationFilters {
  /** One status, several separated by commas ("OPEN,SNOOZED") or "ALL". Without it: open and pending. */
  status?: ConversationStatus | `${ConversationStatus},${string}` | "ALL";
  assigneeId?: string;
  teamId?: string;
  inboxId?: string;
  labelId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreatedConversation {
  conversationId: string;
  messageId: string;
}

export interface BulkAction {
  action:
    | "change_status"
    | "set_ticket_status"
    | "set_category"
    | "assign_agent"
    | "assign_team"
    | "change_priority"
    | "add_label"
    | "mute"
    | "unmute"
    | "mark_unread"
    | "snooze";
  /** At most 500. */
  conversationIds: string[];
  /** The status, priority or id to set. null or left out takes the agent, team, priority or category away. */
  value?: string | null;
}

export interface BulkActionResult {
  success: boolean;
  /** How many conversations changed. */
  affected: number;
  /** The ids that could not be changed. */
  failed: string[];
  skipped?: string[];
  required?: string[];
  reserved?: string[];
}

// Messages
export interface Message {
  id: string;
  conversationId: string;
  content: string | null;
  messageType: "INCOMING" | "OUTGOING" | "ACTIVITY" | "TEMPLATE";
  contentType: "TEXT" | "HTML" | "INPUT_TEXT" | "INPUT_EMAIL" | "INPUT_SELECT" | "CARDS" | "FORM" | "ARTICLE";
  private: boolean;
  status?: "SENT" | "DELIVERED" | "READ" | "FAILED" | "PENDING";
  sourceId?: string | null;
  createdAt: string;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  fileUrl: string;
  fileName: string | null;
  fileSize: number | null;
  contentType: string | null;
  fileType: "IMAGE" | "AUDIO" | "VIDEO" | "FILE" | "LOCATION" | "CONTACT";
}

// Contacts
/** listContacts answers with a shorter contact, getContact with every field. */
export interface Contact {
  id: string;
  accountId?: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  location?: string | null;
  city?: string | null;
  country?: string | null;
  description?: string | null;
  identifier?: string | null;
  externalId?: string | null;
  customAttributes?: Record<string, unknown> | null;
  lastActivityAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ContactFilters {
  search?: string;
  segment?: "active-7d" | "active-30d" | "no-email" | "has-email" | "has-phone" | "new";
  page?: number;
  pageSize?: number;
}

// Inboxes
export type ChannelType =
  | "WEBSITE"
  | "EMAIL"
  | "TELEGRAM"
  | "WHATSAPP"
  | "WHATSAPP_TWILIO"
  | "TWITTER"
  | "SMS"
  | "LINE"
  | "API"
  | "FACEBOOK"
  | "INSTAGRAM"
  | "MICROSOFT_TEAMS"
  | "DISCORD"
  | "TIKTOK"
  | "PHONE";

export interface Inbox {
  id: string;
  accountId: string;
  name: string;
  channelType: ChannelType;
  emailAddress?: string | null;
  /** Email inboxes: forward your mail to this address and it arrives in the inbox. */
  forwardingAddress?: string | null;
  greetingEnabled: boolean;
  greeting?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** getInbox answers with the setup of the form before a chat, listInboxes with the rest. */
export interface InboxSetup {
  id: string;
  name: string;
  channelType: ChannelType;
  updatedAt: string;
  preChatFormEnabled: boolean;
  letBotCollectPreChatFields: boolean;
  preChatFormFields: unknown;
  chatTriggers: unknown;
}

// Labels
export interface Label {
  id: string;
  accountId: string;
  title: string;
  description?: string | null;
  color: string;
  createdAt: string;
}

// Teams
export interface Team {
  id: string;
  accountId: string;
  name: string;
  description?: string | null;
  allowAutoAssign: boolean;
  _count?: { members: number };
  createdAt: string;
}

// Agents
export interface Agent {
  /** The id to use as assigneeId. */
  id: string;
  name?: string | null;
  email: string;
  role: "ADMINISTRATOR" | "AGENT";
  availability?: "ONLINE" | "AWAY" | "BUSY" | "OFFLINE" | null;
  createdAt: string;
}

// Canned Responses
export interface CannedResponse {
  id: string;
  accountId: string;
  shortCode: string;
  content: string;
  createdAt: string;
}

// Automation Rules
export type AutomationEvent =
  | "CONVERSATION_CREATED"
  | "CONVERSATION_UPDATED"
  | "MESSAGE_CREATED"
  | "TIME_ELAPSED"
  | "LINKED_ISSUE_UPDATED"
  | "FYNN_HANDED_OFF"
  | "FYNN_CHAT_CLOSED";

export interface AutomationCondition {
  attribute: string;
  operator?: string;
  value: string | number | boolean | Array<string | number | boolean>;
}

export interface AutomationAction {
  actionName: string;
  actionParams?: unknown;
}

export interface AutomationRule {
  id: string;
  accountId: string;
  name: string;
  description?: string | null;
  eventName: AutomationEvent;
  /** As stored: an imported rule can use other field names than the ones you create a rule with. */
  conditions: unknown;
  actions: unknown;
  active: boolean;
  createdAt: string;
}

// Webhooks
export interface Webhook {
  id: string;
  accountId: string;
  url: string;
  /** The events the webhook gets. */
  subscriptions: string[];
  enabled: boolean;
  createdAt: string;
}
