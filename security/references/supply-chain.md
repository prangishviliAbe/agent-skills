# Dependencies, CI, and builds

Read when: Adding or updating packages, triaging a dependency alert, or reviewing workflows, build scripts, containers, and deployment credentials.

## Triage a dependency alert

An alert says a version is affected. It does not say you are. Answer in order and stop at the first no:

1. Is the affected version the one installed? Check the lockfile, not the range.
2. Does it ship? A flaw in a build-only tool matters only if attackers control the build's input.
3. Is the vulnerable function reached, with input an attacker controls?
4. Is there an existing condition that blocks it?

```bash partial
npm ls <package>
npm audit --omit=dev --json | jq '.vulnerabilities | to_entries[] | {name: .key, severity: .value.severity, fix: .value.fixAvailable}'
```

Then upgrade the smallest step that fixes it. `npm audit fix --force` performs major upgrades and can break the application; do not run it to make a number go down. For a flaw that is reachable and actively exploited, act the same day and then check logs for past use. Framework-level remote code execution, such as the December 2025 React Server Components flaw (CVE-2025-55182), is in this class: confirm the installed version against the vendor's advisory.

## Adding a package

| Check | Warning sign |
| --- | --- |
| Exact name | One letter off a popular package, or a name an AI suggested that has almost no downloads |
| Age and maintainers | Published this week, or a sudden new owner |
| Install scripts | `postinstall` that downloads or runs something |
| Weight | 40 transitive packages for a function of ten lines |
| Source | Published code differs from the repository |

Commit the lockfile. Install with `npm ci`, `pnpm install --frozen-lockfile`, or the equivalent in CI. Turn off install scripts by default and allow the few that need them. A delay of a few days before accepting new releases (`minimumReleaseAge` in pnpm, or your update bot's setting) avoids most hijacked versions, which are usually found within hours or days.

## CI workflows

The build has your deploy keys and runs code. Treat a workflow file as production code.

| Risk | Fix |
| --- | --- |
| `pull_request_target` or `workflow_run` that checks out the contributor's code | Never run untrusted code in a job with secrets or a write token |
| `${{ github.event.pull_request.title }}` inside `run:` | It is pasted into the script. Pass it through `env:` and quote the variable |
| Default token permissions | `permissions: contents: read` at the top; widen per job |
| Third-party actions by tag | Pin the full commit SHA, with the version in a comment |
| Long-lived cloud keys in secrets | OIDC with a role limited to this repository and branch |
| Secrets available to every job | Environments with required reviewers for production |
| Self-hosted runners on a public repository | Anyone who opens a pull request can run code there. Do not |
| Caches shared between untrusted and release jobs | A pull request can poison what the release restores |

```yaml
name: check
on: pull_request
permissions:
  contents: read
jobs:
  title:
    runs-on: ubuntu-latest
    steps:
      - name: Check the title
        env:
          TITLE: ${{ github.event.pull_request.title }}
        run: |
          printf '%s\n' "$TITLE" | grep -Eq '^(feat|fix|docs|chore): .+'
```

## Containers and hosting

- Start from a small maintained image pinned by digest. Rebuild on a schedule so patches arrive.
- Run as a non-root user with a read-only filesystem where possible.
- `COPY . .` without `.dockerignore` puts `.env` and `.git` in the image. Build arguments stay in the layer history; use secret mounts.
- Databases, caches, and admin panels have no public address. Preview deployments need a login.
- Debug mode, directory listings, source maps with original code, and `/.git` are not reachable in production.
- Dangling DNS records that point at deleted services let someone else serve content on your subdomain.
