# Centralized Logging

## Overview

Centralized API request logging for MarketHub using
Elasticsearch and Kibana.

## Features

- Automatic HTTP request logging.
- Unique request IDs for request tracking.
- INFO, WARN and ERROR severity levels.
- HTTP status codes and response times.
- Daily Elasticsearch log indices.
- Asynchronous log delivery.
- Retry after temporary Elasticsearch outages.
- Graceful shutdown with pending log delivery.
- Kibana dashboard with seven monitoring panels.

## Requirements

- Node.js
- MySQL
- Elasticsearch 8.15.0
- Kibana 8.15.0

## Configuration

Default Elasticsearch URL:

http://127.0.0.1:9200

Optional environment variable:

ELASTICSEARCH_URL=http://127.0.0.1:9200

## Running the Backend

From the backend directory:

npm install
npm start

## Kibana Dashboard

Import the following file using Kibana Saved Objects:

backend/kibana/markethub-logs-dashboard.ndjson

Navigate to:

Stack Management > Saved Objects > Import

Dashboard name:

MarketHub - System Logs Dashboard

## Test Results

| Test | Result |
|---|---|
| HTTP 200 logging | Passed |
| HTTP 404 logging | Passed |
| HTTP 500 logging | Passed |
| Elasticsearch outage recovery | Passed |
| API availability during outage | Passed |
| Graceful shutdown | Passed |
| Dashboard export | Passed |

Final verification: 49 indexed request logs.

## Limitations

- Pending logs are stored in memory.
- Unexpected process termination may cause log loss.
- Prolonged outages may prevent complete log delivery.
- Production authentication and TLS are required.
- Log retention policies must be configured before production.

## Architecture

Express Middleware
    -> Logging Service
    -> In-Memory Queue
    -> Elasticsearch
    -> Kibana Dashboard
