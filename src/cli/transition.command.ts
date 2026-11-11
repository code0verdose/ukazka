import { type AgentAction, applyAction } from '../shared';
import { CliUsageError } from './cli.errors';
import { type ParsedArgs, parseNoteId, resolveAgentName, stringFlag } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';
import type { CliContext } from './cli-context.types';
import { openStore } from './cli-store.util';

function requireMessage(parsed: ParsedArgs, command: string): string {
  const message = stringFlag(parsed, 'message')?.trim();
  if (!message) throw new CliUsageError(`${command}: -m <text> is required`);
  return message;
}

function parseFiles(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((file) => file.trim())
    .filter(Boolean);
}

async function apply(
  parsed: ParsedArgs,
  context: CliContext,
  command: string,
  buildAction: () => AgentAction,
): Promise<number> {
  const id = parseNoteId(parsed.positionals, command);
  const action = buildAction();
  const agent = resolveAgentName(stringFlag(parsed, 'agent'), context.env);
  const { notes } = openStore(parsed, context);
  const at = new Date().toISOString();
  const updated = await notes.update(id, (note) => applyAction(note, action, { at, agent }));
  context.stdout.write(`#${updated.id} [${updated.status}]\n`);
  return 0;
}

const messageOption = { message: { type: 'string', short: 'm' } } as const;

export const startCommand: CliCommandDefinition = {
  name: 'start',
  run: (parsed, context) => apply(parsed, context, 'start', () => ({ type: 'start' })),
};

export const resolveCommand: CliCommandDefinition = {
  name: 'resolve',
  options: { ...messageOption, files: { type: 'string' } },
  run: (parsed, context) =>
    apply(parsed, context, 'resolve', () => {
      const text = requireMessage(parsed, 'resolve');
      const files = parseFiles(stringFlag(parsed, 'files'));
      return files.length > 0 ? { type: 'resolve', text, files } : { type: 'resolve', text };
    }),
};

export const askCommand: CliCommandDefinition = {
  name: 'ask',
  options: messageOption,
  run: (parsed, context) =>
    apply(parsed, context, 'ask', () => ({ type: 'ask', text: requireMessage(parsed, 'ask') })),
};
