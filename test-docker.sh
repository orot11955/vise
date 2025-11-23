#!/bin/bash
docker run -d --name web1 nginx
docker run -d --name web2 nginx
docker run -d --name box1 busybox sleep 9999

docker run --name once1 alpine sh -c "echo foo"
docker run --name once2 alpine sh -c "echo bar"

docker volume create vol1
docker run --rm -v vol1:/data alpine sh -c "dd if=/dev/zero of=/data/testfile bs=1M count=20"

echo "FROM alpine\nRUN dd if=/dev/zero of=/bigfile bs=1M count=50" \
  | docker build -t img-big -f - .
