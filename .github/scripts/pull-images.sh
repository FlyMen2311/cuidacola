#!/usr/bin/env bash
# Pulls the images the pipeline needs before anything asks for them. Docker Hub now and then
# answers 500 to the runners, or rejects the account they come signed in with. This tries with that
# account, then without any, and then Google's mirror of the same image, tagged with the original
# name so every later `docker pull` or `docker compose` finds it here.
set -u

images=(
  postgis/postgis:18-3.7-alpine
  dxflrs/garage:v2.6.0
  axllent/mailpit:v1.35.0
  testcontainers/ryuk:0.14.0
  node:24-slim
)

# An empty configuration: no account.
anonymous=$(mktemp -d)

pull() {
  local image="$1"
  for attempt in 1 2 3; do
    docker pull --quiet "$image" >/dev/null && return 0
    DOCKER_CONFIG="$anonymous" docker pull --quiet "$image" >/dev/null && return 0
    sleep $((attempt * 5))
  done
  echo "Docker Hub failed for $image, using the mirror"
  docker pull --quiet "mirror.gcr.io/$image" >/dev/null && docker tag "mirror.gcr.io/$image" "$image"
}

status=0
for image in "${images[@]}"; do
  pull "$image" || { echo "::error::could not pull $image"; status=1; }
done
exit $status
