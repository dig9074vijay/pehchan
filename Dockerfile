FROM node:20-alpine3.19

RUN apk update \
	&& apk add --no-cache \
		bash \
		git \
		curl \
		openssh-client \
		python3 \
		make \
		g++

ARG NPM_AUTH_TOKEN
ARG SERVICE_NAME

WORKDIR /app

COPY nx.json ./
COPY lerna.json ./


COPY package*.json ./

### Services
COPY apps/${SERVICE_NAME}/package*.json ./apps/${SERVICE_NAME}/

## lib packages
COPY packages/*/package*.json ./packages/

COPY .npmrc ./
RUN npm install
ADD . ./

# Build jwt-utils (and any other shared packages) before the service
RUN npx lerna run build --scope @pehchan/jwt-utils

RUN npm run build --service=${SERVICE_NAME}
ENV NPM_AUTH_TOKEN=${NPM_AUTH_TOKEN}

# Copy and set up init script
COPY apps/${SERVICE_NAME}/init.sh ./apps/${SERVICE_NAME}/init.sh
RUN chmod +x ./apps/${SERVICE_NAME}/init.sh

EXPOSE 8080

# Set working directory to the service
WORKDIR /app/apps/${SERVICE_NAME}