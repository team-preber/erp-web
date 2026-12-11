#!/bin/sh
set -eu

script_directory=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
source_hook="$script_directory/prepare-commit-msg"

if [ "$#" -eq 0 ]; then
    set -- .
fi

exit_status=0
for repository in "$@"; do
    if ! repository_root=$(git -C "$repository" rev-parse --show-toplevel); then
        exit_status=1
        continue
    fi
    hook_path=$(git -C "$repository_root" rev-parse --path-format=absolute --git-path hooks/prepare-commit-msg)

    if [ -e "$hook_path" ] || [ -L "$hook_path" ]; then
        if cmp -s "$source_hook" "$hook_path" && [ -x "$hook_path" ]; then
            printf '%s: Jira hook is already installed.\n' "$repository_root"
        else
            printf '%s: existing hook preserved at %s\n' "$repository_root" "$hook_path" >&2
            exit_status=1
        fi
        continue
    fi

    mkdir -p "$(dirname -- "$hook_path")"
    install -m 755 "$source_hook" "$hook_path"
    printf '%s: Jira hook installed.\n' "$repository_root"
done
exit "$exit_status"
