# O curl 8.5.0 do Ubuntu 24.04, contra quem o curl da CC-IE003 é conferido.
FROM mirror.gcr.io/library/ubuntu:24.04
RUN apt-get update -qq \
 && apt-get install -y -qq --no-install-recommends curl ca-certificates >/dev/null \
 && rm -rf /var/lib/apt/lists/*
