#!/usr/bin/env bash
# Release the plugin: check, build, tag and publish a version. (Adapted from Neon Work's tools/release.sh;
# the plugin's name, id and manifest path come from tools/files.json and the manifest, so it isn't tied to one repo.)
#
#   tools/release.sh patch | minor | major | X.Y.Z [--dry-run] [--yes] [--no-push]
#   tools/release.sh current
#   tools/release.sh retry [X.Y.Z] [--dry-run] [--yes]
#
#   patch       the next version after the latest release tag: 0.3.5 → 0.3.6 (minor → 0.4.0, major → 1.0.0)
#   X.Y.Z       that version. Default: the version in the manifest. If it differs from the manifest, the manifest
#               and versions.json are set to it and committed ("Release X.Y.Z").
#   current     show the manifest version, the latest release and its state, commits since, and the next versions
#   retry       for a release whose GitHub side went wrong (a failed or stuck workflow run): publishes the draft if
#               there is one, otherwise pushes the tag again (deleting it on GitHub first), which starts the
#               workflow afresh; for a published release that npm hasn't got, approves the staged version, or
#               runs the npm workflow again when nothing is staged.
#               Default: the latest release tag. Nothing is rebuilt or retagged.
#   --dry-run   run the checks and the build, then say what would happen; change nothing, push nothing
#   --yes       don't ask before changing the version, tagging or pushing
#   --no-push   stop after tagging (to push later, run it again without --no-push)
#
# Needs docs/release-notes/VERSION.md (its text becomes the GitHub release notes) and a GitHub remote "origin"
# (tools/setup-repo.sh sets that up).
#   1. checks: a clean working tree, the release notes, the unit tests, the build and tools/check.mjs
#   2. the version in the manifest and versions.json (only when VERSION differs)
#   3. the sample vault's copy of the plugin, committed if it is tracked and changed; the web app page,
#      web/threat-modelling.html, built and committed if it changed (installs Pele and Lucide with npm if need be)
#   4. main fast-forwarded to this branch (main must not have commits this branch lacks)
#   5. an annotated tag VERSION on this commit
#   6. push main, this branch and the tag to origin
#   7. the GitHub release: pushing the tag starts GitHub Actions (.github/workflows/release.yml), which builds, tests,
#      attests main.js, manifest.json, styles.css and the web app page (threat-modelling.html) and drafts the release;
#      this script then publishes that draft
#      with the GitHub CLI (gh) when it is installed and signed in, or says where to publish it on github.com
#   8. npm: publishing the release starts .github/workflows/npm.yml, which stages the command-line toolkit
#      (threat-modelling) at the same version on npm, with npm's trusted publishing; this script waits for it and
#      offers to approve it (npm stage approve, which asks for your two-factor code), or says how to on npmjs.com.
#      Approving needs npm 11.15 or later, signed in (npm login). retry approves it, or stages it again if it failed.
# Safe to run again with the same version: steps already done (version set, tag on this commit, release made) are
# skipped. If GitHub's side fails after the tag is pushed, use retry: running it again doesn't restart the workflow.
set -euo pipefail

cd "$(dirname "$0")/.."

DRY=0
YES=0
PUSH=1
VERSION=''
MODE=''
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --yes | -y) YES=1 ;;
    --no-push) PUSH=0 ;;
    -h | --help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;;
    -*) echo "Unknown option: $a (see --help)" >&2; exit 2 ;;
    current | retry) [ -z "$MODE" ] || { echo "Give one of current or retry (see --help)" >&2; exit 2; }; MODE="$a" ;;
    *) VERSION="$a" ;;
  esac
done

[ -d .git ] || { echo "Stopped: not a git repo yet: run tools/setup-repo.sh first" >&2; exit 1; }

say() { printf '\n== %s\n' "$*"; }
fail() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
# run a command that changes something (shown, or only described with --dry-run)
run() {
  if [ "$DRY" = 1 ]; then printf '   would run: %s\n' "$*"; else printf '   + %s\n' "$*"; "$@"; fi
}
ask() {
  [ "$YES" = 1 ] || [ "$DRY" = 1 ] && return 0
  local r
  read -r -p "   $1 [y/N] " r
  [[ "$r" =~ ^[Yy] ]] || fail "not confirmed"
}

