# Caminho da Palavra — Bíblia em 365 dias (2027)

Aplicação web católica, estática e mobile-first para acompanhar a leitura integral da Bíblia ao longo de 2027.

## O que está incluído

- 73 livros do cânon católico e 1.334 capítulos.
- Cronograma de 365 dias, em sequência canônica de Gênesis a Apocalipse.
- Fins de semana com carga mais leve.
- Painel diário, calendário, biblioteca, caderno espiritual e Lectio Divina.
- Progresso e anotações guardados no próprio navegador.
- Exportação CSV, backup JSON e suporte PWA/offline.
- Sem login, backend ou sincronização de dados pessoais.

## Deploy Preview / Netlify

O repositório mantém o pacote do site em `bundle/site-bundle.b64`. Durante o build, `scripts/prepare-site.mjs` reconstrói e extrai o pacote, valida os arquivos essenciais e prepara o diretório `public/`.

O `netlify.toml` publica `public/`. Com a integração GitHub–Netlify e Deploy Previews habilitados, Pull Requests geram endereços de prévia. O fluxo usa apenas um site estático e não precisa de variáveis secretas.

## Testes automáticos

O GitHub Actions reconstrói o pacote e executa:
```bash
npm test
```
dentro de `caminho-da-palavra-2027`. Também verifica arquivos essenciais do PWA.

Para executar localmente, extraia `bundle/site-bundle.b64` para ZIP, descompacte e rode `npm test` na pasta extraída.

## Privacidade

As marcações e anotações permanecem no armazenamento local do navegador. Elas não são enviadas ao GitHub nem ao Netlify. Exporte backups periódicos para transferir seus dados entre aparelhos.
