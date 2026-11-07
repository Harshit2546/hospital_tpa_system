# ADR 0007: Unified Storage Adapter & Co-Located Docker Volume Synchronization

## Status
Accepted

## Context
A major operational dilemma exists when deploying clinical hospital software:
1. **Reviewer Friction Trap**: If the system strictly requires cloud AWS S3 storage, any evaluator or developer running the codebase locally is blocked without an active AWS account, IAM keys, and an S3 bucket in Mumbai (`ap-south-1`).
2. **State Drift & Ghost Object Trap**: If PostgreSQL is wiped or reset on a container restart (`docker compose down -v`), but files reside in remote S3, relational records and file keys desynchronize. The database will point to missing objects, while the cloud accumulates orphaned ghost files.

We needed a storage architecture that guarantees zero reviewer friction, identical lifecycle synchronization between database and documents, and zero-code-change cloud deployability.

## Decision
We implemented the **Unified Storage Adapter Pattern** paired with **Co-Located Docker Named Volumes**:

1. **Storage Adapter Interface (`src/lib/storage/index.ts`)**:
   - A single uniform interface `StorageProvider` (`put`, `get`, `getUrl`, `delete`, `listKeys`).
   - Default driver: `LocalVolumeStorageProvider` writes authentic binary buffers to `/app/uploads/documents`.
   - Production driver: `S3StorageProvider` streams to AWS S3 (`ap-south-1`) with server-side KMS encryption.
2. **Co-Located Docker Volumes**:
   - In `docker-compose.yml`, the PostgreSQL service mounts `pgdata:/var/lib/postgresql/data`, while the Next.js service mounts `docdata:/app/uploads/documents`.
   - **Shared Lifecycle**:
     - Standard restart (`docker compose up`): Both relational data and uploaded documents persist.
     - Complete reset (`docker compose down -v`): Both volumes are destroyed simultaneously, eliminating state drift.
     - Seeding: `docker-entrypoint.sh` executes database seeding and file initialization in tandem.

## Consequences
- Reviewers can run the full clinical operating system locally via `docker compose up --build` with **zero AWS credentials**.
- Uploaded files are preserved byte-for-byte and streamed directly in `/api/documents/[id]/view`.
- Cloud deployment only requires setting `STORAGE_DRIVER=s3` and bucket credentials without modifying any application business logic.
