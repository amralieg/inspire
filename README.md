# Inspire AI

Your data, turned into use cases, value, MVPs and docs. Point Inspire at Unity Catalog, Genie Code builds the MVP, and the business gets the story.

Inspire is provided as is under the Apache 2.0 license and is not supported through Databricks support channels; ask questions on the Issues page of this repo.

## What is Inspire

Use cases, value and a working MVP, starting from your own data.

| The usual way | With Inspire |
|---|---|
| Start with an idea | Start with your data |
| Pick a use case, hunt for the data, build only if it exists | Inspire reads your Unity Catalog and returns use cases ready to build |

- **Use cases**: ranked and scored from your own data.
- **Value**: sized for every idea, step by step.
- **MVP App**: built by Genie Code, ready to try.

**Your data stays in your workspace.** The AI sees metadata and counts, never a data row, and runs inside Databricks. Personal columns stay closed and their values are never read. Results are written to your own catalog.

## How it works

Every run follows the same path, from your tables to a tested MVP. Results land in your own Inspire catalog.

| 1 Discover | 2 Monitor | 3 Review | 4 Build | 5 Run |
|---|---|---|---|---|
| Your business | Use cases arrive live | Ranked portfolio | Genie Code MVP | Deploy the MVP |
| Your data | Every step visible | Value Map | Vibe it | Validate with users |
| Review and start | Effort saved shown | Strategy documents | Every version kept | |

**Pick your data, press Start.** Point at any Unity Catalog catalog you can read, tick the catalogs, schemas or tables that matter, and start the run. Inspire does the rest.

**Watch it think, live.** Use cases appear on screen as Inspire writes them.

![Inspire monitoring a run live](https://raw.githubusercontent.com/amralieg/inspire/deck-assets/gifs/v2-monitoring.gif)

## What Inspire offers

- **Every use case ranked, scored and grouped.** Review puts the best ideas first, with the value at stake on every row.
- **Your strategy, matched to every use case.** Inspire checks each idea against your data and your own goals.
- **Bring your own use cases, Inspire checks them.** Match tests each idea against your tables and columns and tells you how sure it is. You keep the idea, drop it, or point it at a table you know.
- **From use case to MVP in one click.** Tell Genie Code what you want in plain words and it builds the MVP: an App with Genie, an agentic App, a Genie agent or a result table.

![Genie Code building an MVP](https://raw.githubusercontent.com/amralieg/inspire/deck-assets/gifs/v3-genie-code.gif)

- **Strategy documents the business will actually read.** Pick the style and format (infographic, PowerPoint, PDF brief, Excel) and Inspire writes the pack in your language.

![An Inspire infographic coming together](https://raw.githubusercontent.com/amralieg/inspire/deck-assets/gifs/v2-infographic.gif)

## Value to the business

Find the right use cases faster, with the value already sized. One run on a sample dataset gave 113 use cases, ranked, valued and grouped in six domains.

- **Value you can check.** Each use case shows its Inspire score, the value it sizes per year and the reasoning behind it, reviewed by AI with every number shown.
- **See where the value sits.** The Value Map plots every use case so the best bets stand out.
- **One run replaces a discovery programme.** Inspire shows the discovery effort it replaced (data profiling, joins mapped, data checks, value sizing), with the hours and the rate behind it.

## Get started

Get in touch with your Databricks account team; they can set Inspire up in your workspace.

What you need, all inside your Databricks workspace:

- Foundation Model APIs enabled in your workspace
- Data in Unity Catalog that Inspire can read
- A SQL warehouse, picked when you run the installer
- An Inspire catalog, where your results are kept

### Install with internet access

1. Download the installer from the latest release: https://github.com/amralieg/inspire/releases/latest/download/inspire_installer.py
2. Import it into a folder of your Databricks workspace (Workspace, Import, File).
3. Run it with Run All, then follow what it shows: pick the SQL warehouse and the Inspire catalog, and run it again. It downloads Inspire from this repo and installs the App and its agent. If the catalog you type does not exist and you cannot create it, a metastore admin runs `CREATE CATALOG <name>`, or `GRANT CREATE CATALOG ON METASTORE TO <you>` so you can create it.

### Install without internet access

1. Download the 4 files of the latest release (`inspire_installer.py`, `inspire-app.zip`, `inspire-assets.tar`, `manifest.json`) from https://github.com/amralieg/inspire/releases/latest
2. Import them into one folder of your workspace and run the installer as above.

### Start your first run

Name your business, choose your data, then press Run.

## Contributing

Read `app/docs/requirements/ledger.md` first. It lists what is done and what is open, with a hand-off section at the top, and `CLAUDE.md` describes how the work is run and tested.

This repo holds everything Inspire is built from: the App in `app/` and the Inspire agent notebook, its App shell, tests and release tools in `app/agent/`.
