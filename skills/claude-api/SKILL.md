---
name: claude-api
description: Anthropic Claude API patterns for Python and TypeScript. Covers Messages API, streaming, tool use, vision, extended thinking, batches, prompt caching, and Claude Agent SDK. Use when building applications with the Claude API or Anthropic SDKs.
origin: harness
workloads: [ai]
---

# Claude API

Build applications with the Anthropic Claude API and SDKs.

## When to Activate

- Building applications that call the Claude API
- Code imports `anthropic` (Python) or `@anthropic-ai/sdk` (TypeScript)
- User asks about Claude API patterns, tool use, streaming, or vision
- Implementing agent workflows with Claude Agent SDK
- Optimizing API costs, token usage, or latency

## Model Selection

| Model | ID | Best For |
|-------|-----|----------|
| Fable 5.2 | `claude-fable-5-2` | Demanding reasoning and long-horizon agentic work; planner/orchestrator for other models — $8/$40, cache read 0.025× ($0.20), default effort `high`, 1M ctx, 128k out (2× Opus 5.6 per token). Move here when Opus 5.6 at higher effort still falls short |
| Opus 5.6 | `claude-opus-5-6` | Long-running agentic coding and knowledge work — $4/$20, cache read 0.05×, default effort **`medium`**, thinking always on, 1M ctx, 128k out; check the data-retention requirements first if your org uses zero data retention |
| Sonnet 5.6 | `claude-sonnet-5-6` | Balanced coding, most development tasks — $2/$10, cache read 0.05×, default effort `medium`, thinking always on |
| Haiku 5.5 | `claude-haiku-5-5` | High-volume, latency-sensitive: classification, extraction, routing, subagents — $0.10/$0.50 for prompts up to 100k tokens, $0.50/$2.50 above; effort supported (default `medium`) |

**Use only these four.** Earlier generations (Opus 5.5 / 5 / 4.8, Fable 5.1 / 5, Sonnet 5.5 and older, Haiku 4.5) are not used in new code. They appear in this skill only where the API names them, such as the server-side refusal-fallback targets.

Default to Opus 5.6 unless the task needs speed/cost optimization (Sonnet/Haiku). IDs from the 4.6 generation onward (`claude-opus-5-6`, `claude-sonnet-5-6`) are pinned snapshots — no date suffix exists or is needed. On Opus 5 / Sonnet 5.x / Fable 5: thinking is adaptive by default, `budget_tokens` and non-default `temperature`/`top_p`/`top_k` return 400, and assistant prefill is rejected. Handle `stop_reason: "refusal"` on Opus 5.6 / Opus 5.5 / Fable 5.2 (safety classifiers), ideally with the server-side `fallbacks` beta.

**Set `effort` explicitly and re-sweep on migration.** Opus 5.6 and Opus 5.5 default to `medium` (Opus 5 defaulted to `high`), and level names don't mean the same amount of thinking across models (re-sweep when moving 5.5 → 5.6): Opus 5.5 `medium` matches or beats Opus 5 `high` on coding/knowledge evals, and at any given level it thinks *more* per turn — most of all at `xhigh`/`max`. Reserve `xhigh`/`max` for work with a measured gain, and leave room in `max_tokens` (thinking counts toward it; 128k works for long agentic turns). **Sonnet 5.6** defaults to `medium` (Sonnet 5.5 defaulted to `high`) and its levels are calibrated differently from Sonnet 5.5 (re-sweep, don't carry the old setting). For Sonnet 5.5: `medium` for well-specified agentic coding, `high` for harder/longer work, `medium`/`low` for latency-sensitive chat. At `low`/`medium` it may stop to check in mid-task or skip verification; at every level it tends to add unrequested tests/docs.

### Opus 5.6 / Sonnet 5.6 / Opus 5.5 / Fable 5.2 / Sonnet 5.5 breaking changes

