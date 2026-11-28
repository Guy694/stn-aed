import 'dotenv/config';

import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { spawnSync } from 'child_process';

const requiredEnv = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missing = requiredEnv.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`Missing required DB environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const migrations = [
  'database/migrations/001_runtime_tables.sql',
  'database/migrations/002_registration_email_positions.sql',
  'database/migrations/003_security_event_logs.sql',
  'database/migrations/004_health_station_survey_columns.sql',
  'database/migrations/005_thaid_login.sql',
  'database/migrations/006_app_settings.sql',
  'database/migrations/007_user_facility_and_report_reporter.sql',
];

const runnerMode = (process.env.DB_MIGRATION_RUNNER || 'auto').trim().toLowerCase();
const dockerContainer = (
  process.env.DB_DOCKER_CONTAINER ||
  process.env.MYSQL_DOCKER_CONTAINER ||
  process.env.MYSQL_CONTAINER ||
  ''
).trim();
const dockerService = (
  process.env.DB_DOCKER_SERVICE ||
  process.env.MYSQL_DOCKER_SERVICE ||
  process.env.MYSQL_SERVICE ||
  ''
).trim();

function commandExists(command, args = ['--version']) {
  const result = spawnSync(command, args, { stdio: 'ignore' });
  return !result.error && result.status === 0;
}

function mysqlArgs({ host, port }) {
  return [
    '--default-character-set=utf8mb4',
    '-h',
    host,
    '-P',
    port,
    '-u',
    process.env.DB_USER,
    process.env.DB_NAME,
  ];
}

function hostMysqlCommand() {
  if (!commandExists('mysql')) return null;
  return {
    command: 'mysql',
    args: mysqlArgs({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || '3306',
    }),
    label: 'host mysql CLI',
  };
}

function dockerContainerCommand(containerName) {
  if (!containerName || !commandExists('docker')) return null;
  return {
    command: 'docker',
    args: [
      'exec',
      '-i',
      '-e', 'MYSQL_PWD',
      containerName,
      'mysql',
      ...mysqlArgs({
        host: process.env.DB_DOCKER_HOST || '127.0.0.1',
        port: process.env.DB_DOCKER_PORT || '3306',
      }),
    ],
    label: `docker container ${containerName}`,
  };
}

function dockerComposeCommand(serviceName) {
  if (!serviceName || !commandExists('docker')) return null;
  return {
    command: 'docker',
    args: [
      'compose',
      'exec',
      '-T',
      serviceName,
      'mysql',
      ...mysqlArgs({
        host: process.env.DB_DOCKER_HOST || '127.0.0.1',
        port: process.env.DB_DOCKER_PORT || '3306',
      }),
    ],
    label: `docker compose service ${serviceName}`,
  };
}

function detectDockerContainerCommand() {
  if (!commandExists('docker')) return null;

  const result = spawnSync('docker', ['ps', '--format', '{{.Names}}\t{{.Image}}'], {
    encoding: 'utf8',
  });
  if (result.error || result.status !== 0) return null;

  const matches = result.stdout
    .split('\n')
    .map((line) => line.trim().split('\t'))
    .filter(([name, image]) => name && /(^|[/:])(mysql|mariadb)(:|$)/i.test(image || ''));

  if (matches.length === 1) {
    return dockerContainerCommand(matches[0][0]);
  }

  if (matches.length > 1) {
    const names = matches.map(([name, image]) => `${name} (${image})`).join(', ');
    console.error(`Multiple MySQL-like Docker containers found: ${names}`);
    console.error('Set DB_DOCKER_CONTAINER to the container name you want to migrate.');
    process.exit(1);
  }

  return null;
}

function migrationCommand() {
  if (runnerMode === 'host') return hostMysqlCommand();
  if (runnerMode === 'docker') return dockerContainerCommand(dockerContainer);
  if (runnerMode === 'compose') return dockerComposeCommand(dockerService);

  return (
    hostMysqlCommand() ||
    dockerComposeCommand(dockerService) ||
    dockerContainerCommand(dockerContainer) ||
    detectDockerContainerCommand()
  );
}

const commandConfig = migrationCommand();

if (!commandConfig) {
  console.error('No migration runner is available.');
  console.error('Install the mysql CLI, or run with Docker settings such as:');
  console.error('  DB_MIGRATION_RUNNER=docker DB_DOCKER_CONTAINER=<mysql-container> npm run migrate');
  console.error('  DB_MIGRATION_RUNNER=compose DB_DOCKER_SERVICE=<mysql-service> npm run migrate');
  process.exit(1);
}

console.log(`Using ${commandConfig.label}`);

function runMigration(file) {
  const absolutePath = resolve(file);
  if (!existsSync(absolutePath)) {
    console.error(`Migration file not found: ${file}`);
    process.exit(1);
  }

  console.log(`Running ${file}`);
  const result = spawnSync(commandConfig.command, commandConfig.args, {
    env: {
      ...process.env,
      MYSQL_PWD: process.env.DB_PASSWORD,
    },
    input: readFileSync(absolutePath),
    stdio: ['pipe', 'inherit', 'inherit'],
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`Migration failed: ${file}`);
    process.exit(result.status || 1);
  }
}

for (const migration of migrations) {
  runMigration(migration);
}

console.log('Migrations completed successfully');
