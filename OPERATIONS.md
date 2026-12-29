# Operating stockpilot

## Single-host deployment

Use one instance per SQLite file. The container runs as an unprivileged user with a read-only application filesystem. Compose mounts a persistent volume at /data and publishes only on host loopback. Docker builds run the test suite before starting the application.

1. Supply OPERATOR_PASSWORD through the runtime environment or an untracked .env file. Choose a unique random ASCII value of at least 16 characters. Optionally set a separate VIEWER_PASSWORD. Do not put secrets in the image or commit them.
2. Run `docker compose up --build -d` then `docker compose ps`. Check `curl -f http://127.0.0.1:8102/healthz`. The health endpoint is public. The root and API should challenge unauthenticated requests.
3. Visit http://127.0.0.1:8102 on the host. Use the **operator** login for changes or **viewer** for read-only API access. These are shared HTTP Basic accounts. Browsers may remember credentials until closed.
4. Before network exposure, put a TLS reverse proxy with rate limiting and an access allowlist in front. Keep the container port private. Do not expose the local demo command. APP_ENV=production requires credentials and binds all interfaces inside the container.
5. Rotate passwords by recreating the container with new environment values. Monitor restart counts, HTTP errors and free disk space. Health checks alone do not validate business workflows.

## Recovery

Take a verified backup before upgrading. Use SQLite online backup from a trusted maintenance environment or stop the service and snapshot the entire volume, including WAL files. Keep encrypted snapshots outside the host. Restore to a fresh volume, restore file ownership, run SQLite integrity_check and test reads and writes before switching traffic. Keep the prior image and pre-upgrade volume available together.

## Boundaries

This is a single-workspace reference implementation. A new database includes fictional records in all modes. Provision and validate a separate dataset before real use. Do not mix sample and customer data. Shared accounts do not provide per-person attribution or MFA. Request receipts are retained with the database and include request contents. Define retention and deletion policies before collecting personal information. Full snapshots suit modest datasets. Add pagination, individual identities and load testing before a large rollout.

## UI credits

Inter from @fontsource-variable/inter 6.0.1 and selected Lucide icons from lucide-static 1.96.0 are bundled locally. Redistribution notices are in static/.