| Change | Applies to | Fix |
|--------|-----------|-----|
| Forced tool use: `tool_choice` `{"type":"any"}` / `{"type":"tool",...}` → 400 | Opus 5.6, Opus 5.5, Fable 5.2, Sonnet 5.6, Sonnet 5.5 | Keep `auto`; add `strict: true` (strict tool use) or use structured outputs; say in the prompt when a tool applies |
| `thinking: {"type":"disabled"}` or `{"type":"enabled","budget_tokens":N}` → 400 | Opus 5.6, Sonnet 5.6, Opus 5.5 (Fable already); Sonnet 5.5: `disabled` → use `between_tools` | Omit `thinking` or send `{"type":"adaptive"}`; lower `effort` where you used to disable thinking. Sonnet 5.5 only: `{"type":"between_tools"}` turns off up-front thinking (effort `high` or below; 400 at `xhigh`/`max`, and with `display`/`budget_tokens`/per-message effort). Sonnet 5.6 rejects `between_tools` too (400): use adaptive at `low` effort |
| Non-default `temperature`/`top_p`/`top_k`, assistant prefill → 400 | Opus 5.6, Sonnet 5.6, Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.x (Fable 5.2 docs: omit them) | Drop sampling params; steer via prompt/structured outputs |
| Thinking blocks bound to model + conversation | Opus 5.6, Sonnet 5.6, Opus 5.5, Fable 5.2, Sonnet 5.5 | Keep history **append-only**; change instructions/tools via mid-conversation system messages, not edits. **On Fable 5.2, Opus 5.6 and Sonnet 5.6 a failed prefix check (edited `system`, `tools`, or an earlier message) is a 400** (`The block is bound to a different conversation`). Only Fable 5.2 / Mythos 5.2 / Opus 5.6 read Fable 5.2's thinking blocks: moving onto Fable 5.2 keeps earlier reasoning (except from Opus 5.6 / Sonnet 5.6), moving off it drops it (except to Opus 5.6). Beta `thinking-binding-controls-2026-08-01` + `thinking.block_binding.prefix_mismatch_behavior: "drop_block"` drops instead of 400 and reports it in `input_transformations` |
| `computer_20251124` → 400 | Opus 5.6, Sonnet 5.6 (everywhere, Bedrock included); Opus 5.5, Sonnet 5.5, Fable 5.2 (everywhere except Bedrock, which still accepts it) | Migrate to `computer_toolset_20260801` |
| Advisor tool: a Fable 5.2 executor accepts only a Fable 5.2 / Mythos 5.2 advisor → 400 otherwise | Fable 5.2 | Set the advisor `model` to `claude-fable-5-2` in the same change (in new conversations — it edits `tools`) |
| Text between tool calls arrives as `thinking` blocks, empty at default `display: "omitted"` | Opus 5.5, Fable 5.2, Sonnet 5.5 | Select blocks by `type`, not position; set `display: "updates"` (beta `thinking-display-updates-2026-08-18`) to get readable progress notes |
| Structured outputs / strict tools: new `stop_reason: "schema_enforcement_failed"`; most non-JSON-Schema keywords (e.g. `nullable`) → 400 | Opus 5.6, Sonnet 5.6 | Check `stop_reason` before parsing; remove nonstandard keywords |

**New betas (both models):** per-message effort — a `role: "system"` message carrying `output_config.effort` (beta `mid-conversation-output-config-2026-07-01`) changes depth without a cache miss, whereas changing top-level `effort` invalidates the cache; turn-scoped system messages via `clear_at: "next_user_message"` (beta `mid-conversation-system-clear-at-2026-08-21`) for per-turn reminders; inline tool definitions in system messages (`inline-tools-2026-09-15`); compaction on demand (`compact-2026-09-04`). Minimum cacheable prompt is 512 tokens.

