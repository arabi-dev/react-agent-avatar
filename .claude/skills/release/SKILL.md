---
name: release
description: Release a new version of react-agent-avatar to npm - bump the version, push to main, create the matching GitHub release and explain how to approve the staged package. Use only when the user runs /release.
disable-model-invocation: true
---

Release react-agent-avatar. The argument is the new version or a bump keyword: `$ARGUMENTS` (for example `0.2.0`, `patch`, `minor`, `major`). If it is empty, ask which one.

The source of truth is the "Releasing" section of `README.md`. Read it first; if it disagrees with the steps below, follow the README and tell the user this skill is out of date.

Pushing to `main` and creating a GitHub release are public and hard to undo. Show the user what is about to happen and wait for their go-ahead before step 4 and again before step 5.

## Steps

1. **Check the starting point.** The working tree must be clean. Run `git fetch origin` and compare `develop`, `main` and `origin/main`. Report what will ship: `git log --oneline <last tag>..HEAD`. If nothing changed since the last tag, stop and say so.

2. **Verify.** Run `npm run typecheck && npm run lint && npm test && npm run build`. Stop on any failure and show the output.

3. **Bump the version.** Run `npm version <version> --no-git-tag-version`, then commit `package.json` and `package-lock.json` with the message `Release X.Y.Z`. Do not create the tag locally; the GitHub release creates it.

4. **Fast-forward `main` and push.** `develop` reaches `main` by fast-forward, so the two branches end on the same commit with no merge commit. If the release commit is not already on `main`, move `main` to it without switching branches (`git fetch . develop:main`), then push `main` and the branch the release commit was made on. If Git refuses because `main` has commits that branch lacks, stop and ask the user how to reconcile them; do not merge, rebase or force-push on your own.

5. **Create the GitHub release.** The tag must be `v` plus the exact `package.json` version, or the publish job fails:

   ```
   gh release create vX.Y.Z --target main --title vX.Y.Z --notes-file <file>
   ```

   Write the notes as a few plain bullets on what changed for users, as earlier releases do (`gh release view <last tag>`). Show them to the user before creating the release.

6. **Watch the publish workflow.** `gh run watch` on the `publish.yml` run started by the release. If it fails, show the failing step's log.

7. **Hand over the approval.** The workflow only stages the version. Tell the user it becomes public once they approve it on npmjs.com, or with:

   ```
   npx npm@latest stage list
   npx npm@latest stage approve <stage-id>
   ```

   Do not approve it yourself.

## Report

Finish with the version, the release URL, the workflow result, and a reminder that the staged version still needs approval.
