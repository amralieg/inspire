#!/bin/zsh
exec env SLOT_NAME=py SLOT_COUNT=5 UI_SLOT_LIMIT_S=${UI_SLOT_LIMIT_S:-2400} <MAC_HOME>/.claude/inspire-ai/slot.sh "$@"
