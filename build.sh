#!/bin/bash
export NEXT_TELEMETRY_DISABLED=1
export NODE_OPTIONS="--max-old-space-size=384"
export UV_THREADPOOL_SIZE=2
cd /home/xjagmwxs/reveal-iq
node /home/xjagmwxs/nodevenv/reveal-iq/20/lib/node_modules/next/dist/bin/next build
echo "Build exit code: $?"