export const USAGE = `ukazka: замечания к вёрстке для агента

  ukazka list    [--status open,question] [--all] [--page <подстрока>] [--json]
  ukazka show    <id> [--json]
  ukazka start   <id>
  ukazka resolve <id> -m <что сделано> [--files a.tsx,b.css]
  ukazka ask     <id> -m <вопрос>
  ukazka status
  ukazka serve   [--port 4747]
  ukazka init    [--claude] [--codex] [--global]

  общие флаги:   --root <папка>   --agent <имя> (или переменная UKAZKA_AGENT)   -h, --help
  коды выхода:   0 успех, 1 ошибка выполнения, 2 неверный вызов
`;
