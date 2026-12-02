# Human–AI project template

Use these Markdown guides to organize work across people, AI chats, and tools. People set the goals, assign roles, and make key decisions. Chats can work in parallel and share results through project records. Each project chooses its file layout, working environment, and acceptance criteria.

Alongside the results and the evidence behind them, a project can track what people learn to do with help from AI, tools, and specialists. That might mean finding another viable approach, explaining a trade-off, organizing a check, or adapting a method to a new problem.

## Pixel Office · 像素办公室

Browse your local Codex projects as a pixel-art office. Switch between the floor plan and the open studio, assign chats to desks, and see which projects need your attention. Try it with fictional data by running `python3 pixel-office/serve.py --demo` from the repository root, then open `http://127.0.0.1:8765/`. [源码与中文使用说明](pixel-office/README.md)

## Start a project

1. Copy [AGENTS.md](AGENTS.md) and the six role guides into the project. Use the [project brief template](PROJECT-TEMPLATE.md) to record the goals, where the project records live, and who maintains them. Several records can share a file.
2. Give each new chat one role and a specific assignment. Provide its role guide, the path to the project brief, the scope of the work, and any known constraints. Several chats can take different assignments within the same role. For a large project, designate a lead Review chat and a lead Project Operations chat.
3. Use GitHub to track key decisions, changes, findings, and the materials needed to reproduce results. Routine questions can stay in chat. Record confirmed findings that change later work, and flag open concerns where the people or chats relying on the result can see them.

You can send this instruction with the role guide.

> Take the role of `<role>` for `<assignment>`. Read `AGENTS.md`, your role guide, and `<path to the project brief>`. Use the current records listed in the brief. Deliver the work described in your guide and identify any questions that need my judgment or another role's input.

## Role guides

| Role | What to expect |
| --- | --- |
| [Ideation](IDEATION.md) | A problem definition, goals and boundaries, success criteria, and assumptions to check. |
| [Research](RESEARCH.md) | Four visual maps, a comparison of approaches, the basis for a choice, and questions that still need evidence. |
| [Execution](EXECUTION.md) | Usable results, the methods and inputs actually used, verification records, and candidates for further review. |
| [Understanding](UNDERSTANDING.md) | An explanation grounded in the actual work, questions for human judgment, and hands-on replay when useful. |
| [Review](REVIEW.md) | Findings against each acceptance criterion, requests for follow-up, and an assessment of the work and the participants' contributions. |
| [Project Operations](PROJECT-OPERATIONS.md) | A guide to files, records, environments, and servers, with instructions for reproducing a representative result. |

## What to keep on GitHub

| Location | Materials |
| --- | --- |
| Git repository | The project brief, confirmed decisions, significant changes, key ideas and theories, methods, and findings with links to evidence. Include code, run scripts, environment specifications, and essential input or control files such as `in` or `*.in` when needed. |
| Project-designated external storage | Bulk output, trajectories, large datasets, and source materials with access restrictions. Keep their locations or identifiers, access instructions, versions, and any necessary integrity checks in the repository. Use the project's secure channel for credentials. |

To reproduce a result, start from a specific Git commit. Use the project guide to set up the environment, retrieve the inputs, and run a representative task with the versioned control files. Compare the output with the expected result or agreed tolerance. If an external dependency is unavailable, record what you could reproduce and where the gap remains. [Project Operations guide](PROJECT-OPERATIONS.md)
