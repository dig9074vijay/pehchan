#!/bin/bash

BRANCH_NAME=$(git symbolic-ref --short HEAD)

MESSAGE=$(cat $1)
LOWERCASE_MESSAGE=$(echo "$MESSAGE" | tr '[:upper:]' '[:lower:]')

if [[ "$BRANCH_NAME" == "dev_tt" ]] || [[ "$BRANCH_NAME" == "stg_tt" ]]; then
  if [[ $MESSAGE =~ ^ZO-[0-9]+ ]] || [[ $LOWERCASE_MESSAGE =~ ^"merge branch" ]]; then
    exit 0
  else
    echo "ERROR: Commit message should start with a JIRA number (e.g., 'ZO-1234') or 'Merge branch' for branch $BRANCH_NAME."
    exit 1
  fi
else
  if [[ $MESSAGE =~ ^ZO-[0-9]+ ]] || [[ $LOWERCASE_MESSAGE =~ ^"merge branch" ]]; then
    exit 0
  else
    echo "ERROR: Commit message should start with a JIRA number (e.g., 'ZO-1234')."
    exit 1
  fi
fi