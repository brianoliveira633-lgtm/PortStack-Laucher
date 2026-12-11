# Componentes de terceiros

## Tipografia

Poppins, DM Sans, Open Sans e Josefin Sans são distribuídas sob a SIL Open Font License. As atribuições e licenças acompanham cada família em `design/fonts/`.

## EmulatorJS

O player integrado carrega o EmulatorJS `stable` do CDN oficial em tempo de execução: <https://cdn.emulatorjs.org/stable/data/>. Nenhum código do EmulatorJS é incluído no pacote do Git Laucher. O projeto informa licença GPL-3.0 para a maior parte do software; confira a licença do núcleo escolhido no menu **About** do próprio emulador. Código-fonte, documentação e licença: <https://github.com/EmulatorJS/EmulatorJS>.

O player integrado usa os núcleos Mupen64Plus Next (N64), Genesis Plus GX (Mega Drive/Sega CD), Snes9x (SNES), Nestopia (NES), Gambatte (Game Boy), mGBA (GBA) e PCSX ReARMed (PlayStation). Os sistemas e núcleos são documentados em <https://emulatorjs.org/docs/systems/> e <https://emulatorjs.org/docs4devs/cores/>. Para Sega CD, o usuário seleciona o BIOS da sua região; o launcher não distribui BIOS.

PlayStation 2 é iniciado pelo PCSX2 instalado pelo usuário, com imagem de disco própria. Consulte a licença e os requisitos oficiais do PCSX2 em <https://pcsx2.net/> e <https://pcsx2.net/docs/setup/bios/>.

O catálogo de clássicos comerciais exibe somente metadados e capas com link de origem; os arquivos dos jogos não são incluídos nem baixados. Jogos homebrew ou arquivos próprios podem ser adicionados pelo usuário.

## Referências das capturas de tela

As capturas são carregadas das páginas/fontes correspondentes ao jogo original para Nintendo 64: [Ocarina of Time — Level Up](https://www.levelup.com/articulos/765733/The-Legend-of-Zelda-Ocarina-of-Time-merece-el-amor-que-recibe) e [Infinity Retro](https://infinityretro.com/legend-of-zelda-ocarina-of-time/); [Majora’s Mask — Zelda Temple](https://zelda-temple.net/media-and-downloads/screenshots/the-legend-of-zelda-majoras-mask); [Super Mario 64 — HonestGamers](https://www.honestgamers.com/assets/1686/view/0.html); [Mario Kart 64 — Game Informer](https://gameinformer.com/gamer-culture/2019/04/13/nintendo-used-some-pretty-cool-tricks-to-get-mario-kart-64-to-run-on-the); [Star Fox 64 — MobyGames](https://www.mobygames.com/game/3536/star-fox-64/screenshots/n64/) e [Super Smash Bros. — MobyGames](https://www.mobygames.com/game/3546/super-smash-bros/screenshots/).

As duas imagens específicas de Ocarina of Time: Master Quest vêm da [galeria N64 do Zelda Temple](https://zelda-temple.net/the-legend-of-zelda-ocarina-of-time-master-quest-screenshots/). As versões WebP ficam em `assets/images/covers/n64/` para aparecerem sem buscar a imagem original a cada abertura.

## Catálogo ampliado de Nintendo 64

`assets/catalogo-n64.js` contém metadados dos arquivos locais que o scanner encontrou em `Jogos/`: título normalizado, plataforma, gênero, descrição em português e correspondência de capa/captura. Os textos com referência levam à página consultada; os resumos de artigos da Wikipédia foram traduzidos e encurtados, com atribuição na ficha do jogo. Quando não há uma página de jogo confiável ou uma capa correspondente, o launcher usa um texto/capa neutros em vez de associar material de outro título.

As capas e capturas do catálogo vêm do [arquivo libretro-thumbnails para Nintendo 64](https://github.com/libretro-thumbnails/Nintendo_-_Nintendo_64), que identifica as pastas `Named_Boxarts`, `Named_Snaps` e `Named_Titles` como arte de caixa, capturas e telas de título. Cópias WebP otimizadas ficam em `assets/images/covers/n64/` para o catálogo continuar exibindo-as dentro do app sem depender do CDN de imagens. Os direitos das imagens pertencem aos respectivos titulares. O catálogo inclui metadados e imagens. A distribuição pública não inclui ROMs comerciais.

Para o arquivo identificado como Master Quest, o catálogo usa a arte vetorial própria `assets/images/games/n64-master-quest.svg`; a arte comercial encontrada para esse jogo é de GameCube e não é exibida como se fosse uma capa de N64.

As fichas corrigidas usam também [Nagano Winter Olympics ’98](https://en.wikipedia.org/wiki/Nagano_Winter_Olympics_%2798), [Quake para Nintendo 64](https://www.mobygames.com/game/374/quake/credits/n64/) e o [projeto de pesquisa ZeldaRET](https://github.com/zeldaret/oot) como referências para seus detalhes.

## Super Bomberman (Super Nintendo / Super Famicom)

As capas, capturas de jogo e telas de título de Super Bomberman 1–5 em `assets/images/covers/snes/` foram organizadas e convertidas de WebP a partir dos diretórios `Named_Boxarts`, `Named_Snaps` e `Named_Titles` do [repositório libretro-thumbnails para Super Nintendo](https://github.com/libretro-thumbnails/Nintendo_-_Super_Nintendo_Entertainment_System). Os nomes e regiões seguem os arquivos locais: versões USA de 1 e 2, Europe de 3 e Japan de 4 e 5. A documentação do repositório descreve essas categorias como capas, capturas de jogo e telas de título. Os direitos das artes permanecem com seus titulares. Os arquivos dos jogos e o BIOS devem ser fornecidos pelo usuário.

## Tipografia do site

IBM Plex Mono é distribuída sob a SIL Open Font License 1.1. A licença acompanha a fonte em assets/ibm-plex-mono-OFL.txt.
