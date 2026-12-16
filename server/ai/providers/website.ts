/**
 * Built-in "website" provider: answers questions about NALIMAT Technology
 * straight from the website's own content (src/content/*), with no AI service
 * and no API key. Used automatically when ANTHROPIC_API_KEY is not set, or
 * when AI_PROVIDER=website.
 *
 * It recognises the topic of a question from keywords, answers from the same
 * data the pages render (so it never disagrees with the site), and politely
 * declines anything that is not about NALIMAT or this website.
 *
 * To teach it a new question: add a topic below with its keywords and answer.
 *
 * Imports are relative (no "@/" alias) so the Vercel function bundler can
 * resolve them without the Vite config.
 */
import { site, contactDetails } from "../../../src/content/site";
import { services } from "../../../src/content/services";
import { products } from "../../../src/content/products";
import { industries } from "../../../src/content/industries";
import { about } from "../../../src/content/about";
import { reasons, processSteps } from "../../../src/content/approach";
import { technologies } from "../../../src/content/technologies";
import { roles } from "../../../src/content/careers";
import type { ChatProvider, ProviderEvent, ProviderRequest } from "../provider";

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
const service = (slug: string) => services.find((s) => s.slug === slug);
const product = (name: string) => products.find((p) => p.name.toLowerCase() === name);

function serviceAnswer(slug: string, intro: string) {
  const s = service(slug);
  if (!s) return servicesAnswer();
  return `${intro}\n\n**${s.name}**: ${s.summary}${s.includes.length ? `\n\n${list(s.includes)}` : ""}\n\nSee all our [Services](/services), or [start a project](/contact?topic=project) and tell us what you need.`;
}

function servicesAnswer() {
  return `NALIMAT Technology offers four services:\n\n${list(services.map((s) => `**${s.name}**: ${s.summary}`))}\n\nMore on the [Services](/services) page. Ready to build something? [Start a project](/contact?topic=project).`;
}

function productAnswer(name: string) {
  const p = product(name);
  if (!p) return productsAnswer();
  const available = p.status === "Available";
  return `**${p.name}** (${p.category}): ${p.tagline}\n\n${p.description}\n\n**Who it's for:** ${p.audience}\n\n**${p.featuresLabel}${available ? "" : " (planned)"}:**\n${list(p.capabilities)}\n\n**Status:** ${p.status}.${available ? "" : " It is not available to use or buy yet."}\n\nMore on the [Products](/products) page, or [ask about ${p.name}](/contact?topic=product&product=${name}).`;
}

function productsAnswer() {
  return `NALIMAT builds its own software products:\n\n${list(products.map((p) => `**${p.name}** (${p.category}): ${p.summary} *Status: ${p.status}.*`))}\n\nSee the [Products](/products) page for details.`;
}

function contactAnswer() {
  const lines = [
    contactDetails.email ? `**Email:** ${contactDetails.email}` : null,
    contactDetails.phone ? `**Phone:** ${contactDetails.phone}` : null,
    contactDetails.address ? `**Address:** ${contactDetails.address.join(", ")}` : null,
    contactDetails.hours ? `**Hours:** ${contactDetails.hours}` : null,
  ].filter(Boolean) as string[];
  return `${lines.length ? `${list(lines)}\n\n` : ""}The easiest way to reach the team is the [contact form](/contact). Choose a topic (start a project, product question, partnership, careers or general enquiry) and the team will reply.`;
}

type Topic = { keywords: string[]; answer: () => string; /** Wins ties. */ weight?: number };

