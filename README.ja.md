<div align="center">

# Kiro Harness

**Kiro をチームのやり方で働かせる、エージェント・スキル・安全フックのセット**

[![Version](https://img.shields.io/github/package-json/v/TeiNam/kiro-with-harness?label=version)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Works with](https://img.shields.io/badge/works%20with-Kiro%20CLI%20V3%20%7C%20Kiro%20IDE%201.0-9046FF)](#quick-start)

![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-5FA04E?logo=nodedotjs&logoColor=white)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

[Quick Start](#quick-start) · [仕組み](#仕組み) · [インストールガイド](docs/en/profile-guide.md) · [スキル一覧](docs/en/skill-catalog.md) · [変更履歴](CHANGELOG.md)

[English](README.md) · [한국어](README.ko.md) · **日本語**

<img src="docs/assets/demo.gif" alt="空のプロジェクトでフロントエンド用のオプションを付けてインストーラーを実行すると、42 個のファイルが書き込まれる。続いてインストールされたエージェント、フック、スキルの一覧が表示され、状態確認コマンドが最新であると報告する。" width="800">

</div>

Kiro は AWS の AI IDE であり、コマンドラインのエージェントでもあります。ただし最初の状態では、使っている技術も、git の
ルールも、どの作業にどのモデルが合うかも知りません。Kiro Harness は、用意済みのエージェント、スキル、ルール、フックを
`.kiro` にインストールします。こうした設定を自分で書いて保守する必要がなくなります。

## 特長

- **仕事に必要なものだけが入ります。** フロントエンド、Python、AWS、データ、文章作成などから選びます。[`skills/`](skills/) にある 38 個のスキルパッケージのうち、該当するものだけをコピーします。
- **大きな作業は専門のエージェントが分担します。** Kiro CLI では、オーケストレーターが小さな修正を自分で行い、調査、設計、コードの整理、翻訳は専任のエージェントに任せます。可能なら並列で進めます。
- **秘密情報と `main` への直接 push を止めます。** 2 つのフックがファイルの書き込みと `git push` を毎回検査し、問題があれば実行前にブロックします。
- **別の AI がコードをレビューします。** `peer-reviewer` が Claude Code に、または Claude Code と Codex の両方に意見を求めます。
- **高価なモデルは難しい作業だけに使います。** 役割に応じて Claude Opus、Sonnet、Haiku 5.5 を各エージェントに割り当てます。オプション 1 つで GPT-5.6 に切り替えたり、Claude が書いて GPT-5.6 がレビューする構成にしたりできます。

## Quick Start

[Node.js](https://nodejs.org/) 22.12 以上、`bash`、`python3`、[Kiro](https://kiro.dev/)(V3 エンジンの CLI、または IDE 1.0)が必要です。

> [!WARNING]
> インストーラーは同じ名前のファイルをバックアップなしで上書きします。`.kiro/settings/mcp.json` だけはマージするため、自分で追加した MCP サーバーは残ります。先に `.kiro` ディレクトリをコピーし、`--dry-run` の一覧を確認してください。

Kiro CLI では `~/.kiro` にインストールします。

```bash
git clone https://github.com/TeiNam/kiro-with-harness.git
cd kiro-with-harness
node install.js cli --dev=frontend --dry-run    # ファイルの一覧だけを表示し、書き込まない
node install.js cli --dev=frontend
kiro-cli settings chat.agentEngine v3
kiro-cli chat
```

最後に `Done.` と書き込んだファイル数が表示されます。インストーラーは `kiro-cli` オーケストレーターを既定のエージェントに
指定し、既定のモデルも設定するので、次のチャットからハーネスで始まります。

<details>
<summary><b>Kiro IDE</b></summary>

自分のプロジェクトでインストーラーを実行します。そのプロジェクトの `.kiro` ディレクトリに書き込まれます。

```bash
cd /path/to/your-project
node /path/to/kiro-with-harness/install.js ide --dev=frontend
```

IDE には、オーケストレーターを除く同じエージェントと、選んだ言語ごとのルールが入ります。

</details>

更新するには `git pull` のあとに同じインストールコマンドをもう一度実行します。アンインストールコマンドはありませんが、
インストールしたファイルはすべて記録されます。ガイドに[それらを削除するスクリプト](docs/en/profile-guide.md#existing-files-updates-and-removal)(英語)があります。

## 仕組み

<img src="docs/assets/workflow.ja.svg" alt="インストーラーを実行して作業内容を選ぶと、Kiro がエージェント、ルール、スキルを読み込む。変更を依頼すると、オーケストレーターが自分で行うか委任する。フックが書き込みごとに秘密情報とサイズを検査し、問題があれば止める。別のモデルが意見を出し、修正点はオーケストレーターに戻る。依頼するとブランチを push する。2 つ目のフックが既定ブランチへの push を止める。PR はあなたがマージする。" width="800">

これは Kiro CLI での流れです。フックは毎回動きますが、レビューは依頼したときか、オーケストレーターが必要と判断したときだけ
動きます。フックはミスを防ぐためのもので回避もできるので、GitHub 側でも既定ブランチを保護してください。Kiro Crew を使う場合は、
[そこで動かないフック](docs/en/crew-integration.md)(英語)を確認してください。

## インストールするものを選ぶ

| 作業 | オプション |
|---|---|
| React、TypeScript、Vite | `--dev=frontend` |
| Python(FastAPI)、Rust | `--dev=python`、`--dev=rust` |
| AWS のインフラとコスト | `--category=cloud` |
| LLM アプリとエージェント | `--category=ai` |
| MongoDB、DynamoDB、データ分析 | `--category=data` |
| 技術レポートとその他の文章 | `--research=report`、`--category=writing` |

実行のたびに前回の選択を置き換えるので、必要なものは 1 つのコマンドにすべて書きます。すべてのオプションは
`node install.js --list` で確認できます。次の 2 つはエージェントの働き方を変えます。

| オプション | 効果 |
|---|---|
| `--review-backend=kiro` | Kiro の中でレビューします。Claude Code がない場合はこれを選びます。`cross` は Claude Code と Codex を両方使います |
| `--provider=openai` または `mixed` | エージェントを GPT-5.6 で動かすか、Claude が書いて GPT-5.6 がレビューします(`mixed` には `--review-backend=kiro` が必要です) |

> [!NOTE]
> 作者は韓国語で作業しています。対話型インストーラーと一部のメッセージは韓国語で表示され、オーケストレーターも別の言語を頼まない限り韓国語で答えます。最初に「日本語で答えて」と伝えてください。

## ドキュメント

ドキュメントは英語版と韓国語版だけです。以下は英語版へのリンクです。

- [インストールガイド](docs/en/profile-guide.md): すべてのオプション、インストールされるもの、更新と削除、MCP サーバー
- [スキル一覧](docs/en/skill-catalog.md)と[スキルの作り方](docs/en/creating-skills.md)
- [モデルの割り当て](docs/en/model-routing.md): エージェントごとのモデルと実測結果([測定方法](docs/en/eval-harness.md))
- [フック](docs/en/hook-reference.md)、[MCP サーバー](docs/en/mcp-reference.md)、[プラグイン](plugins/README.md)(韓国語)
- [Kiro のバージョン互換性](docs/en/kiro-compatibility.md)、[Agent Focus Mode](docs/en/agent-focus-mode.md)、[Kiro Crew](docs/en/crew-integration.md)
- [Claude Code と Kiro の比較](docs/en/claude-vs-kiro.md)、[Claude Code からの移行](docs/en/migration-from-claude.md)、[プロンプトテンプレート](docs/en/prompt-templates.md)

## コントリビュート

公開ミラーのため、プルリクエストは受け付けていません。バグや提案は [Issues](https://github.com/TeiNam/kiro-with-harness/issues) に
お寄せください。フォークして変更する場合は[開発](docs/en/development.md)(英語)を参照してください。

## ライセンス

[MIT](LICENSE)。誰でも使用、変更、再配布できます。MIT が適用されるのは、このリポジトリのために作った部分だけです。
多くのスキルとエージェントは [ECC](https://github.com/affaan-m/ECC) から始まり、一部は
[im-not-ai](https://github.com/epoko77-ai/im-not-ai)、[ponytail](https://github.com/DietrichGebert/ponytail)、
[frontend-slides](https://github.com/zarazhangrui/frontend-slides) に由来します。それぞれのライセンスは
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)(英語)にあります。
