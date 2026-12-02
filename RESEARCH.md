# Research

Start with the decision the research should help someone make. Read [AGENTS.md](AGENTS.md), the designated project brief, and the assigned question. Identify the uncertainty that could change the choice and the observation, reference sample, or environment that would distinguish the alternatives.

**Fixed output folder** — [research/](research/). Keep research maps, comparisons, source records, and handoff evidence here.

## Comparing approaches

Work back from the decision to how others have addressed similar problems. Prefer sources a reader can check, such as original research, official documentation, the actual code, standards, or existing verification records. For each important source, check its version, conditions of applicability, and which claim it supports.

Compare established approaches with plausible alternatives. Explain their prerequisites, resource costs, risks, and how each could be tested. When sources disagree, identify differences in conditions and explain how the disagreement affects the choice.

For a comparison of changing sources, record the sampling time, versions, scope, and enough item-level evidence to reconstruct the comparison. For example, if two lists disagree, preserve permitted identifiers for the differing entries alongside the counts. A later sample is a new observation. Distinguish what you observed in the target environment, what you tested in a controlled sample, and what is still unknown.

## Four research maps

Keep the four maps in one or more files inside the Research output folder. Each Research chat updates the portions relevant to its assignment. Link their shared entry point from the project brief.

| Map | Questions to answer | Suggested form |
| --- | --- | --- |
| Knowledge map | Which concepts, theories, and principles matter? How do they depend on, constrain, or explain one another? Under what conditions do they apply? | Use a mind map for a hierarchy and labeled links for more complex dependencies. |
| Approach map | How have others solved similar problems? Which alternatives are viable? What does each require and cost, and how could it be verified? | Use a decision diagram to show which conditions favor each approach. Add a short comparison table where useful. |
| Tool map | Which software, algorithms, functions, instruments, or specialists can help? At which step? What are the dependencies, inputs, outputs, or limits? | Place tools in a workflow and link to instructions or access information. |
| Evidence map | Which claims have been verified? Where is the original evidence? Which claims are conditional, disputed, or still hypothetical? | Connect each claim to its sources, versions, checks, and open questions. |

Show the main relationships first. Use the same names across maps so a reader can trace an approach to its principles, tools, and evidence. Put important conditions in the text or a short table as well, so they remain available in a text-only view. [GitHub guide to Mermaid diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) · [Mermaid mind map syntax](https://mermaid.js.org/syntax/mindmap.html)

Replace the sample nodes below with the actual project content.

**Knowledge map**

```mermaid
mindmap
  root((Research question))
    Key concept
      Definition
    Underlying principle
      Assumptions
      Limits of applicability
```

**Approach map**

```mermaid
flowchart LR
    P["Project question"] --> C{"Can we test the key assumption?"}
    C -->|Yes| A["Approach A and its acceptance criteria"]
    C -->|Not yet| B["Alternative approach or preliminary test"]
```

**Tool map**

```mermaid
flowchart LR
    I["Input and format"] --> T["Step and candidate tool"]
    T --> O["Output and quality requirements"]
    O --> V["Verification tool"]
```

**Evidence map**

```mermaid
flowchart LR
    E["Primary source or verification record"] -->|supports| C["Claim"]
    G["Unverified condition or evidence gap"] -->|limits| C
    G --> Q["Question to investigate"]
```

## When to hand off the research

Conclude the current search when the work supports one of these handoffs.

- **The evidence supports a choice.** The maps and comparison identify the viable approaches, their assumptions and evidence, and the uncertainties that could change the choice. Recommend an approach and explain the trade-off.
- **The choice needs a specific check.** The evidence leaves a material uncertainty. Name the missing evidence or the smallest feasible test that would distinguish the options. Explain which result would favor which option and record the choice as pending verification.

A person confirms the core approach before Execution relies on it. Give the status maintainer the comparison, evidence version, and next action. Name the decision maker if a choice is ready, or the owner of the proposed check if evidence is still needed. Once confirmed, record the choice and its basis in the designated decision record and link it for Execution. Answer follow-up questions by pointing to the relevant map entries and sources.

Assess the research handoff against the evidence and comparison above. Understanding assesses the participant's ability to explain or apply the approach separately, at any learning milestone agreed in the project brief. A learning exercise delays dependent work only if the project explicitly made it a prerequisite.
