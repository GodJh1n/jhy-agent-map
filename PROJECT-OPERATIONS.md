# Project Operations

Read [AGENTS.md](AGENTS.md), the designated project brief, and the current project guide. Identify the intended user, the candidate version, the environment they have, and the result they need to use or reproduce. The lead Project Operations chat maintains the shared guide. Other chats in this role can maintain instructions for individual systems or assignments.

**Fixed output folder** — [project-operations/](project-operations/). Keep the project guide, launch and restart instructions, and clean-checkout verification records here. Link to the producer's implementation and evidence at their recorded versions.

## Maintaining the project guide

Prepare the everyday instructions by the first handoff to a user. Give them the entry point, the command and working directory to start or restart the project when applicable, and one observable sign that the intended version is ready. Check those instructions in the target environment.

| Topic | What the guide should tell the reader |
| --- | --- |
| Project records and ownership | Where to find goals, approaches, status, decisions, findings, and review records. Who maintains them and from which version they apply. |
| Files and data | Where to find key inputs, code, instructions, outputs, and external materials. How to trace an input to the result produced from it. |
| Environments, servers, and tools | Dependency versions, how to start a run, key commands, relevant paths, operating limits, and how to request access. Use the project's secure channel for credentials. |
| External dependencies | Locations or identifiers for large datasets, trajectories, and restricted materials, with access instructions, versions, and any necessary integrity checks. |
| Known gaps | Which paths, operations, permissions, and dependencies have been checked. Which entries are outdated, need verification, or still need an owner. |

Check links and commands in the environment the guide describes. Follow the project's authorization rules for directory changes, data migrations, permissions, and server configuration. When someone reports an incorrect location or server instruction, check it against the actual system and update the guide.

## Preserving what it takes to reproduce a result

Keep key decisions, significant changes, and findings traceable in GitHub. For decisions, preserve the rationale, alternatives, confirmation status, and applicable version. Write explanations of reusable ideas, theories, methods, and findings that stand on their own and identify both their conditions of use and their evidence.

Where needed, commit code, run scripts, environment specifications, essential control files such as `in` or `*.in`, and small benchmarks for verification. Stage the relevant files and use the project's ignore rules for local generated files. Keep bulk results and trajectories in external storage and link to their index from the project records.

For each important version, document a procedure someone can check.

1. Identify the starting Git commit or tag, instructions, and control files.
2. Describe how to set up the environment and retrieve required inputs. Include dependency versions, locations or identifiers, access requirements, and applicable integrity checks.
3. Give the steps for a representative run, its expected key outputs, and its acceptance criteria. The designated person or role tests the procedure from a clean checkout and records what was actually reproduced, the scope of the check, and any outstanding verification.
4. If an external dependency is unavailable, state what could still be reproduced, which conclusions are affected, and what is missing.

At handoff, give the status maintainer the tested revision, runnable instructions, observed result, and any remaining dependency with its owner. State whether you checked everyday startup, a clean checkout, or both.
