-- This script runs only when the local PostgreSQL volume is first created.
-- It creates two separate databases for n8n and Evolution API.
CREATE DATABASE n8n;
CREATE DATABASE evolution_api;
