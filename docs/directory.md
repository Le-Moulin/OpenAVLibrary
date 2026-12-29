# Project directory

[Explore tools](https://openavlibrary.org/tools) · [Request a listing, correction or removal](https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=project.yml)

A listing should help someone finish a task beyond the scope of the catalogue. Give a concrete workflow, link to public evidence and describe the handoff. A community member may suggest a tool. Only a verified representative may speak for its maintainers. Avoid confidential data in public issues.

| Listing | Evidence required before publication |
| --- | --- |
| Uses OAVL | A public version of the application reads the data, SDK, API or MCP. Link to code or instructions and reproduce a lookup. Record the version and verification date. Open and commercial projects qualify on equal terms. |
| File exchange | A reproducible import or export. Record the direction, versions, dropped fields and whether import overwrites work. The project need not depend on OAVL. |
| Related open-source resource | A source repository, open licence and a specific task not already covered. List these in [resources](resources.md) without implying integration. |

For review, check the exact product name, upstream ownership, licence and release. Use the same public interfaces as any developer. Run a small example with a known record. Use an isolated test project for destructive imports. Never execute submitted code in a privileged workflow. Link to the project's own instructions. Keep evidence in the reviewed change. Do not add a logo without permission.

No paid placement, referral tracking, ranking by sponsorship or implied partnership. Review after an incompatible change or a broken link. Mark unverified claims as pending outside the public directory. Downgrade or remove entries that can no longer be reproduced. A maintainer can request corrections through the same form.

The first two handoffs are [Blend Calc](blend-calc.md) and [LED Wall Configurator](resources.md#projection-and-led-walls). They are file exchanges. No upstream endorsement is implied.

## Display order

List verified direct integrations first, then file exchanges. Within each group, show open-source software before other licences and alphabetize by name within each tier. Omit empty groups. Classify by licence, independently of pricing. Add reviewed entries in [directory.mjs](../site/directory.mjs) and test with `node --test tools/directory.test.mjs`.
