# Project brief for `<project name>`

## Project definition

- **Question and purpose** — `<problem to solve and why it matters>`
- **Project root** — `<repository-relative path to the directory containing this brief>`. All role output paths below start here.
- **Scope and constraints** — `<what this project covers, external constraints, and available resources>`
- **Success criteria** — `<observable acceptance criteria, required evidence, and who confirms them>`
- **Working assumptions** — `<assumptions that could affect a decision and still need testing>`

## Records and responsibilities

Name the maintainers of the shared records and the people or chats responsible for each assignment. When multiple roles contribute to a decision, the decision record links to each role's evidence.

| Record | Location | Maintainer |
| --- | --- | --- |
| Confirmed project definition | [Project definition](#project-definition) | `<person or chat>` |
| Task status, open concerns, and next steps | [Current tasks and handoffs](#current-tasks-and-handoffs) | `<status maintainer>` |
| Confirmed approach and key decisions | `<shared decision record and links to supporting evidence>` | `<maintainer and person who confirms decisions>` |
| Ideation proposals, sketches, and questions | [ideation/](ideation/) | `<Ideation owner>` |
| Research maps, comparisons, and source evidence | [research/](research/) | `<Research owner>` |
| Execution deliverables, runs, and self-checks | [execution/](execution/) | `<Execution owner>` |
| Understanding walkthroughs, replay, and learning observations | [understanding/](understanding/) | `<Understanding owner when needed>` |
| Review findings and independent verification | [review/](review/) | `<Review owner>` |
| Project Operations guide, startup, restart, and reproduction records | [project-operations/](project-operations/) | `<Project Operations owner>` |

- **Chat assignments** — `<chat, assigned role, task, and scope>`
- **Project-wide coordination** — `<lead Review and Project Operations chats, if designated>`
- **Human decisions** — `<who confirms which decision, what depends on it, and what can proceed in parallel>`
- **Versions and reproduction instructions** — `<repository, key versions, external dependencies, and verification records>`

A short decision record can capture the question, alternatives, choice and rationale, who confirmed it, the version from which it applies, and how it will be checked. For a reusable idea, theory, method, or finding, describe its conditions of use, link the evidence, and name the questions still open.

## Current tasks and handoffs

Use one row per item that needs action. Replace the illustrative row with the project's actual tasks, links, and version identifiers. If the project already has a task tracker, keep the rows there and put its location and maintainer in the table above.

| Task and agreed scope | Versioned inputs and evidence | Latest result | Next owner and action | Close when |
| --- | --- | --- | --- | --- |
| Office example. Save a note to the project shown after a failed switch. | Original finding in `review/switch-v1.md`. Candidate tag `office-v2` and self-check in `execution/switch-v2.md`. | Review found a wrong-project write on v1. Execution's self-check passed on v2. | Review reruns the failed switch on `office-v2` and inspects both projects' stored notes. | The displayed project receives the note and the other project's note retains its original value. Review records the verdict for v2. |

The status maintainer updates the row when new evidence or an independent verdict arrives. In this example, adding an inbox across all projects would be a separate proposal for the project owner to decide. Where a person needs to act, include the exact question and the work that depends on the answer.

To try this workflow, use one real handoff. Check whether the receiver found the correct revision from the row, whether the participant had to forward any material, and whether the updated row makes the next action clear.

## Human learning

At a key milestone, the participant chooses a concept, method, tool, or judgment to follow. Agree on a target level and an observable action that would demonstrate it. Use assessments and hands-on replay when they serve the project.

| Level | Meaning | What the participant can demonstrate |
| --- | --- | --- |
| C1 | Awareness | Identify a concept or tool and a class of problems where it could be useful. |
| C2 | Understanding when and how to use it | Explain its purpose, inputs, outputs, conditions of use, and main limitations. |
| C3 | Directing work with assistance | Take the initiative in organizing the work, change conditions, and verify the result with help from AI. |
| C4 | Understanding principles and transferring them | Explain the key principles and failure conditions, then choose, adapt, and verify the approach on a new problem. |

| Milestone and skill | Target and planned observation | Baseline | Follow-up | Assessment and participant adjustment |
| --- | --- | --- | --- | --- |
| `<milestone and skill>` | `<C1–C4 and observable action>` | `<starting task and evidence, or unknown>` | `<comparable task and evidence>` | `<current level or unassessed, observed change, and any adjustment>` |

For both the baseline and the follow-up, record who first proposed the method or check, what prompts or help the participant received and from whom, what the participant decided or did, and what the result showed. Link to the work or observation. A current observation can support a current level. If the baseline is missing or the tasks do not support a comparison, mark growth as *unassessed*.

For example, on a first dataset the AI suggested a normalization check and the participant ran it. On a new dataset the participant proposed the check before receiving a hint and asked the AI to run it. Record who recognized the need for the check in each case as well as whether it passed.

The role making the assessment assigns a level from the observations. The participant may lower that assessment. Keep the original evidence, the previous rating, and the reason for the adjustment. Record the target, observed level, and task completion separately.
