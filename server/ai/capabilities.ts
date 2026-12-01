/**
 * Capability registry: the extension point for connecting Nalimat AI to
 * NALIMAT products (Invoicy, Studata and future products) later.
 *
 * A capability is an action the assistant may call as a tool, such as
 * "look up my invoice status". None exist yet, and the public website chatbot
 * must not get any that touch private data: product capabilities belong in
 * the authenticated product apps, where `ChatContext.user` identifies who is
 * asking and `requiresAuth` capabilities are filtered in only for them.
 *
 * To add one: implement `Capability`, register it below, pass
 * `availableCapabilities(context)` to the provider as tools, and run the
 * provider's tool-call loop (server/ai/providers/anthropic.ts). Until a real
 * integration exists, the assistant states that it cannot perform actions
 * (see instructions.ts).
 */

/** Who is chatting. The public website has no signed-in user. */
export type ChatContext = {
  surface: "website" | "invoicy" | "studata";
  user: { id: string; product: string } | null;
};

export type Capability<Input = unknown, Output = unknown> = {
  name: string;
  /** Shown to the model: what the capability does and when to use it. */
  description: string;
  /** JSON Schema for the input the model must provide. */
  inputSchema: Record<string, unknown>;
  /** Capabilities that read or change a customer's data require a signed-in user. */
  requiresAuth: boolean;
  surfaces: ChatContext["surface"][];
  run(input: Input, context: ChatContext): Promise<Output>;
};

const registry: Capability[] = [];

/** Capabilities the current conversation may use. Empty on the public website. */
export function availableCapabilities(context: ChatContext): Capability[] {
  return registry.filter((c) => c.surfaces.includes(context.surface) && (!c.requiresAuth || context.user !== null));
}

export const websiteContext: ChatContext = { surface: "website", user: null };
