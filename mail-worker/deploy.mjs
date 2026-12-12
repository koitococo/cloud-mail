import { spawnSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

function required(name, pattern) {
	const value = process.env[name]?.trim();
	if (!value || !pattern.test(value)) {
		console.error(`Missing or invalid build variable: ${name}`);
		process.exit(1);
	}
	return value;
}

const databaseId = required('D1_DATABASE_ID', /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i);
const namespaceId = required('KV_NAMESPACE_ID', /^[a-f\d]{32}$/i);
const bucket = required('R2_BUCKET_NAME', /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/);

// Keep the config beside wrangler.toml so Worker and asset paths resolve unchanged.
const base = readFileSync(new URL('./wrangler.toml', import.meta.url), 'utf8');
const config = new URL(`./wrangler-build-${process.pid}.toml`, import.meta.url);
writeFileSync(config, `${base}
[[d1_databases]]
binding = "db"
database_id = "${databaseId}"

[[kv_namespaces]]
binding = "kv"
id = "${namespaceId}"

[[r2_buckets]]
binding = "r2"
bucket_name = "${bucket}"
`);

try {
	const args = ['exec', 'wrangler', 'deploy', '--config', fileURLToPath(config), ...process.argv.slice(2)];
	const result = spawnSync('pnpm', args, {
		cwd: new URL('.', import.meta.url),
		stdio: 'inherit',
	});
	if (result.error) throw result.error;
	process.exitCode = result.status ?? 1;
} finally {
	unlinkSync(config);
}
