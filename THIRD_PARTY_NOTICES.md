# Third-party notices

The [MIT License](LICENSE) of this repository covers only the parts written for it. The files below were copied or
adapted from other projects. They stay under the license and copyright of their original authors.

| Project | License | Copyright | Used in this repository |
|---|---|---|---|
| [ECC (Everything Claude Code)](https://github.com/affaan-m/ECC) | MIT | Copyright (c) 2026 Affaan Mustafa | Skills: `claude-api`, `clickhouse-io`, `docker-patterns`, `foundation-models-on-device`, `frontend-slides`, `liquid-glass-design`, `prisma-patterns`, `production-audit`, `redis-patterns`, and parts of `vite-patterns`. Agents (CLI and IDE versions): `architect`, `build-error-resolver`, `code-reviewer`, `database-reviewer`, `e2e-runner`, `refactor-cleaner`, `security-reviewer`. Parts of `mcp-configs/mcp-servers.json`. Many of these files have been changed since. |
| [frontend-slides](https://github.com/zarazhangrui/frontend-slides) | MIT | Copyright (c) 2025 Zara Zhang | `skills/frontend-slides` (together with the ECC version) |
| [im-not-ai](https://github.com/epoko77-ai/im-not-ai) | MIT | Copyright (c) 2026 epoko77-ai | `skills/humanize-korean`, ported from v2.5.4. The original license is in [`skills/humanize-korean/LICENSE`](skills/humanize-korean/LICENSE). |
| [ponytail](https://github.com/DietrichGebert/ponytail) | MIT | Copyright (c) 2026 DietrichGebert | `rules/common/ponytail.md`, and the summary in every agent prompt (source: `scripts/apply-ponytail.js`) |

## MIT License text

The four projects above use the same license text, each with its own copyright line from the table.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Used but not included

These are downloaded or run by you, under their own licenses. Their source is not in this repository.

- [tbxark/mcp-proxy](https://github.com/tbxark/mcp-proxy) (MIT): the optional MCP proxy, run as an unmodified public Docker image.
- MCP servers listed in [`mcp-configs/mcp-servers.json`](mcp-configs/mcp-servers.json).
- Skills and plugins listed in [`plugins/README.md`](plugins/README.md), fetched from their own repositories when you install them.
