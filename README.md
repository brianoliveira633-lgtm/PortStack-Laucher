# PortStack · Apollo 2.3

Apollo 2.3 está em preparação. O lançamento público e os pacotes finais ainda não foram publicados.

O PortStack organiza jogos em uma biblioteca no PC e no celular, com importação de arquivos, player de emulação, configurações e extensões.

[Site](https://brianoliveira633-lgtm.github.io/PortStack-Laucher/) · [Documentação](https://brianoliveira633-lgtm.github.io/PortStack-Laucher/#documentacao) · [Downloads](https://brianoliveira633-lgtm.github.io/PortStack-Laucher/#downloads) · [Versões](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases)

## Novidades da Apollo 2.3

- Rust no núcleo compartilhado de dados, compilado para WebAssembly.
- Carregamento dos catálogos de N64 e SNES, busca e filtros no módulo Rust.
- Classificação dos jogos considerando favoritos, avaliações e variedade.
- Avaliações lidas em lote e comparações antes de gravar mudanças na biblioteca.
- Índices reutilizados para localizar jogos e metadados.
- Biblioteca do visitante vazia, sem dados de contas anteriores.

A interface continua em HTML, CSS e JavaScript. A migração para Rust é parcial.

## Instalação

Windows recebe instalador e portátil. Android recebe APK. Linux e macOS precisam de pacotes próprios. O IPA para iOS exige assinatura e provisionamento da Apple.

Os pacotes Apollo 2.3 ainda precisam ser gerados e validados. Os links serão liberados na página Downloads quando os arquivos estiverem publicados. A atualização automática continua apontando para o canal publicado até essa liberação.

O instalador deve incluir o aplicativo, os termos de uso e a pasta Jogos. Jogos comerciais exigem arquivos que o usuário pode usar. O catálogo não inclui autorização para baixar ROMs comerciais.

## Testes e compatibilidade

O núcleo passou nos testes de busca, filtros, favoritos, isolamento de biblioteca e comparação de sincronização. O Electron abriu o catálogo e entrou no modo visitante no teste automatizado.

A preparação mobile carregou o mesmo núcleo Rust. O teste em celulares físicos e dos novos instaladores ainda está pendente. O Nintendo 64 continua experimental e pode apresentar travamentos.

[Termos](Termos.md) · [Créditos](TERCEIROS.md) · [Relatar problema](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/issues)

Contato do projeto — portstack.official@gmail.com
