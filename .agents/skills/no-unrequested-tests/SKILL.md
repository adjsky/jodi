---
name: no-unrequested-tests
description: Respect the user's preference to add repository tests only when explicitly requested. Apply when fixing bugs, implementing features, or refactoring code in a repository.
---

# Tests only on explicit request

- Do not create test files or add test cases to existing files unless the user explicitly asks for tests.
- A request to fix a bug, implement a feature, or refactor code does not authorize adding tests, including regression tests.
- Do not ask for permission to add tests as a routine part of the task. Complete the requested work without adding them.
- You may run existing tests, type checks, linters, and builds to verify changes. Follow any user restrictions on running checks.
- If existing tests must be changed for the requested implementation, explain the need and obtain explicit authorization before editing them, unless the user already authorized test changes.
- Do not create ad hoc verification scripts in the repository as a substitute for unrequested tests.
