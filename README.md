# Caminho da Palavra — Bíblia em 365 dias (2027)

Aplicação web católica, estática e mobile-first, para acompanhar a leitura integral da Bíblia ao longo de 2027.

## Conteúdo

- 73 livros do cânon católico e 1.334 capítulos.
- Cronograma de 365 dias, de Gênesis a Apocalipse.
- Fins de semana com carga menor.
- Painel diário, calendário, biblioteca, caderno espiritual e Lectio Divina.
- Progresso local no navegador, backup JSON, exportação CSV e suporte PWA/offline.
- Sem conta, sem backend e sem coleta de anotações.

## Publicação no Netlify

O site é estático. A configuração deste repositório usa um pacote de origem compactado e o extrai para o diretório de publicação durante o build. Não há dependências de runtime nem etapa de compilação de framework.

O Deploy Preview é criado a partir de um Pull Request quando a integração GitHub do Netlify e os Deploy Previews estiverem habilitados.

## Testes

O projeto inclui testes de integridade do cronograma com Node.js:
```bash
npm test
```

Os testes cobrem o cânon, os 365 dias, os 1.334 capítulos, a carga mais leve de fim de semana, continuidade, totais mensais e indicadores de progresso.

## Privacidade

O progresso e as anotações são armazenados somente no navegador usado. Use a exportação de backup para transferir seus dados entre dispositivos.
