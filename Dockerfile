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
ARG PACKAGE_NAME

WORKDIR /app

COPY nx.json ./
COPY lerna.json ./


COPY package*.json ./

### Services
COPY packages/${PACKAGE_NAME}/package*.json ./packages/${PACKAGE_NAME}/

## lib packages
COPY packages/lib/*/package*.json ./packages/lib/

COPY .npmrc ./
RUN npm install
ADD . ./

RUN npm run build --service=${SERVICE_NAME}
ENV NPM_AUTH_TOKEN=${NPM_AUTH_TOKEN}

# Environment variables for OpenTelemetry
ENV OTEL_TRACES_SAMPLER_ARG="1.0"
ENV OTEL_TRACES_SAMPLER="traceidratio"
ENV OTEL_INSTRUMENTATION_AUTO="true"
ENV OTEL_NODE_RESOURCE_DETECTORS="env,host,os"
ENV OTEL_METRICS_EXPORTER="otlp"
ENV OTEL_TRACES_EXPORTER="otlp"
ENV OTEL_METRIC_EXPORT_INTERVAL="30000"
ENV NODE_OPTIONS="--require @opentelemetry/auto-instrumentations-node/register"

# Copy and set up init script
COPY packages/${PACKAGE_NAME}/init.sh ./packages/${PACKAGE_NAME}/init.sh
RUN chmod +x ./packages/${PACKAGE_NAME}/init.sh

EXPOSE 8080

# Set working directory to the service
WORKDIR /app/packages/${PACKAGE_NAME}