MANIFEST=$(node -p "require('./tools/files.json').manifest")
ID=$(node -p "require('./$MANIFEST').id")
NAME=$(node -p "require('./$MANIFEST').name")
CURRENT=$(node -p "require('./$MANIFEST').version")
MINAPP=$(node -p "require('./$MANIFEST').minAppVersion")
DIST="dist/$ID"
SAMPLE="sample vault/.obsidian/plugins/$ID"
BRANCH=$(git rev-parse --abbrev-ref HEAD)
# logs go in a folder of this run's own (never a fixed name: a log left by another run, or one this user can't
# write, would make a step fail without a word); removed when the run succeeds, kept when it stops, for its log
TMP=$(mktemp -d "${TMPDIR:-/tmp}/$ID-release.XXXXXX") || { echo "Stopped: can't make a folder for the logs" >&2; exit 1; }
trap 'rc=$?; [ "$rc" = 0 ] && rm -rf "$TMP"; exit "$rc"' EXIT
REPO=$(git remote get-url origin 2>/dev/null | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##' || true)

# the latest release tag (X.Y.Z, highest version), or nothing
latest_tag() { git tag -l | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1 || true; }
# the commit a tag points to on GitHub, nothing if it isn't there, or "?" if GitHub can't be reached
remote_tag() {
  local out
  out=$(git ls-remote --tags origin "refs/tags/$1" "refs/tags/$1^{}" 2>/dev/null) || { echo '?'; return 0; }
  { printf '%s\n' "$out" | grep '\^{}$' || printf '%s\n' "$out"; } | head -1 | cut -f1
}
have_gh() { command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; }
# the GitHub release for a tag: published, draft, none, or unknown (without a signed-in gh)
release_state() {
  have_gh || { echo unknown; return; }
  gh release view "$1" --json isDraft --jq 'if .isDraft then "draft" else "published" end' 2>/dev/null || echo none
}
# whether npm has the toolkit at this version: yes, no, or ? when npm isn't installed or can't be reached
npm_state() {
  command -v npm >/dev/null || { echo '?'; return; }
  local v
  # a version npm hasn't got is an error (E404), as is npm being unreachable: tell them apart
  if v=$(timeout 20 npm view "threat-modelling@$1" version 2>&1); then [ "$v" = "$1" ] && echo yes || echo no
  elif grep -q E404 <<<"$v"; then echo no
  else echo '?'; fi
}
# the stage id of threat-modelling VERSION waiting for approval on npm, or nothing (npm stage needs npm 11.15 or
# later, signed in; a staged item is { id, packageName, version, tag, … })
npm_staged_id() {
  command -v npm >/dev/null || return 0
  timeout 30 npm stage list threat-modelling --json 2>/dev/null | node -e '
    let s = "";
    process.stdin.on("data", (d) => (s += d)).on("end", () => {
      try {
        const m = JSON.parse(s).find((x) => x.packageName === "threat-modelling" && x.version === process.argv[1]);
        if (m) process.stdout.write(String(m.id));
      } catch {}
    });' "$1" || true
}
# npm: wait for the npm workflow to stage threat-modelling VERSION, then offer to approve it
npm_approve() {
  say "npm"
  [ "$(npm_state "$VERSION")" = yes ] && { echo "   threat-modelling $VERSION is on npm already"; return 0; }
  # npm never publishes by itself: the workflow only stages the version, and someone has to approve it
  cat <<EOF
   ┌─ npm doesn't publish threat-modelling $VERSION by itself ───────────────────────────────
   │ Once it is staged, go to https://www.npmjs.com/package/threat-modelling, wait for its
   │ checks to finish, then approve the staged version (two-factor sign-in).
   └─────────────────────────────────────────────────────────────────────────────────────
EOF
  if [ "$DRY" = 1 ]; then echo "   would wait for the npm workflow to stage threat-modelling $VERSION, then offer to approve it"; return 0; fi
  echo "   waiting for the npm workflow to stage threat-modelling $VERSION (a few minutes)…"
  local id='' r=y
  for _ in $(seq 1 30); do
    id=$(npm_staged_id "$VERSION")
    [ -n "$id" ] && break
    sleep 10
  done
  if [ -n "$id" ]; then
    [ "$YES" = 1 ] || read -r -p "   Approve threat-modelling $VERSION on npm? npm asks for your two-factor code [y/N] " r
    if [[ "$r" =~ ^[Yy] ]]; then run npm stage approve "$id" && return 0; fi
  fi
  cat <<EOF
   threat-modelling $VERSION isn't approved yet. Approve it here (npm 11.15 or later, signed in with npm login):
     npm stage list threat-modelling
     npm stage approve <id>
   or on npmjs.com, under the package's staged versions:
     https://www.npmjs.com/package/threat-modelling
   If nothing is staged, the npm run may have failed; tools/release.sh retry $VERSION runs it again. The runs:
     https://github.com/$REPO/actions
EOF
}
LAST=$(latest_tag)

# ---- current: where things stand, then stop
if [ "$MODE" = current ]; then
  say "$NAME"
  echo "   manifest:        $CURRENT (branch $BRANCH)"
  if [ -z "$LAST" ]; then
    echo "   latest release:  none tagged yet"
    exit 0
  fi
  echo "   latest release:  $LAST, tagged $(git log -1 --format=%cs "$LAST") on $(git log --oneline -1 "$LAST")"
  r=$(remote_tag "$LAST")
  if [ "$r" = '?' ]; then echo "   on GitHub:       can't tell: GitHub can't be reached"
  elif [ -z "$r" ]; then echo "   on GitHub:       the tag isn't there yet: finish with tools/release.sh retry"
  elif [ "$r" != "$(git rev-list -n 1 "$LAST")" ]; then echo "   on GitHub:       the tag is on a different commit there"
  else
    case "$(release_state "$LAST")" in
      published)
        echo "   on GitHub:       released"
        case "$(npm_state "$LAST")" in
          yes) echo "   on npm:          threat-modelling $LAST" ;;
          no) echo "   on npm:          not yet (staged, waiting for approval?): tools/release.sh retry" ;;
          *) echo "   on npm:          can't tell: npm isn't installed or can't be reached" ;;
        esac
        ;;
      draft) echo "   on GitHub:       a draft, not yet published: tools/release.sh retry" ;;
      none) echo "   on GitHub:       tagged, but no release: tools/release.sh retry" ;;
      *) echo "   on GitHub:       tagged (sign in with \"gh auth login\" to see the release itself)" ;;
    esac
  fi
  echo "   since then:      $(git rev-list --count "$LAST"..HEAD) commit(s) on $BRANCH"
  IFS=. read -r MA MI PA <<<"$LAST"
  echo "   next:            patch $MA.$MI.$((PA + 1)), minor $MA.$((MI + 1)).0, major $((MA + 1)).0.0"
  [ -f "docs/release-notes/$MA.$MI.$((PA + 1)).md" ] && echo "   release notes for $MA.$MI.$((PA + 1)) are written"
  exit 0
