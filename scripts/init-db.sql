-- Initial database setup for local development
-- This file is automatically run when PostgreSQL container starts

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- You can add additional initialization scripts here
-- For example, create specific schemas or initial data

\c auth_db;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE auth_db TO postgres;