const topics: Topic[] = [
  {
    keywords: ["what is nalimat", "who is nalimat", "about nalimat", "nalimat technology", "about you", "about your company", "your company", "about the company", "tell me about nalimat", "what do you do", "what does nalimat do", "nalimat", "company"],
    weight: 0,
    answer: () =>
      `**${site.name}** — *${site.tagline}*\n\n${about.story.join("\n\n")}\n\n${list(about.facts.map((f) => `**${f.label}:** ${f.value}`))}\n\nRead more on the [About](/about) page.`,
  },
  { keywords: ["service", "services", "offer", "what can you build", "what do you build", "what can you do", "solutions"], weight: 1, answer: servicesAnswer },
  { keywords: ["website", "websites", "web site", "web development", "landing page", "ecommerce", "e-commerce", "online store", "web app"], weight: 2, answer: () => serviceAnswer("website-development", "Yes, we build websites.") },
  { keywords: ["mobile", "app", "apps", "android", "ios", "iphone", "application", "applications"], weight: 2, answer: () => serviceAnswer("mobile-applications", "Yes, we build mobile applications.") },
  { keywords: ["business software", "custom software", "software", "erp", "crm", "inventory", "management system", "workflow", "tracking", "monitoring"], weight: 2, answer: () => serviceAnswer("business-software", "Yes, we build business software.") },
  { keywords: ["design", "ui", "ux", "ui/ux", "figma", "prototype", "user interface", "user experience"], weight: 2, answer: () => serviceAnswer("ui-ux-product-design", "Yes, we design digital products.") },
  { keywords: ["product", "products", "your own software"], weight: 1, answer: productsAnswer },
  { keywords: ["invoicy", "invoice", "invoices", "quotation", "quotations", "billing", "bill"], weight: 3, answer: () => productAnswer("invoicy") },
  { keywords: ["studata", "student", "students", "school", "college", "progress", "education"], weight: 3, answer: () => productAnswer("studata") },
  {
    keywords: ["who do you work with", "industries", "industry", "clients", "customers", "who is it for", "small business", "shops", "startups", "institutions", "sector"],
    weight: 1,
    answer: () => `We work with:\n\n${list(industries.map((i) => `**${i.name}**: ${i.summary}`))}\n\nMore on [Who we work with](/industries).`,
  },
  {
    keywords: ["why", "why choose", "why nalimat", "different", "better", "advantage", "trust", "benefits"],
    weight: 1,
    answer: () => `Why businesses choose NALIMAT:\n\n${list(reasons.map((r) => `**${r.title}**: ${r.body}`))}`,
  },
  {
    keywords: ["process", "how do you work", "steps", "how does it work", "workflow", "approach", "timeline", "how long"],
    weight: 1,
    answer: () => `Our process, step by step:\n\n${processSteps.map((p, i) => `${i + 1}. **${p.title}**: ${p.body}`).join("\n")}\n\nTimelines depend on the project; the team plans them with you after an [enquiry](/contact?topic=project).`,
  },
  {
    keywords: ["technology", "technologies", "tech stack", "stack", "react", "next.js", "node", "python", "flutter", "react native", "language", "languages", "framework", "database"],
    weight: 1,
    answer: () => `Technologies our team works with:\n\n${list(technologies.map((t) => `**${t.area}:** ${t.items.join(", ")}`))}`,
  },
  {
    keywords: ["price", "pricing", "cost", "costs", "how much", "charge", "fees", "budget", "quote", "rate", "rates", "affordable"],
    weight: 3,
    answer: () => `Pricing isn't published, because it depends on what you need built. We aim for affordable, scalable solutions.\n\nTell us about your project through the [contact form](/contact?topic=project) and the team will discuss scope and cost with you.`,
  },
  {
    keywords: ["start a project", "start project", "hire", "hire you", "work with you", "build my", "build me", "i need a", "i want a", "new project", "get started", "begin"],
    weight: 3,
    answer: () => `Great, we'd love to help! To start a project:\n\n1. Open the [Start a project](/contact?topic=project) form.\n2. Describe what you want to build (website, mobile app, business software or design), who it's for, the key features and any timeline.\n3. Send it, and the team will get back to you.\n\nOur services: ${services.map((s) => s.name).join(", ")}.`,
  },
  { keywords: ["contact", "email", "mail", "phone", "call", "number", "address", "office", "location", "located", "where are you", "reach", "whatsapp", "talk to"], weight: 2, answer: contactAnswer },
  {
    keywords: ["job", "jobs", "career", "careers", "hiring", "vacancy", "vacancies", "intern", "internship", "work for you", "join"],
    weight: 3,
    answer: () =>
      roles.length
        ? `Open roles:\n\n${list(roles.map((r) => `**${r.title}**: ${r.type}, ${r.location}`))}\n\nApply on the [Careers](/careers) page.`
        : `There are no open roles listed right now, but the [Careers](/careers) page accepts general applications.`,
  },
  { keywords: ["mission"], weight: 2, answer: () => `**Our mission:** ${about.mission}\n\n**Our vision:** ${about.vision}` },
  { keywords: ["vision", "goal", "goals"], weight: 2, answer: () => `**Our vision:** ${about.vision}\n\n**Our mission:** ${about.mission}` },
  {
    keywords: ["values", "culture", "principles"],
    weight: 2,
    answer: () => `Our values:\n\n${list(about.values.map((v) => `**${v.title}**: ${v.body}`))}`,
  },
  {
    keywords: ["tamil", "rooted", "meaning", "name mean", "nalimat mean"],
    weight: 2,
    answer: () => `NALIMAT's brand line is *"Rooted in Tamil. Built for Business."* ${site.description}\n\nMore on the [About](/about) page.`,
  },
  { keywords: ["hi", "hello", "hey", "vanakkam", "good morning", "good afternoon", "good evening", "hai"], weight: -1, answer: () => greeting() },
  { keywords: ["thanks", "thank you", "thank", "great", "ok", "okay", "nice", "cool"], weight: -2, answer: () => "You're welcome! Is there anything else you'd like to know about NALIMAT?" },
];

