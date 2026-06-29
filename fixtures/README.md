# Fixtures

Fixtures are split between tiny committed metadata and untracked local media.

## Folder Layout

```text
fixtures/
  README.md
  projects/
    minimal-project.json
  local-media/
    sample-a.mp4
    sample-b.mov
```

## Committed Metadata

Use `fixtures/projects/minimal-project.json` for tests that need a contract-valid
project without reading real video bytes. Project fixtures should stay small,
text-based, and deterministic.

## Local Media

Put large or private test videos under `fixtures/local-media/`. That folder is
ignored by Git, so tests must not require files from it to pass in CI or on a
fresh checkout.

When adding local videos for manual experiments, reference them from temporary
scripts or local-only notes rather than committed project fixtures.