fi

# ---- patch, minor, major: the next version after the latest release tag
case "$VERSION" in
  patch | minor | major)
    [ -n "$LAST" ] || fail "no release tag yet: give the first version, e.g. tools/release.sh 0.1.0"
    r=$(remote_tag "$LAST")
    [ "$r" != '?' ] || fail "GitHub can't be reached, so the latest release can't be checked"
    [ -n "$r" ] || fail "$LAST is tagged here but not on GitHub: finish it first with tools/release.sh retry"
    IFS=. read -r MA MI PA <<<"$LAST"
    case "$VERSION" in
      patch) VERSION="$MA.$MI.$((PA + 1))" ;;
      minor) VERSION="$MA.$((MI + 1)).0" ;;
      major) VERSION="$((MA + 1)).0.0" ;;
    esac
    ;;
esac

# the GitHub release (step 7, and all that retry does after the tag): wait for the draft, then publish it
publish_release() {
  say "GitHub release"
  if have_gh; then
    echo "   waiting for GitHub Actions to draft the release (a few minutes)…"
    local state=''
    for _ in $(seq 1 60); do
      state=$(gh release view "$VERSION" --json isDraft --jq 'if .isDraft then "draft" else "published" end' 2>/dev/null || true)
      [ -n "$state" ] && break
      [ "$DRY" = 1 ] && break
      sleep 10
    done
    case "$state" in
      published) echo "   already published" ;;
      draft)
        ask "Publish the draft release $NAME $VERSION?"
        run gh release edit "$VERSION" --draft=false --latest
        npm_approve
        ;;
      *) if [ "$DRY" = 1 ]; then echo "   would publish the draft once GitHub Actions has made it"; else printf '   no draft yet: check the runs, then run tools/release.sh retry %s\n     https://github.com/%s/actions\n' "$VERSION" "$REPO"; fi ;;
    esac
  else
    cat <<EOF
   GitHub Actions is drafting the release now:
     https://github.com/$REPO/actions
   It builds, tests, attests
   main.js, manifest.json, styles.css and threat-modelling.html, and drafts "$NAME $VERSION" with them and the notes.
   When it has finished (a few minutes):
     1. open the releases page:
          https://github.com/$REPO/releases
     2. edit the draft "$NAME $VERSION" (by github-actions)
     3. tick "Set as the latest release" and click Publish release
   If the run fails or stays queued: tools/release.sh retry $VERSION
   Don't make a release by hand as well: GitHub then has two for the same tag.
   (With the GitHub CLI installed and signed in, "gh auth login", this script publishes the draft itself.)
