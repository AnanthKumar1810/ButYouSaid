# Verify the local development history

[Download the original Git bundle](./ButYouSaid.bundle) or use the commands below. The bundle contains the complete 11-commit local source repository through Release 10. The initial commit already contains a working application. Earlier uncommitted work and separate hosting deployments are outside this history.

Git records Codex as author and committer. These are local timestamps, not GitHub upload times or independent proof of when work began. The public repository initially received a snapshot in [4db369f](https://github.com/AnanthKumar1810/ButYouSaid/commit/4db369f6fc992c7117da1aff4365a2502a8e88d8). The final local tree matches that snapshot byte for byte.

## Reproduce the comparison

Run these commands from a terminal with Git installed.

```sh
git clone https://github.com/AnanthKumar1810/ButYouSaid.git ButYouSaid
cd ButYouSaid
git bundle verify history/ButYouSaid.bundle
git fetch history/ButYouSaid.bundle refs/heads/main:refs/heads/local-release-10
git log --reverse --format=fuller --stat local-release-10
git rev-list --count local-release-10
git diff --exit-code 4db369f6fc992c7117da1aff4365a2502a8e88d8 local-release-10
```

Expect 11 commits and an empty diff. Use `git show <commit>` to inspect any individual change.

- Local tip `dbfdfeab83df464c2a7993e8b174f18122d83895`
- Release tree `90f4cf42a57e05447c6043bcb43c06d9c82bbfdb`
- Bundle SHA-256 `313916cc9bb26610fd0aa7217d5d6fdafbbd306afa8e94603676d46464e1d99c`

## December 22, 2026

| Commit | UTC | Original subject |
| --- | --- | --- |
| dd1884c | 09:05:23 | Add ButYouSaid browser, Worker and offline engines with verified Gemini routing and tests |
| 1c1978c | 09:40:34 | Audit supplied comparisons, guard against scope errors and add private live test |
| 51d7c25 | 09:45:47 | Generalize actor-based obligations, event-relative notice periods and collective counts |
| f7dad7f | 09:48:23 | Handle compound requirements and qualified counts, record unseen policy tests |
| 1279055 | 09:56:13 | Preserve complex requirements and notice scope with cross-domain regression checks |
| 6473199 | 10:03:22 | Keep compound prohibitions scoped and evaluate two public excerpt sets |
| 2290ab6 | 10:15:37 | Preserve qualifiers and obligations, evaluate frozen build on 100 new excerpts |
| 2bdae37 | 10:47:04 | Generalize scope and prohibition handling and evaluate 100 new public excerpts |
| 5940499 | 11:25:46 | Extend scoped grammar and evaluate frozen release on 100 fresh excerpts |
| 74147f5 | 11:32:58 | Handle scoped rules and evaluate new public excerpts |
| dbfdfea | 11:51:21 | Preserve scoped quantities, coordinated duties and evidence across comparisons |
