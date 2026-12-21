# PortStack · Apollo 2.7.6 — Edição final

> [!WARNING]
> **O Nintendo 64 pode travar muito no celular. Para obter o melhor desempenho, recomendamos jogar no PC.**

[Baixar a edição final para Windows, Android e Linux](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/tag/portstack-apollo-2.7.6)

## Atividades encerradas

Obrigado a todas as pessoas que jogaram, testaram e ajudaram a melhorar o PortStack.

O desenvolvimento e o suporte técnico foram encerrados. Não estão previstas novas atualizações nem correções de segurança. As versões anteriores continuam disponíveis para consulta e download. Os recursos online dependem da disponibilidade dos serviços.

Guarde uma cópia dos seus jogos e salvamentos. As instruções abaixo documentam o funcionamento das versões lançadas.

---


Apollo 2.7.6 para Windows x64, Android e Linux x64. [Notas e integridade dos arquivos](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/tag/portstack-apollo-2.7.6).

O PortStack organiza jogos em uma biblioteca no PC e no celular, com importação de arquivos, player de emulação, configurações e extensões.

[Site](https://brianoliveira633-lgtm.github.io/PortStack-Laucher/) · [Documentação](https://brianoliveira633-lgtm.github.io/PortStack-Laucher/#documentacao) · [Downloads](https://brianoliveira633-lgtm.github.io/PortStack-Laucher/#downloads) · [Versões](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases)

## Amigos no PC e no celular

Entre na conta PortStack e procure o @usuário em Amigos. Envie um convite e, após o aceite, escolha Conversar. Funciona em redes diferentes. A lista aberta verifica novos convites a cada 15 segundos. [Notas da Apollo Beta 2.3.2](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/tag/portstack-apollo-2.3.2).

## Edição final

- Projetos com perfis gráficos e exportação dos ajustes em JSON.
- Importação de pastas e filtro por gênero na biblioteca.
- Editor adaptado a telas menores e informações de carregamento do emulador.

## Histórico da Apollo Beta 2.3.2

- Rust no núcleo compartilhado de dados, compilado para WebAssembly.
- Carregamento dos catálogos de N64 e SNES, busca e filtros no módulo Rust.
- Classificação dos jogos considerando favoritos, avaliações e variedade.
- Avaliações lidas em lote e comparações antes de gravar mudanças na biblioteca.
- Índices reutilizados para localizar jogos e metadados.
- O catálogo no Neon tem 308 fichas de SNES, incluindo 298 novas. Para jogar, importe seus próprios arquivos. As fichas não incluem ROMs.
- Biblioteca do visitante vazia, sem dados de contas anteriores.

A interface continua em HTML, CSS e JavaScript. A migração para Rust é parcial.

## Instalação

[Baixar instalador](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.7.6/PortStack-Setup-Apollo-Beta-2.7.6-win-x64.exe) · [Baixar portátil](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.7.6/PortStack-Portable-Apollo-Beta-2.7.6-win-x64.exe)

[Android APK 2.7.6](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.7.6/PortStack-Apollo-Beta-2.7.6-Android.apk) · [AppImage](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.7.6/PortStack-Apollo-Beta-2.7.6-linux-x86_64.AppImage) · [DEB](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.7.6/PortStack-Apollo-Beta-2.7.6-linux-amd64.deb)

### Versões anteriores para macOS e iOS · 2.3.2

[Intel · DMG](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.3.2/PortStack-Apollo-Beta-2.3.2-macOS-x64.dmg) · [Apple Silicon · DMG](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.3.2/PortStack-Apollo-Beta-2.3.2-macOS-arm64.dmg)

No Windows, use o instalador para atualizar o aplicativo. Antes de atualizar, faça uma cópia dos jogos e salvamentos.

Escolha o processador do seu Mac. Os pacotes não têm assinatura nem notarização da Apple. O macOS pode impedir a abertura. O [IPA 2.3.2 sem assinatura](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/releases/download/portstack-apollo-2.3.2/PortStack-Apollo-Beta-2.3.2-local-iOS-unsigned.ipa) está disponível para integração. Exige assinatura e provisionamento da Apple antes da instalação em um iPhone.

O instalador inclui o aplicativo, os termos de uso e a pasta Jogos. Jogos comerciais exigem arquivos que o usuário pode usar. O catálogo não inclui autorização para baixar ROMs comerciais.

## Testes e compatibilidade

O núcleo passou nos testes de busca, filtros, favoritos, isolamento de biblioteca e comparação de sincronização. O Electron abriu o catálogo e entrou no modo visitante no teste automatizado.

A preparação mobile carregou o mesmo núcleo Rust. O teste em celulares físicos continua pendente. O Nintendo 64 continua experimental e pode apresentar travamentos.

[Termos](Termos.md) · [Créditos](TERCEIROS.md) · [Relatar problema](https://github.com/brianoliveira633-lgtm/PortStack-Laucher/issues)

Contato do projeto — portstack.official@gmail.com
