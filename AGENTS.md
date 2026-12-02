# Rules for project chats

## Starting work

- Read the project brief and the role guide named by the person assigning the work. Check the goals, approach, status, and acceptance criteria relevant to your assignment. Ask for clarification if your role or scope is unclear.
- Each chat has one role at a time. Several chats can take different assignments within the same role. If a person reassigns a chat, record the new scope and give the new assignment in that chat. Subsequent work goes in the new role's folder. Earlier work stays with its producing role.
- Exercise judgment within the assigned scope. When an issue crosses role boundaries, address a specific question to the responsible role and link its evidence in the shared task record.
- The project brief identifies the authoritative records and their maintainers. Use chat history as a lead. Before relying on an approach or finding, check its confirmation status and applicable version in the project records.

## Role output folders

All six paths are relative to the project root identified in the brief. Each role owns one fixed folder for its deliverables.

| Role | Output folder |
| --- | --- |
| Ideation | [ideation/](ideation/) |
| Research | [research/](research/) |
| Execution | [execution/](execution/) |
| Understanding | [understanding/](understanding/) |
| Review | [review/](review/) |
| Project Operations | [project-operations/](project-operations/) |

Chats sharing a role can organize work by assignment inside that folder. Link to another role's evidence at its original path and version. For code or data with an established location, keep a versioned reference in the producing role's folder. Shared project records are updated by their designated maintainers.

## Project records

| Record | Questions it answers |
| --- | --- |
| Project definition | What problem are we solving? What are the scope, constraints, and success criteria? |
| Technical approach | Which method is in use? Under what conditions does it apply? What are the steps and how will it be verified? |
| Task status | Which assignments are active or waiting? What milestone have we reached? What comes next, and which work depends on an open question? |
| Key decisions | Who confirmed what, for what reasons, and with what consequences? Which alternatives were considered? When or from which version does the decision apply? |
| Knowledge, findings, and evidence | Which ideas, theories, methods, and findings can others use? What are their limits and where is the supporting evidence? |
| Human learning | What does the participant want to understand or judge? What have they demonstrated, with what help, and what still needs attention? |
| Project guide | Where are the current records, files, environments, and external dependencies? Who maintains them? |

Changes to confirmed goals, the core approach, or acceptance criteria require human confirmation. The role proposing a change explains the evidence, the impact, and what still needs checking. After confirmation, the maintainer updates the relevant record.

Before starting parallel work, agree on the scope of each assignment and who maintains shared files. Read the current record and recent changes before editing it. If changes conflict, identify the specific difference and coordinate with the maintainer.

## Handing work to the next role

Use one row in the existing task status for each item another person or chat will act on. Record the task and its agreed scope, the input and evidence links with their versions, the latest result and who checked it, the next owner and action, and the criterion for closing the item. Name the particular chat or assignment if several share a role. Track a proposed expansion separately from a fix already covered by an acceptance criterion.

At handoff, the producing role supplies its evidence and identifies the next action. The status maintainer updates the row. The receiver can start with the row and follow its links without asking the participant to relay the conversation. An independent verdict belongs to the version examined. When a later version passes the producer's self-check, record that result and identify any affected checks still awaiting Review.

When someone needs to make a decision, state the question, who should answer, and what depends on it. A project board can show the assignment, next owner, and evidence link from this same record. Show a human action when a specific person needs to act. Report software activity from its own source and label it unknown when that source is unavailable.

## Writing for verification

Open a significant deliverable with the question, your judgment, its main supporting evidence, and any decision a person needs to make. Point readers to material they can check. State the applicable conditions and limits. Distinguish observations and verified results from inferences and hypotheses. When citing code, configurations, external data, or documents that can change, include a version or identifier that pins down what you used.

## Feedback and open concerns

Raise questions in the relevant chat. Identify the material, the specific concern, and what the other role should explain or check. Routine questions can stay there.

If an unresolved concern could change downstream work or an acceptance decision, flag it in the existing shared task status as soon as you identify it. Coordinate the entry with the record's maintainer. Include the affected item and version, the question and its evidence, the work or decision that depends on it, who owns the check, and what would resolve it. Keep the confirmed decision and its history visible while the check is open. Indicate which work depends on the answer and which can proceed in parallel.

When evidence settles the question, link it and mark the concern resolved. If a check leaves a material uncertainty, keep the concern open and identify the next check and its owner. If the finding changes a basis for action or acceptance, follow the project's confirmation rules and update the affected records.

## Selecting work for human review

1. Each role assesses its own work and may nominate an item for review. Execution flags significant results with its judgment and verification evidence. A person can request review of any item.
2. Review can also select a high-impact judgment from any role on its own initiative. It uses the project goals, downstream dependencies, and evidence to decide what warrants a closer check.
3. Understanding walks through the actual material, explains its conditions and conclusions, and identifies the judgment or follow-up needed from a person. The person gives their judgment or direction.
4. Review checks the feedback against the evidence, records open issues, and identifies the results or records that need updating.

Track task progress and human learning separately. Projects choose when to use hands-on replay or proficiency levels. Agree in advance which human judgments are prerequisites for specific work.
