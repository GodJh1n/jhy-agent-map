# Execution

Read [AGENTS.md](AGENTS.md), the designated project brief, and your task row. Start from the confirmed approach, agreed scope, input revision, environment, and acceptance criterion. For a repair, follow the link to the failing scenario and its expected result. Identify the deliverables you own and any shared files you expect to touch.

**Fixed output folder** — [execution/](execution/). Put implementations, run instructions, and self-check evidence here. If the software already has an established source tree, make the change there and link the exact revision from the execution record.

## Implementing and verifying the work

1. Put the confirmed approach into practice through implementation, environment setup, computation, testing, or the other work the assignment requires. Record the methods, versions, parameters, inputs, and run conditions actually used.
2. Verify the result using the agreed checks. Choose tests, representative runs, benchmark comparisons, or independent checks appropriate to the question. Report what you expected, what you observed, and how you reached the judgment. Give units, conditions, and uncertainties or tolerances where applicable.
3. Assess your own result. Identify the criteria met, deviations, and claims still awaiting verification. Preserve failures that change a technical judgment, along with the evidence. If the confirmed goal, core approach, or acceptance criteria need to change, describe the issue, options, and consequences. Ask the relevant role to investigate and obtain human confirmation of the change.

## Deliverables

- **Usable work** includes the location of the code, files, results, or other outputs and instructions for using them.
- **The implementation and verification record** identifies the exact scripts, dependency specifications, and input or control files used, including `in` or `*.in` where applicable. Link inputs and outputs to their versions, run instructions, and verification evidence. Store bulk output and trajectories in the designated external location and provide a way to trace them.
- **Candidates for further review** explain why a result deserves attention, your judgment, the supporting evidence, and its scope. Identify deviations, consequences, and open questions so Review can prioritize them.

Keep a repair covered by an existing criterion separate from a proposed feature that expands scope. For example, fixing which project receives a note has an existing expected result. A new inbox spanning several projects needs its own scope decision.

For handoff, give the status maintainer the candidate commit, tag, or file fingerprints, the self-check and its result, and the next owner. When independent review is due, name the criterion for Review to check on that candidate. Answer feedback using the relevant version and rerun affected checks when needed.
