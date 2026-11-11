#!/usr/bin/env node
import { homedir } from 'node:os';
import { runCli } from './run-cli.service';

const controller = new AbortController();
process.once('SIGINT', () => controller.abort());
process.once('SIGTERM', () => controller.abort());

process.exitCode = await runCli(process.argv.slice(2), {
  stdout: process.stdout,
  stderr: process.stderr,
  cwd: process.cwd(),
  env: process.env,
  homeDir: homedir(),
  signal: controller.signal,
});
