/** Subset of the Cloud API webhook payload we actually consume. */
export interface WebhookPayload {
  object?: string;
  entry?: WebhookEntry[];
}

export interface WebhookEntry {
  id?: string;
  changes?: WebhookChange[];
}

export interface WebhookChange {
  field?: string;
  value?: WebhookValue;
}

export interface WebhookValue {
  messaging_product?: string;
  metadata?: { display_phone_number?: string; phone_number_id?: string };
  contacts?: { wa_id?: string; profile?: { name?: string } }[];
  messages?: RawInboundMessage[];
  statuses?: RawStatus[];
}

export interface RawInboundMessage {
  id?: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  interactive?: {
    type?: string;
    button_reply?: { id?: string; title?: string };
    list_reply?: { id?: string; title?: string; description?: string };
  };
  button?: { payload?: string; text?: string };
  image?: { id?: string; mime_type?: string; caption?: string };
  audio?: { id?: string; mime_type?: string };
  document?: { id?: string; filename?: string };
  location?: { latitude?: number; longitude?: number; name?: string; address?: string };
  errors?: { code?: number; title?: string }[];
}

export interface RawStatus {
  id?: string;
  status?: string;
  recipient_id?: string;
  timestamp?: string;
  errors?: { code?: number; title?: string; message?: string }[];
}

/** Normalised inbound message the engine works with. */
export type InboundKind = "text" | "selection" | "media" | "location" | "unsupported";

export interface InboundMessage {
  waMessageId: string;
  from: string;
  phoneNumberId: string;
  profileName?: string;
  timestamp: Date;
  kind: InboundKind;
  /** Free text, or the title of the tapped button/row. */
  text: string;
  /** Payload id of a tapped button or list row, if any. */
  selectionId?: string;
  raw: RawInboundMessage;
}

export interface DeliveryStatus {
  waMessageId: string;
  status: string;
  recipientId?: string;
  errors?: { code?: number; title?: string; message?: string }[];
}

/** Outbound message spec produced by flows; rendered by the client. */
export type OutboundMessage =
  | { kind: "text"; body: string }
  | { kind: "buttons"; body: string; header?: string; footer?: string; buttons: OutboundButton[] }
  | {
      kind: "list";
      body: string;
      header?: string;
      footer?: string;
      buttonLabel: string;
      sections: OutboundSection[];
    };

export interface OutboundButton {
  id: string;
  title: string;
}

export interface OutboundSection {
  title?: string;
  rows: { id: string; title: string; description?: string }[];
}
