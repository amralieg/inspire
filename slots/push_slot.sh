#!/bin/zsh
exec env SLOT_NAME=push SLOT_COUNT=2 UI_SLOT_LIMIT_S=2400 <MAC_HOME>/.claude/inspire-ai/slot.sh "$@"