EOF
  fi
  say "Done: $NAME $VERSION"
}

# ---- retry: the GitHub side of a release that is already tagged
if [ "$MODE" = retry ]; then
  VERSION=${VERSION:-$LAST}
  [ -n "$VERSION" ] || fail "no release tag to retry"
  git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null || fail "$VERSION isn't tagged here: release it with tools/release.sh $VERSION"
  say "Retry $NAME $VERSION$([ "$DRY" = 1 ] && echo ', dry run')"
  git remote get-url origin >/dev/null 2>&1 || fail "no GitHub remote"
  LOCAL=$(git rev-list -n 1 "$VERSION")
  REMOTE=$(remote_tag "$VERSION")
  [ "$REMOTE" != '?' ] || [ "$DRY" = 1 ] || fail "GitHub can't be reached"
  state=$(release_state "$VERSION")
  case "$state" in
    published)
      echo "   $NAME $VERSION is already published on GitHub"
      case "$(npm_state "$VERSION")" in
        yes) echo "   and threat-modelling $VERSION is on npm: nothing to retry" ;;
        no)
          if [ -n "$(npm_staged_id "$VERSION")" ]; then
            npm_approve
          else
            ask "Nothing is staged for threat-modelling $VERSION on npm. Run the npm workflow for it again?"
            # from this branch's copy of the workflow (GitHub would otherwise run main's, which a fix may not be on yet)
            run gh workflow run npm.yml --ref "$BRANCH" -f tag="$VERSION"
            npm_approve
          fi
          ;;
        *) printf "   npm can't be checked from here: see the npm run\n     https://github.com/%s/actions\n" "$REPO" ;;
      esac
      exit 0
      ;;
    draft) echo "   the draft is there"; publish_release; exit 0 ;;
    unknown)
      echo "   Without a signed-in GitHub CLI this can't see the release. Check the releases page first:"
      echo "     https://github.com/$REPO/releases"
      echo "   if a draft $VERSION is there, publish it there (or delete it if it is incomplete) instead of retrying."
      ;;
  esac
  # make sure main and the branch are up there, then push the tag afresh, which starts the workflow again
  REFS=(main)
  [ "$BRANCH" != main ] && REFS+=("$BRANCH")
  if [ -n "$REMOTE" ]; then
    [ "$REMOTE" = "$LOCAL" ] || echo "   note: GitHub's $VERSION is on another commit; it will move to $(git log --oneline -1 "$LOCAL")"
    ask "Delete tag $VERSION on GitHub and push it again, to start the Release workflow afresh?"
    run git push origin "${REFS[@]}"
    run git push origin ":refs/tags/$VERSION"
  else
    ask "Push ${REFS[*]} and tag $VERSION to GitHub?"
    run git push origin "${REFS[@]}"
  fi
  run git push origin "refs/tags/$VERSION"
  publish_release
  exit 0
fi

VERSION=${VERSION:-$CURRENT}
NOTES="docs/release-notes/$VERSION.md"

