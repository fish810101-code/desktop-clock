#!/bin/bash
export LIBVA_DRIVER_NAME=i965
cd /home/jimmy/desktop-clock
npx electron . --no-sandbox --disable-gpu