/** "Can you build X?": yes, with the matching service, and how to start. */
function buildAnswer(q: string) {
  const slug = /\b(app|apps|android|ios|mobile)\b/.test(q)
    ? "mobile-applications"
    : /\b(website|site|web|store|ecommerce)\b/.test(q)
      ? "website-development"
      : /\b(design|ui|ux)\b/.test(q)
        ? "ui-ux-product-design"
        : "business-software";
  const s = service(slug);
  return `Yes, we can build that! It fits our **${s?.name ?? "services"}** service${s ? `: ${s.summary}` : "."}\n\nTo get started, open the [Start a project](/contact?topic=project) form and describe what you want to build, who it's for, the key features and any timeline. The team will get back to you.`;
}

const SUGGESTIONS = `You can ask me things like:\n\n- What is NALIMAT?\n- What services do you offer?\n- Tell me about Invoicy\n- How does your process work?\n- How do I start a project?\n- How can I contact you?`;

function greeting() {
  return `Hello! I'm Nali, Nalimat's AI assistant, here to answer your questions about **${site.name}**.\n\n${SUGGESTIONS}`;
}

const OFF_TOPIC = `Sorry, I can only answer questions about **NALIMAT Technology** and this website: our services, products, process and how to contact us.\n\n${SUGGESTIONS}\n\nFor anything else, please use the [contact form](/contact).`;

const normalise = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9/.\s-]/g, " ").replace(/\s+/g, " ").trim()} `;

/**
 * Requests that are clearly not about NALIMAT (coding help, homework, news,
 * general knowledge...). Declined even if they mention a word like "python".
 */
const OFF_TOPIC_MARKERS = [
  "write me", "write a", "code for", "function to", "fix my code", "debug", "homework", "assignment", "essay", "poem", "story",
  "translate", "weather", "news", "cricket", "football", "match", "movie", "song", "recipe", "joke", "capital of", "who won",
  "president", "prime minister", "solve", "calculate", "explain how", "what is the meaning of life", "chatgpt", "stock",
];

/** Questions asking NALIMAT to build something ("can you build a ... app") are project enquiries. */
const BUILD_REQUEST = /\b(can|could|will|do) you (build|make|create|develop|design)\b|\b(i|we) (want|need)\b.*\b(app|website|software|system|site)\b/;

const IDENTITY = "I'm Nali, Nalimat's AI assistant.";

/** Questions about the assistant itself ("what's your name", "who are you"). Matched after `normalise`. */
const IDENTITY_QUESTION =
  /\b(what( is|s| s)? your name(?! mean)|your name(?! mean)|who (are|r) (you|u)|what are you called|what (should|can|do) i call you|(who|what)( is| s|s) nali|are you (nali|human|real|an? (ai|bot|chatbot|robot|human|person|real person)))\b/;

/** Picks the best-matching topic: longer keyword matches count more, weight breaks ties. */
function bestTopic(q: string): Topic | undefined {
  let best: { topic: Topic; score: number } | null = null;
  for (const topic of topics) {
    let score = 0;
    for (const k of topic.keywords) if (q.includes(` ${k} `)) score += k.split(" ").length * 2 + k.length / 20;
    if (score === 0) continue;
    score += (topic.weight ?? 0) * 0.5;
    if (!best || score > best.score) best = { topic, score };
  }
  return best?.topic;
}

/** The answer to one question: who Nali is, a project enquiry, the best topic, or a polite decline. */
export function answerFor(question: string): string {
  const q = normalise(question);
  if (OFF_TOPIC_MARKERS.some((m) => q.includes(` ${m} `) || q.includes(` ${m}`)) && !q.includes(" nalimat ")) return OFF_TOPIC;
  if (IDENTITY_QUESTION.test(q)) {
    // Answer anything else asked in the same message too ("what's your name and what do you build?").
    const rest = q.replace(IDENTITY_QUESTION, " ");
    const topic = bestTopic(rest);
    if (BUILD_REQUEST.test(rest)) return `${IDENTITY}\n\n${buildAnswer(rest)}`;
    return topic && (topic.weight ?? 0) >= 0 ? `${IDENTITY}\n\n${topic.answer()}` : IDENTITY;
  }
  if (BUILD_REQUEST.test(q)) return buildAnswer(q);
  return bestTopic(q)?.answer() ?? OFF_TOPIC;
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      resolve();
    });
  });

export function createWebsiteProvider(): ChatProvider {
  return {
    name: "website",
    async *stream({ messages, signal }: ProviderRequest): AsyncIterable<ProviderEvent> {
      const question = messages[messages.length - 1]?.content ?? "";
      const answer = answerFor(question);
      // Stream a few words at a time so it types out like the AI version.
      const parts = answer.match(/\S+\s*/g) ?? [answer];
      for (let i = 0; i < parts.length; i += 3) {
        if (signal.aborted) return;
        yield { type: "text", text: parts.slice(i, i + 3).join("") };
        await sleep(18, signal);
      }
      yield { type: "end", reason: "complete" };
    },
  };
}