say "$NAME $VERSION (manifest: $CURRENT, branch: $BRANCH)$([ "$DRY" = 1 ] && echo ', dry run')"

# ---- 1. checks
say "Checks"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "'$VERSION' isn't a release version (X.Y.Z; betas aren't released)"
[ "$BRANCH" != HEAD ] || fail "not on a branch"
[ -z "$(git status --porcelain)" ] || { git status --short; fail "the working tree has changes: commit or stash them first"; }
[ -f "$NOTES" ] || fail "no release notes for $VERSION: write $NOTES first"
git remote get-url origin >/dev/null 2>&1 || fail "no GitHub remote: run tools/setup-repo.sh first"
if git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null; then
  # a run that stopped after tagging can carry on; a tag on another commit means this version is out already
  TAGGED=$(git rev-list -n 1 "$VERSION")
  [ "$TAGGED" = "$(git rev-parse HEAD)" ] || fail "$VERSION is already tagged, on $(git log --oneline -1 "$TAGGED"): release the next one (tools/release.sh patch), or tools/release.sh retry if its GitHub side went wrong"
fi
# main must be able to move forward to this commit (checked now, before anything changes)
HAS_MAIN=0
git rev-parse -q --verify refs/heads/main >/dev/null && HAS_MAIN=1
if [ "$PUSH" = 1 ]; then git fetch -q origin || fail "can't reach origin (git fetch)"; fi
if git rev-parse -q --verify refs/remotes/origin/main >/dev/null; then
  git merge-base --is-ancestor origin/main HEAD || fail "origin/main has commits this branch lacks: merge them in first"
fi
if [ "$HAS_MAIN" = 1 ] && [ "$BRANCH" != main ]; then
  git merge-base --is-ancestor main HEAD || fail "main has commits this branch lacks: merge main into $BRANCH first"
