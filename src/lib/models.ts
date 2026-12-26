const {
  CLOUDFLARE_ACCOUNT_ID,
  CLOUDFLARE_API_TOKEN,
  OLLAMA_URL = "http://127.0.0.1:11434",
  REVIEW_MODEL = "qwen3:4b",
} = process.env;

const IS_HOSTED = Boolean(CLOUDFLARE_API_TOKEN);
const API = IS_HOSTED
  ? `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/v1`
  : `${OLLAMA_URL}/v1`;

export const REVIEWERS = IS_HOSTED
  ? ["@cf/openai/gpt-oss-20b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"]
  : [REVIEW_MODEL];
export const TRANSLATOR = IS_HOSTED
  ? "@cf/ibm-granite/granite-4.0-h-micro"
  : REVIEW_MODEL;

export class ModelError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Model: HTTP ${status}`);
    this.status = status;
  }
}

export async function askModel({
  model,
  instructions,
  content,
  schema,
  maxTokens,
  timeoutMs,
}: {
  model: string;
  instructions: string;
  content: object;
  schema: object;
  maxTokens: number;
  timeoutMs: number;
}) {
  const response = await fetch(`${API}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${CLOUDFLARE_API_TOKEN ?? "local"}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: maxTokens,
      reasoning_effort: IS_HOSTED ? "low" : "none",
      response_format: {
        type: "json_schema",
        json_schema: { name: "answer", strict: true, schema },
      },
      messages: [
        { role: "system", content: instructions },
        {
          role: "user",
          content: JSON.stringify(content) + (IS_HOSTED ? "" : " /no_think"),
        },
      ],
    }),
  });
  if (!response.ok) throw new ModelError(response.status);
  const { choices } = await response.json();
  return JSON.parse(choices[0].message.content);
}
