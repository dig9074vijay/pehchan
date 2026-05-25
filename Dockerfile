FROM node:24.1-alpine

# Build/runtime deps:
#  - bash, git, curl, openssh-client: tooling used by npm/lerna/scripts
#  - python3, make, g++: required to build native node modules
#  - libc6-compat: glibc shim so prebuilt linux-x64-gnu binaries can still load if needed
RUN apk update \
	&& apk add --no-cache \
		bash \
		git \
		curl \
		openssh-client \
		python3 \
		py3-setuptools \
		make \
		g++ \
		libc6-compat

ARG NPM_AUTH_TOKEN
ARG SERVICE_NAME

ENV NPM_AUTH_TOKEN=${NPM_AUTH_TOKEN}
ENV NX_DAEMON=false

WORKDIR /app

COPY nx.json ./
COPY lerna.json ./


COPY package*.json ./

### Services
COPY apps/${SERVICE_NAME}/package*.json ./apps/${SERVICE_NAME}/

## lib packages
COPY packages/*/package*.json ./packages/

COPY .npmrc ./
# Alpine is musl-based; the lockfile (generated on macOS) omits Linux
# platform-specific Nx binaries. Using --ignore-scripts skips the NX
# post-install native-binary check and @parcel/watcher source compilation
# (both have JS fallbacks). We then install the arch-specific NX musl
# binary explicitly so lerna/nx can load it at runtime.
# See https://github.com/npm/cli/issues/4828
RUN npm install --ignore-scripts
ADD . ./

# Build shared packages then the target service in a single RUN step so
# NX's cache machine-ID is consistent (each RUN runs in a fresh container).
RUN npx lerna run build --scope @pehchan/jwt-utils && \
    npm run build --service=${SERVICE_NAME}

# Copy and set up init script
COPY apps/${SERVICE_NAME}/init.sh ./apps/${SERVICE_NAME}/init.sh
RUN chmod +x ./apps/${SERVICE_NAME}/init.sh

EXPOSE 8080

# Set working directory to the service
WORKDIR /app/apps/${SERVICE_NAME}