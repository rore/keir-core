# Third-party notices

Keir's own code is licensed under [Apache 2.0](LICENSE). Bundled third-party components retain their own licenses.

- **Minimap 0.3.6**, copyright (c) 2026 Rotem Hermon, is bundled with Keir integration changes in [.agents/skills/minimap-roadmap](.agents/skills/minimap-roadmap/) and [.claude/skills/minimap-roadmap](.claude/skills/minimap-roadmap/). Each copy includes the upstream [MIT license](.agents/skills/minimap-roadmap/LICENSE) and an origin [notice](.agents/skills/minimap-roadmap/NOTICE).
- Minimap's vendored **js-yaml** retains its [MIT license](.agents/skills/minimap-roadmap/runtime/src/work-record/vendor/LICENSE.js-yaml) and [distribution notice](.agents/skills/minimap-roadmap/runtime/src/work-record/vendor/NOTICE.js-yaml) in both copies.
- Compiler release dependencies and their notices are recorded in [scripts/release-core-notices](scripts/release-core-notices/). Distributed compiler ZIPs include their third-party notice files. npm and Maven dependencies retain the licenses in their respective distributions.
- The runtimes share generated data from the [Unicode Character Database 15.1.0](https://www.unicode.org/Public/zipped/15.1.0/UCD.zip). Both distributions include the [Unicode license](runtime-node/src/UNICODE-LICENSE.txt).

Retain these notices when copying or redistributing the corresponding components.