**Refusals:** Opus 5.5 runs biology, cybersecurity, and `reasoning_extraction` classifiers — don't prompt it to write its reasoning into the response (read `display: "summarized"` thinking instead); `fallbacks: "default"` does not retry `reasoning_extraction` declines. Fable 5.2 declines by category (`cyber`, `bio`, `frontier_llm`, `reasoning_extraction`, `general_harms`); its permitted fallback targets are Fable 5.1, Opus 5 and Opus 4.8; Opus 5.6's are Opus 5.5, Opus 5 and Opus 4.8. **Fast mode:** Opus 5.6 at $8/$40 (Google Cloud only, not the Claude API); Opus 5.5 at $8/$40 (Claude API, Google Cloud Anthropic-managed, Foundry); Fable 5.2 at $16/$80 (Claude API, Google Cloud, Foundry — not Bedrock). **Fable 5.2 prompting:** start at `high`; a "think less" line does not work at `medium`+ (lower effort); for agents add finish-the-whole-task text at `low`/`medium`; say who owns the code; do not show a token budget in the prompt; early testers had good results with it as planner and orchestrator for other models — check which model your subagents default to.

## Python SDK

### Installation

```bash
pip install anthropic
```

### Basic Message

```python
import anthropic

client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from env

message = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=1024,
    messages=[
        {"role": "user", "content": "Explain async/await in Python"}
    ]
)
# Claude 5 models may open with a thinking block — select by type, not position
print(next(b.text for b in message.content if b.type == "text"))
```

### Streaming

```python
with client.messages.stream(
    model="claude-sonnet-5-6",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Write a haiku about coding"}]
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
```

### System Prompt

```python
message = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=1024,
    system="You are a senior Python developer. Be concise.",
    messages=[{"role": "user", "content": "Review this function"}]
)
```

## TypeScript SDK

### Installation

```bash
npm install @anthropic-ai/sdk
```

### Basic Message

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

const message = await client.messages.create({
  model: "claude-sonnet-5-6",
  max_tokens: 1024,
  messages: [
    { role: "user", content: "Explain async/await in TypeScript" }
  ],
});
// Claude 5 models may open with a thinking block — select by type, not position
const text = message.content.find((b) => b.type === "text");
console.log(text?.type === "text" ? text.text : "");
```

### Streaming

```typescript
const stream = client.messages.stream({
  model: "claude-sonnet-5-6",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Write a haiku" }],
});

for await (const event of stream) {
  if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
    process.stdout.write(event.delta.text);
  }
}
```

## Tool Use

Define tools and let Claude call them:

```python
tools = [
    {
        "name": "get_weather",
        "description": "Get current weather for a location",
        "input_schema": {
            "type": "object",
            "properties": {
                "location": {"type": "string", "description": "City name"},
                "unit": {"type": "string", "enum": ["celsius", "fahrenheit"]}
            },
            "required": ["location"]
        }
    }
]

message = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=1024,
    tools=tools,
    messages=[{"role": "user", "content": "What's the weather in SF?"}]
)

# Handle tool use response
for block in message.content:
    if block.type == "tool_use":
        # Execute the tool with block.input
        result = get_weather(**block.input)
        # Send result back
        follow_up = client.messages.create(
            model="claude-sonnet-5-6",
            max_tokens=1024,
            tools=tools,
            messages=[
                {"role": "user", "content": "What's the weather in SF?"},
                {"role": "assistant", "content": message.content},
                {"role": "user", "content": [
                    {"type": "tool_result", "tool_use_id": block.id, "content": str(result)}
                ]}
            ]
        )
```

## Vision

Send images for analysis:

```python
import base64

with open("diagram.png", "rb") as f:
    image_data = base64.standard_b64encode(f.read()).decode("utf-8")

message = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": image_data}},
            {"type": "text", "text": "Describe this diagram"}
        ]
    }]
)
```

## Extended Thinking

For complex reasoning tasks. On Sonnet 5.x / Opus 5 / Fable 5 thinking is adaptive
(the old `budget_tokens` form returns 400; on Opus 5.6 / Sonnet 5.6 / Opus 5.5 / Fable 5.2 thinking can't be
disabled at all); control depth with `output_config.effort`:

```python
message = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=16000,
    thinking={"type": "adaptive", "display": "summarized"},  # default display hides thinking text
    output_config={"effort": "high"},
    messages=[{"role": "user", "content": "Solve this math problem step by step..."}]
)

