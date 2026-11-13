#!/bin/zsh
exec env SLOT_NAME=ui SLOT_COUNT=3 <MAC_HOME>/.claude/inspire-ai/slot.sh "$@"
