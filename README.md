# Human–AI project template

Use these Markdown guides to organize work across people, AI chats, and tools. People set the goals, assign roles, and make key decisions. Each role has one fixed output folder. Chats can work in parallel, read each other's evidence, and pick up their next assignment from a shared task record.

Alongside the results and the evidence behind them, a project can track what people learn to do with help from AI, tools, and specialists. That might mean finding another viable approach, explaining a trade-off, organizing a check, or adapting a method to a new problem.

## Pixel Office · 像素办公室

Browse your local Codex projects as a pixel-art office. Switch between the floor plan and the open studio, assign chats to desks, and see which projects need your attention. Try it with fictional data by running `python3 pixel-office/serve.py --demo` from the repository root, then open `http://127.0.0.1:8765/`. [源码与中文使用说明](pixel-office/README.md)

## Start a project

1. Choose a project root. For a project inside a larger repository, use its own subdirectory. Copy [AGENTS.md](AGENTS.md) and the six role guides into that root, along with the six empty folders supplied by the template. Fill in the [project brief template](PROJECT-TEMPLATE.md) there, for example as `PROJECT.md`.
2. Name a maintainer for the shared task status. For work that passes between roles, keep one row with the scope, versioned inputs, latest result, next person or chat, and what will close the item. The brief includes a [worked handoff](PROJECT-TEMPLATE.md#current-tasks-and-handoffs).
3. Give a new chat its role guide and the item to pick up. Several chats can handle different assignments within a role. For a large project, designate lead Review and Project Operations chats. Track decisions, findings, and reproducible materials in Git. Flag open concerns in the shared status when they affect later work.

You can send this instruction with the role guide.

> You are `<role>` for `<item in the shared task status>`. Read `AGENTS.md`, your role guide, and `<path to the brief>`. Start from the inputs in that row. Save the result in your role folder and give the status maintainer the evidence and next action. Flag any decision you need from me.

## Role guides

| Role guide | Fixed folder under the project root | What the role delivers there |
| --- | --- | --- |
| [Ideation](IDEATION.md) | [ideation/](ideation/) | Problem definitions, design sketches, success criteria, and questions for Research. |
| [Research](RESEARCH.md) | [research/](research/) | Four research maps, comparisons, source records, and evidence for a choice or a discriminating test. |
| [Execution](EXECUTION.md) | [execution/](execution/) | Implementations, run instructions, versioned inputs, and self-check results. |
| [Understanding](UNDERSTANDING.md) | [understanding/](understanding/) | Walkthroughs of actual work, replay instructions, and observations of human judgment or learning. |
| [Review](REVIEW.md) | [review/](review/) | Independent checks, findings tied to the version examined, and closure or follow-up decisions. |
| [Project Operations](PROJECT-OPERATIONS.md) | [project-operations/](project-operations/) | The project guide, instructions for everyday use and restart, and clean-checkout reproduction records. |

Parallel chats in the same role share its folder. The producing role keeps the original deliverable there. A receiving role links to that version from its own work. The brief, shared task status, and confirmed decisions have designated maintainers and can share a file at the project root.

## What to keep on GitHub

| Location | Materials |
| --- | --- |
| Git repository | The project brief, confirmed decisions, significant changes, key ideas and theories, methods, and findings with links to evidence. Include code, run scripts, environment specifications, and essential input or control files such as `in` or `*.in` when needed. |
| Project-designated external storage | Bulk output, trajectories, large datasets, and source materials with access restrictions. Keep their locations or identifiers, access instructions, versions, and any necessary integrity checks in the repository. Use the project's secure channel for credentials. |

To reproduce a result, start from a specific Git commit. Use the project guide to set up the environment, retrieve the inputs, and run a representative task with the versioned control files. Compare the output with the expected result or agreed tolerance. If an external dependency is unavailable, record what you could reproduce and where the gap remains. [Project Operations guide](PROJECT-OPERATIONS.md)
