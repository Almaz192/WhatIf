# What If: окружение. Запуск (из папки WhatIf):  source tools/env.sh
# Общие инструменты (ffmpeg, Blender, временная папка Remotion <ROOT>/remotion-tmp) — из соседнего набора
# <ROOT>/Generations (все каналы лежат рядом в одной папке <ROOT>).
WI_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$WI_ROOT/../Generations/tools/env.sh"
export WI_ROOT
