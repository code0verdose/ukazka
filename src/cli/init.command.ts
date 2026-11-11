import { installAgentCommands } from '../agent/install.service';
import { boolFlag, expectNoPositionals, resolveRoot, stringFlag } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';

export const initCommand: CliCommandDefinition = {
  name: 'init',
  options: {
    claude: { type: 'boolean' },
    codex: { type: 'boolean' },
    global: { type: 'boolean' },
  },
  async run(parsed, context) {
    expectNoPositionals(parsed, 'init');
    const onlyClaude = boolFlag(parsed, 'claude');
    const onlyCodex = boolFlag(parsed, 'codex');
    const both = !onlyClaude && !onlyCodex;
    const { written, replaced, unchanged } = await installAgentCommands({
      root: resolveRoot(stringFlag(parsed, 'root'), context.cwd),
      homeDir: context.homeDir,
      claude: both || onlyClaude,
      codex: both || onlyCodex,
      global: boolFlag(parsed, 'global'),
    });
    for (const path of written) {
      const label = replaced.includes(path) ? 'заменён (содержимое отличалось)' : 'записано';
      context.stdout.write(`${label}: ${path}\n`);
    }
    for (const path of unchanged) context.stdout.write(`без изменений: ${path}\n`);
    return 0;
  },
};