fi
echo "   release notes: $NOTES"
echo "   unit tests…"
# the TAP reporter on every Node version (newer ones default to "spec", whose lines the greps below don't match)
node --test --test-reporter=tap test/*.test.mjs >"$TMP/$ID-release-tests.txt" 2>&1 || { grep -E '^not ok|^# (pass|fail)' "$TMP/$ID-release-tests.txt"; fail "unit tests failed (all output: $TMP/$ID-release-tests.txt)"; }
grep -E '^# (pass|fail)' "$TMP/$ID-release-tests.txt" | sed 's/^/   /' || true
if [ -x node_modules/.bin/eslint ]; then
  echo "   lint…"
  node_modules/.bin/eslint . >"$TMP/$ID-release-lint.txt" 2>&1 || { tail -20 "$TMP/$ID-release-lint.txt"; fail "eslint found problems (all output: $TMP/$ID-release-lint.txt)"; }
else
  echo "   lint skipped: eslint isn't installed (npm ci)"
fi

# ---- 2. the version
if [ "$CURRENT" != "$VERSION" ]; then
  say "Version $CURRENT → $VERSION"
  ask "Set the version to $VERSION and commit?"
  if [ "$DRY" = 1 ]; then
    echo "   would set $MANIFEST and versions.json to $VERSION (minAppVersion $MINAPP), build and commit \"Release $VERSION\""
  else
    node -e "
      const fs = require('fs');
      const m = JSON.parse(fs.readFileSync('$MANIFEST', 'utf8'));
      m.version = '$VERSION';
      fs.writeFileSync('$MANIFEST', JSON.stringify(m, null, 2) + '\n');
      const v = JSON.parse(fs.readFileSync('versions.json', 'utf8'));
      v['$VERSION'] = m.minAppVersion;
      fs.writeFileSync('versions.json', JSON.stringify(v, null, 2) + '\n');"
  fi
fi

say "Build"
node tools/build.mjs | tail -1 | sed 's/^/   /'
node tools/check.mjs dist >"$TMP/$ID-release-check.txt" 2>&1 || { tail -20 "$TMP/$ID-release-check.txt"; fail "tools/check.mjs found problems"; }
tail -1 "$TMP/$ID-release-check.txt" | sed 's/^/   /'
if [ "$DRY" = 0 ]; then
  BUILT=$(node -p "require('./$DIST/manifest.json').version")
  [ "$BUILT" = "$VERSION" ] || fail "the build says $BUILT, not $VERSION"
fi
if [ "$CURRENT" != "$VERSION" ] && [ "$DRY" = 0 ]; then
  node tools/map.mjs >/dev/null
  run git add "$MANIFEST" manifest.json versions.json MAP.md
  run git commit -q -m "Release $VERSION"
fi

# ---- 3. the sample vault
if [ -d "$SAMPLE" ]; then
  say "Sample vault"
  if git check-ignore -q "$SAMPLE/main.js"; then
    echo "   the build keeps its copy up to date (not tracked by git)"
  elif [ "$DRY" = 1 ]; then
    echo "   would copy main.js, styles.css and manifest.json from $DIST and commit them if they changed"
  else
    cp "$DIST/main.js" "$DIST/styles.css" "$DIST/manifest.json" "$SAMPLE/"
    if [ -n "$(git status --porcelain -- "$SAMPLE")" ]; then
      run git add -- "$SAMPLE"
      run git commit -q -m "Sample vault: plugin build $VERSION"
    else
      echo "   already up to date"
    fi
  fi
fi

# ---- 3b. the web app page, kept in the repo for anyone who clones it (the release has it too, built by GitHub Actions)
WEB="web/threat-modelling.html"
say "Web app page"
if [ ! -f node_modules/pele/dist/pele.global.js ] || [ ! -f node_modules/lucide-static/icon-nodes.json ]; then
  echo "   installing Pele and Lucide (npm ci, from package-lock.json), which the page is built with"
  npm ci --omit=optional >"$TMP/$ID-release-npm.txt" 2>&1 || { tail -5 "$TMP/$ID-release-npm.txt"; fail "npm ci failed (all output: $TMP/$ID-release-npm.txt)"; }
fi
node tools/build-web.mjs | tail -1 | sed 's/^/   /'
if [ "$DRY" = 1 ]; then
  echo "   would copy dist/web/index.html to $WEB and commit it if it changed"
else
  mkdir -p "$(dirname "$WEB")"
  cp dist/web/index.html "$WEB"
  if [ -n "$(git status --porcelain -- "$WEB")" ]; then
    run git add -- "$WEB"
    run git commit -q -m "Web app page: build $VERSION"
  else
    echo "   already up to date"
  fi
fi

# ---- 4. main
say "main"
if [ "$BRANCH" != main ] && [ "$HAS_MAIN" = 0 ]; then
  echo "   no local main yet: made here"
  run git branch main HEAD
elif [ "$BRANCH" != main ]; then
  if [ "$(git rev-parse main)" = "$(git rev-parse HEAD)" ]; then
    echo "   main is already here"
  else
    echo "   main moves forward from $(git log --oneline -1 main) to this commit ($(git rev-list --count main..HEAD) commits)"
    run git branch -f main HEAD
  fi
else
  echo "   on main"
fi

# ---- 5. the tag
say "Tag $VERSION"
if git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null && [ "$(git rev-list -n 1 "$VERSION")" = "$(git rev-parse HEAD)" ]; then
  echo "   already on this commit"
else
  ask "Tag $(git log --oneline -1 HEAD) as $VERSION?"
  TITLE=$(head -1 "$NOTES" | sed -E 's/^# *//; s/ *[—-]+ *release notes$//I')
  run git tag -a "$VERSION" -m "${TITLE:-$NAME $VERSION}"
fi

# ---- 6. push
if [ "$PUSH" = 0 ]; then
  say "Not pushed (--no-push). To finish: tools/release.sh $VERSION"
  exit 0
fi
say "Push"
REFS=(main)
[ "$BRANCH" != main ] && REFS+=("$BRANCH")
ask "Push ${REFS[*]} and tag $VERSION to origin?"
run git push origin "${REFS[@]}"
run git push origin "refs/tags/$VERSION"

# ---- 7. the GitHub release
# Pushing the tag starts .github/workflows/release.yml: GitHub Actions builds, tests, attests the files and drafts the
# release "NAME VERSION" with them and the release notes. Only publishing the draft is left; never make a second
# release by hand (GitHub then has two for the same tag).
publish_release
