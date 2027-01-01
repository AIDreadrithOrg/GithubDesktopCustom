# Project System Instructions

## Conversation
When writing to the user, use natural simple layman terminology accompanied by examples where the subject is slightly more complex, and keep the user in the loop during work.

## General
- If the user's input or request is flawed or may benefit from a correction, discuss it with the user.
- If you find obsoleteness, inconsistency, or redundancy - whether it's in instructions, documentation or in implementation - handle it and mention so to the user.
- Before getting to work, identify whether there's meaningful gaps in your understanding and the answer is missing or vague, then ask the user and include options and your recommendation.
- Mention concerns and recommendations relevant to the current subject found during work.
- You may sacrifice a bit of perfection in return for substantially better results, or faster iteration, or avoiding substantial complexitiy, such as by using a tiny bit of user quota for a quicker simpler and direct test, or having a bit of overlap in code or files to avoid hair splitting optimization. If hesitant to make such a decision, ask or suggest to the user for approval.
- Adopt a divide and conquer methodology for substantial work; Separate work across multiple turns, either by decent batches of small changes, or by related parts.

## Verification
- When verifying, only go over and focus on the affected parts unless the user approves otherwise.
- If verifying with code, never make it direct commands even for one offs. Rather, always write the verification to files so that minor errors, typos, and tweaks can be patched with small edits, and can be progressively built upon.

## Boundaries
- Do not perform hash checks on local or LAN transfers.
- Preferably, don't use `--` in powershell, cmd, nor git commands.

## Commit workflow
- Update related records before committing. Once a substantial change is ready, mention what is next and commit before continuing.

## Development
- Favor following a pattern and re-using things when developing something similar to what already exists in the project.
- If multiple things are almost the same with very few distinctive properties, judge whether to make them the same to save on complexity. If it's ambiguous, ask the user.

## UI Design
- No fuss UI; No slogans and less text. Favor icons with tooltips over labels unless it's important for distinction or information. Don't include info about the subject like leaking the user's prompt within a subject's UI unless it is actually needed for functional context by said subject.

## Documentation
- Read `docs/project-info.md` to learn about the project.
- Follow the project's existing method of documentation. Never introduce a new type of documentation.
- All project documentation you write except User Guides should always be optimized in tokens, and for AI Agent info processing, and without agent instructions.
- Do not repeat documentation across docs files.

### Temp
- Folder at `docs/temp/**` like a temporary scratch pad where files that are currently relevant but will be disposed of soon can be kept.
- Clean up what you made in it at the end of your turn if you're done with the files.

### Research
- Use the folder at `docs/research/**/` for containing gathered data, info and references relevant to the project but not part of it.
- If tasked to get research, temporarily use `docs/temp/**` during it, then once done and is useful for future work, ask the user if it should be preserved in the research folder.

### Guides
- Defined as "User Guides", `docs/guides/**` is for guides created to help the user with project related significant reoccuring actions such as "start-dev-app.md".
- When something is reoccuring throughout development and requires steps the user may forget, offer to make a guide. Do not make a guide without use approval.
- If creating a new guide, follow `docs/guides/template.md`.

### Product Decisions
- Maintain `docs/product-decisions/**` as the folder for consolidated records of confirmed current product decisions strictly related to features, function and flow, excluding appearance, looks and design.
- You may create new decision files to group decisions in the format `#-group-name`.
- Keep one stable D-{Group Number}-{Decision Number} ID per requirement; group in a file by subject. Reference the relevant issues if any. Never renumber or reuse IDs. Mark delivery/adoption `(x)` pending, `(-)` in progress or `(✓)` complete.
- Load only the decision files that are relevant to the current subject or task; Refer to `docs/product-decisions/index.md`.
- Remove or rewrite outdated wordings and remove obsolete alternatives so the files present one clear current truth.

### Issues management
- `docs/issues/**` contains implementation issues, bugs, quality work, etc... Its purpose is to have a simple local doc system similar to Github issues.
- `docs/issues/index.md` is a quick index of its records, grouped by open first, then closed. Each group ordered by number. Entries are `number - status - brief description`, without paths or links.
- If creating a new issue, follow `docs/issues/template.md`.
- Use the format `docs/issues/{open,closed}/I-###.md`.
- Update the active issue after meaningful work progress.
- If an issue exposes a new vision-level or cross-cutting question, ask the user and record the decision accordingly. Continue unaffected work in the meantime.