for block in message.content:
    if block.type == "thinking":
        print(f"Thinking: {block.thinking}")
    elif block.type == "text":
        print(f"Answer: {block.text}")
```

## Prompt Caching

Cache large system prompts or context to reduce costs:

```python
message = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=1024,
    system=[
        {"type": "text", "text": large_system_prompt, "cache_control": {"type": "ephemeral"}}
    ],
    messages=[{"role": "user", "content": "Question about the cached context"}]
)
# Check cache usage
print(f"Cache read: {message.usage.cache_read_input_tokens}")
print(f"Cache creation: {message.usage.cache_creation_input_tokens}")
```

## Batches API

Process large volumes asynchronously at 50% cost reduction:

```python
import time

batch = client.messages.batches.create(
    requests=[
        {
            "custom_id": f"request-{i}",
            "params": {
                "model": "claude-sonnet-5-6",
                "max_tokens": 1024,
                "messages": [{"role": "user", "content": prompt}]
            }
        }
        for i, prompt in enumerate(prompts)
    ]
)

# Poll for completion
while True:
    status = client.messages.batches.retrieve(batch.id)
    if status.processing_status == "ended":
        break
    time.sleep(30)

# Get results
for result in client.messages.batches.results(batch.id):
    if result.result.type != "succeeded":
        continue  # errored / canceled / expired carry no message
    content = result.result.message.content
    print(next(b.text for b in content if b.type == "text"))
```

## Claude Agent SDK

`pip install claude-agent-sdk`:

```python
import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions

async def main():
    options = ClaudeAgentOptions(system_prompt="You are a security reviewer", permission_mode="default")
    async for message in query(prompt="Review the auth module for security issues", options=options):
        print(message)

asyncio.run(main())
```

### Manual agentic loop (Messages API)

```python
import anthropic

# Define tools as functions
tools = [{
    "name": "search_codebase",
    "description": "Search the codebase for relevant code",
    "input_schema": {
        "type": "object",
        "properties": {"query": {"type": "string"}},
        "required": ["query"]
    }
}]

# Run an agentic loop with tool use
client = anthropic.Anthropic()
messages = [{"role": "user", "content": "Review the auth module for security issues"}]

while True:
    response = client.messages.create(
        model="claude-sonnet-5-6",
        max_tokens=4096,
        tools=tools,
        messages=messages,
    )
    # Opus 5.5 can end a turn with a text-only progress report while work is
    # still owed — in unattended loops, check a task checklist before breaking
    # and cap automatic continuations at 2-3.
    if response.stop_reason != "tool_use":  # end_turn, refusal, max_tokens, pause_turn …
        break
    # Handle tool calls and continue the loop
    messages.append({"role": "assistant", "content": response.content})
    # ... execute tools and append tool_result messages
```

## Cost Optimization

| Strategy | Savings | When to Use |
|----------|---------|-------------|
| Prompt caching | Up to 90% on cached tokens (95% on Opus 5.6/5.5 and Sonnet 5.6/5.5, 97.5% on Fable 5.2) | Repeated system prompts or context |
| Batches API | 50% | Non-time-sensitive bulk processing |
| Haiku instead of Sonnet | ~95% (Haiku 5.5 $0.10/$0.50 up to 100k prompt tokens vs Sonnet 5.6 $2/$10) | Simple tasks, classification, extraction |
| Shorter max_tokens | Variable | When you know output will be short |
| Streaming | None (same cost) | Better UX, same price |

## Error Handling

```python
import time

from anthropic import APIStatusError, RateLimitError, APIConnectionError

try:
    message = client.messages.create(...)
except RateLimitError:
    # Back off and retry
    time.sleep(60)
except APIConnectionError:
    # Network issue, retry with backoff
    pass
except APIStatusError as e:
    print(f"API error {e.status_code}: {e.message}")
```

## Environment Setup

```bash
# Required
export ANTHROPIC_API_KEY="your-api-key-here"

# Optional: your app's own default-model variable (the SDK does not read it)
export ANTHROPIC_MODEL="claude-opus-5-6"
```

Never hardcode API keys. Always use environment variables.
