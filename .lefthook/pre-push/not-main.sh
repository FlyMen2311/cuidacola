#!/bin/sh
# Git says on stdin where each ref goes. The current branch does not: `git push origin HEAD:main` leaves from any.
while read -r _ _ remote_ref _; do
  if [ "$remote_ref" = "refs/heads/main" ]; then
    echo "Push a branch and open a pull request instead of pushing to main."
    exit 1
  fi
done
