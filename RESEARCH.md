# Research

Start with the decision the research should help someone make. Read [AGENTS.md](AGENTS.md), the designated project brief, the current problem definition, and the approaches, assumptions, and maps relevant to your assignment.

## Comparing approaches

Work back from the decision to how others have addressed similar problems. Prefer sources a reader can check, such as original research, official documentation, the actual code, standards, or existing verification records. For each important source, check its version, conditions of applicability, and which claim it supports.

Compare established approaches with plausible alternatives. Explain their prerequisites, resource costs, risks, and how each could be tested. When sources disagree, identify differences in conditions and explain how the disagreement affects the choice.

## Four research maps

The four maps are shared project deliverables. They can live in one Markdown file or in the locations named in the project brief. Each Research chat updates the portions relevant to its assignment. Keep a shared entry point so others can find the current maps.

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

A person confirms the core approach before Execution relies on it. Record the confirmed choice and its basis in the designated decision record. Answer follow-up questions from the participant or Review by pointing to the relevant map entries and sources.

Assess the research handoff against the evidence and comparison above. Understanding assesses the participant's ability to explain or apply the approach separately, at any learning milestone agreed in the project brief. A learning exercise delays dependent work only if the project explicitly made it a prerequisite.
