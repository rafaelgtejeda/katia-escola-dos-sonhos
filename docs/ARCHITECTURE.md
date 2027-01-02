# Arquitetura e decisões técnicas

## Dependências e responsabilidades

```mermaid
flowchart TD
 UI["Interface / entrada"] --> APP["Controlador e simulação"]
 APP --> DOMAIN["Domínio: estado e regras"]
 APP --> REPO["Save Repository"]
 REPO --> DOMAIN
 REPO --> LOCAL["Adapter: armazenamento local"]
 REPO --> STRATEGY{"Strategy: backup externo"}
 STRATEGY --> HTTP["HTTP Adapter / Worker"]
 STRATEGY --> DISABLED["Edição estática: sem nuvem"]
 APP --> ENGINE["Renderização WebGL / software"]
```

A arquitetura é modular e incremental. Evite reescrever todos os módulos de uma única vez; preserve contratos de jogo, IDs e migrações existentes.

## Repository, Strategy e Adapter

`createSaveRepository({storage,target,fetcher,now})` é o ponto de composição da persistência. O controlador usa `load()`, `save(state)` e `cloud` sem conhecer mecanismos de armazenamento. O adapter local reaproveita a migração e recuperação em `model.mjs`. A configuração do build escolhe a estratégia de backup; a versão estática não dispara requisições HTTP. O adapter HTTP recebe fetch e relógio injetáveis, preserva o contrato GET/PUT e conflitos de versão do Worker.

Os arquivos JSON são backups portáteis; a importação valida o snapshot e faz migração de versões antes de atualizar o estado. O armazenamento local continua sendo a fonte imediata do progresso.

## Loop e desempenho

A simulação usa passos fixos para NPCs e interpolação visual; caminhos usam A* e índice espacial de colisões. A renderização seleciona WebGL ou fallback por software, com qualidade adaptativa. O áudio é independente da renderização e respeita interação inicial e visibilidade da página.

## Configuração por destino

O build de Pages copia os módulos compartilhados e gera apenas a configuração estática. O manifesto, service worker e caminhos de recursos são relativos ao escopo do site. O Worker é opcional, dependente de autenticação e armazenamento configurados no ambiente original. Não há credenciais no código.

## Testes

`npm test` inclui simulação, rotas, migração, NPCs, gestão, iluminação, áudio, desempenho, APIs e testes isolados do Repository com armazenamento e transporte simulados. A verificação física de FPS varia por dispositivo e não integra a suíte.

## Desempenho (v8.2)

`FramePacer` mantém deadlines de renderização; `FixedStepper` desacopla o movimento da taxa de quadros e limita a recuperação de atraso. `PoseCache` reutiliza geometria dos NPCs e a translação preserva a posição interpolada; o modo CPU integra decoração estática à camada de profundidade. O perfil de qualidade ajusta a escala com histerese, e o FPS observado é separado da meta configurada.

O build Pages publica os módulos numa pasta com o número de versão e gera uma página de acesso direto, evitando carregar módulos de versões diferentes a partir do cache HTTP ou do service worker.

### Navegação e cartografia (8.2.1)

`navigation.mjs` normaliza pontos de parada após a montagem do mundo e valida segmentos e altura dos indicadores. O ponto de interação (x/z) é independente da âncora de rótulo (labelX/labelZ). `local-map.mjs` apresenta a mesma geometria (superfícies, edifícios, lotes e obstáculos), sem duplicar o layout. O controlador da cena e os NPCs compartilham os pontos normalizados; o controlador valida a proximidade antes de executar a ação.

### Estabilidade visual (8.2.4)

`render-stability.mjs` contém funções puras para dimensionamento, alinhamento do cache ortográfico, deslocamento dos buffers e filtragem bilinear. `SoftwareRenderer` reaproveita cor e profundidade quando projeção e iluminação não mudam; somente os retângulos recém-expostos são rastrizados. O renderer invalida o cache se o cenário, tamanho, orientação, zoom ou iluminação mudarem. A saída e a lógica são verificadas contra uma renderização integral.

### Integridade e qualidade (8.2.5)
O modelo valida os campos essenciais antes de migrar a cópia local. O repositório prioriza a primeira cópia válida e o salvamento não sobrescreve um backup íntegro com uma cópia inválida. O domínio calcula a renda de horta da rede, mantendo o restante do período. A localização é validada por campus, sala e limites antes de ser ajustada pelo sistema de colisão. A seleção de qualidade é independente do backend de renderização. O service worker aguarda ativação segura e mantém um cache anterior.

### Estoque e projetos por campus (8.3.0)
`school-stock.mjs` concentra regras de inventário escolar, capacidade, encomendas, alocação diária e projetos semanais. Os estados são armazenados por identificador de campus em `schoolStock`. As transferências conservam quantidade e não premiam XP; tarefas visíveis e remotas usam `completeStaffTask` com a mesma validação de material. O registro de atividades é compartilhado entre ações manuais e automáticas, sem contabilizar tarefas bloqueadas. O modelo inicializa a estrutura em saves antigos; o controlador somente apresenta ações e resultados.

### Interface responsiva e regiões protegidas (8.3.1)
A grade do HUD separa controles da câmera, ação e navegação. `hud-layout.mjs` fornece cálculo geométrico testável para os rótulos. ResizeObserver atualiza o cache de retângulos quando os componentes mudam de tamanho, sem medições contínuas na renderização.

### Força do Amor (8.3.2)

O módulo puro `romance.mjs` define os prazos e as coordenadas do banco; o mundo fornece um ponto navegável e o controlador gerencia a cena temporária. Os renderizadores ordenam sprites por profundidade, mantendo o contrato de sprite único. O bônus utiliza prazos absolutos persistidos, sem mudar o relógio do jogo ou os rendimentos.

### Fluxo de alimentação (8.3.3)

`ingredientSource` e `mealServiceArea` são as políticas de progressão por campus. A geometria, a interface e a validação de distribuição respeitam a área ativa. O projeto de cozinha conta produção real, sem contar transferências de estoque ou distribuição. O desafio semanal migra seu progresso anterior para a nova métrica de reciclagem.

### Projeção sentada (8.3.4)

Sprites sentados possuem uma âncora no assento e dois segmentos de UV/profundidade (torso e pernas). WebGL e CPU compartilham a mesma projeção; sprites comuns mantêm o contrato original. A etiqueta e a área de toque usam o retângulo projetado do personagem.


### Orquestração da campanha (8.4.0)

`missions.mjs` centraliza a orientação contextual, recompensa diária, liquidação de objetivos antes da virada do calendário e intervalo das atividades pedagógicas. O controlador consome essas funções para orientar o jogador e persistir alterações. As métricas de projetos continuam em `school-stock.mjs`; as operações por campus preservam isolamento. Testes de domínio simulam as oito missões e verificam idempotência, recuperação do inventário e migração; testes Chromium cobrem a interface.

### HUD superior e tela cheia (8.4.1)

O contêiner `hud-top` usa uma grade de fluxo para manter o cabeçalho e a linha de missão/relógio separados, sem coordenadas verticais fixas. As áreas seguras são aplicadas ao contêiner. O evento fullscreenchange sincroniza estado acessível, ícone, medidas do HUD e agendamento do próximo quadro; o redimensionamento do canvas é tratado pelo renderer existente.


### Jornada, evolução e ciclo de trabalho (8.5.0)

`journey.mjs` resolve cada etapa contra os nós do cenário atual, mantendo o controlador responsável por movimento, entrada, cancelamento e interação. `career.mjs` avalia objetivos cumulativos e reivindicações idempotentes. `work-cycle.mjs` usa intervalos do relógio escolar compartilhados pelas simulações visível e remota; os registros por funcionário persistem no save, sem reset após troca de sala. Estoque continua transacional, com as mesmas funções de transferência para uma unidade ou lotes. A classe opcional `compact-hud` reduz dimensões no modo retrato sem alterar a grade e as áreas seguras.

### Ciclo de renderização (8.5.1)
`GameLoop` centraliza RAF (jogo), timeout (menu, 250 ms) e suspensão (página oculta). A simulação usa o passo fixo existente. `FrameStats` limita as amostras a 60 segundos e 7200 quadros; separa caminhada/câmera em movimento de repouso, exclui transições e pausas. P95 mede o intervalo entre quadros apresentados pelo loop, não o tempo da GPU. A geometria dos marcadores é cacheada pela revisão de cena e seleção. A nitidez e os sprites existentes são preservados.

### Visibilidade da personagem (8.5.2)
O acesso do refeitório deixa de ter cobertura duplicada. O laboratório possui ponto de interação lateral. O sprite em pé pode habilitar `revealOccluded`: WebGL usa uma passagem GREATER com alfa reduzido e restaura LEQUAL; CPU aplica o mesmo alfa apenas onde o Z-buffer oculta o sprite. Sem alterações na colisão do personagem ou nos sprites sentados.

### Implantação e oclusão natural (8.5.3)
O terreno existente é mantido. O laboratório usa o lote leste (23.3, 18.3), com entrada na praça (23.3, 23.1). A geometria, os obstáculos, o mapa e as rotas derivam dos novos pontos e as construções permanecem persistidas por ID. Removida a sobreposição semitransparente; CPU e WebGL aplicam o teste de profundidade normal.

 
## Registro financeiro e missão guiada (8.6)
- `management.mjs`: centraliza entradas e saídas através de `changeCash`, sem alterar os valores das regras de economia. A rede compartilha verba e relatórios; histórico limitado a sete dias encerrados. O saldo é inicializado a partir do salvamento real, sem inventar transações anteriores.
- O fechamento ocorre após as recompensas de vencimento e antes da virada do dia; a folha entra no dia da cobrança. Ganhos de horta offline entram no dia carregado.
- `missionGuide` permanece a fonte única de orientação do painel e do HUD; o controlador reutiliza o roteamento existente.
- Novos campos de relatório são opcionais e sanitizados; a versão do esquema de save permanece compatível.

 
## Rotinas escolares (8.7)
- `routines.mjs`: regras de agenda, necessidades e conclusão de atividades dos alunos, compartilhadas pela simulação visível (`npc.mjs`) e de outros ambientes (`main3.mjs`).
- Controle por período e intervalos de 45 minutos do relógio do jogo, armazenado no save existente. A refeição escolar de um aluno é limitada a uma por período de almoço; estoque real é obrigatório. A rotina de recuperação de motivação permanece limitada a intervalos de 75 minutos.
- A mudança de período invalida trajetos antigos dos alunos sem teletransporte. O plano visual usa nós disponíveis; a troca física de ambiente ainda é gerenciada pelo jogador.

 
## Expansão cultural (8.8)
- `expansion.mjs` implementa limites de terreno, requisitos, construções e objetivos independentes por campus. Os cinco IDs de construção da campanha permanecem intactos; o estado adicional é sanitizado na migração.
- `world.mjs` estende a geometria apenas após a compra, mantendo coordenadas do campus original; as novas salas têm nós de entrada e atividade próprios. `resumeLocation` valida limites reais e autorização de acesso.
- O controlador reutiliza a navegação guiada, melhorias, decoração, economia e relatório de gestão. Atividades pessoais da Kátia alimentam o projeto sem recompensa duplicada.

## Romance e lembranças (8.9)
- `romance.mjs` define encontros, seleção contextual e quatro marcos. A conclusão registra uma lembrança apenas quando a ativação do boost é aceita.
- O histórico tem no máximo 12 registros; os IDs de lembranças são únicos e sanitizados durante a migração. A progressão é independente da economia e vinculada ao save local.
- O controlador reutiliza o banco, a ação, os corações e o roteamento existente; nenhum sprite é substituído.

## Camada visual (9.0)
- `MotionTrack` em `performance.mjs` interpola a última posição física até a atual usando a fração do passo fixo; não altera o estado de jogo. Rebuild, cancelamento de entrada e suspensão reiniciam a interpolação.
- `sceneLights` mantém todas as luzes do cenário na CPU, eliminando invalidações pelo conjunto das 12 luzes mais próximas. WebGL mantém o limite de uniforms. `atlasUVBounds` restringe a filtragem WebGL ao quadro atual.
- `showWorldLabel` permite esconder apenas nomes distantes em modo Cenário limpo. Interação, rotas e mapa continuam independentes.

### Interior Engine (Beta 15)

`web/interior-engine.mjs` reúne o contrato dos 11 interiores: perfis de ambiente, pontos de trabalho, geometria de equipamentos, luzes, controles e estado persistente. O ambiente existente continua responsável por mesas, cadeiras, camas, estoque, decoração e pontos de missão; os novos controles são integrados após a finalização da navegação e não substituem interações existentes.

- **Separação de responsabilidades:** o motor não altera dinheiro, estoque ou XP; interações anteriores continuam em seus módulos de domínio. O estado `interiors.schema=1` conserva apenas `lights` e `device`, por campus/sala ou local da cidade; migração descarta chaves desconhecidas.
- **Circulação:** posições iniciais e destinos são separados. A reserva pertence ao ator e dura até completar seu passo, cancelar a rotina, sair do turno ou sofrer bloqueio. Pontos de trabalho e candidatos locais são filtrados pela malha de colisão e pelos outros destinos. A trajetória é verificada segmento a segmento; um bloqueio prolongado provoca nova tentativa escalonada. Reservas transitórias não são serializadas.
- **Animação:** poses de trabalho são quantizadas e reaproveitam o cache de personagens. Equipamentos têm estados visuais próprios e animação simples sem recriar a malha estática. Luzes usam o renderizador já existente, também no modo CPU.
- **Comércio:** atores da boutique e academia usam o mesmo motor, com horários e trajetos independentes. Não criam vínculos de funcionário escolar nem recompensas.
- **Validação:** `node tests/interior-engine.mjs`, `npm run validate:release`, `npm run benchmark:interiors`. O orçamento de 30 FPS é 33,33 ms/quadro. O benchmark mede simulação e renderizador CPU em Node, sem custo real do navegador, DOM ou composição do sistema; não certifica o desempenho em dispositivos físicos.

### Identidade de personagem na rotina noturna (Beta 16)

As folhas `couple-bed-v16.webp` e `couple-motion-{a,b,c}-v16.webp` compartilham as 14 poses aprovadas, com cabelo, rosto e proporções de Kátia alinhados ao sprite de jogo. A geração offline (`node scripts/build-bed-atlas.mjs ARTE_APROVADA.png`, ferramenta opcional `sharp`) divide a grade 4×4, limpa pixels quase transparentes e produz interpolações por blocos bidirecionais com mistura pré-multiplicada; as poses-chave não são interpoladas. Cada quadro mantém 312 × 312 pixels, com WebP de alta qualidade e alfa preservado, dividido em três texturas de 1560 × 1560 para limitar a dimensão individual. Os 66 quadros são carregados apenas no quarto e o fallback possui a mesma identidade. O atlas de Rafael sozinho não foi alterado. Não há interpolação de imagem em tempo real.

### Vida escolar e urbana dos NPCs (Beta 17)

`npc-activities.mjs` resolve uma cena por aluno e horário, com saídas escalonadas, recreio protegido da chuva e preferência rotativa. O relógio e a ledger de atividades de `routines.mjs` continuam fontes das recompensas; as atividades de lazer são cosméticas e não alteram a economia. As estações da quadra e parquinho são limitadas às superfícies do mapa, reservadas pelo Interior Engine com colisão e afastamento; não acrescentam marcadores ao HUD. `npc-art.mjs` seleciona as folhas de seis atlas, direção espelhada, duas poses de caminhada, quatro poses de atividade por aluno e objetos animados em malhas simples. A geração offline (`scripts/build-npc-atlas.mjs`, ferramenta opcional `sharp`) recorta e alinha cada célula de 256 × 312 com qualidade WebP 94 e alfa 100. Carregamento restrito aos atores visíveis, liberação de textura por cena, fallback geométrico. Os retratos de adultos usam oito bases, algumas reutilizadas em papéis diferentes; não há novas personalizações do guarda-roupa da Kátia.

## 11.0 — Um Mundo Vivo: primeira etapa

A projeção ortográfica mantém a mesma aritmética, sem criar vetores temporários. No fallback CPU, os limites de clipping são calculados uma vez por sprite; atlas fora da tela não é preparado e quatro texels transparentes não exigem interpolação. A filtragem bilinear premultiplicada e o teste de profundidade permanecem inalterados. O culling de NPCs agora considera a silhueta projetada e uma margem para acessórios. A seleção de qualidade e as imagens não mudam.

O horário de lazer urbano em `npc-activities.mjs` consulta o clima já utilizado pela escola: chuva direciona alunos a locais internos existentes. A rotina continua usando reservas de destino, calendário, colisões e regras de ausência; lazer não gera verba escolar nem despesa pessoal.

### Checklist de desenvolvimento e homologação

- Etapa 1: estabilidade de projeção, clipping, amostragem e clima integrado aos NPCs.
- Já existiam na Beta 18: mission engine, interior engine, salários, transporte, atividades escolares/urbanas, relacionamento e persistência. Não considerar esses módulos integralmente homologados.
- Próximas etapas: perfil real de FPS com telemetria de movimento/transições; padronização e revisão visual de personagens; rotinas sociais e distribuição de destinos; aprofundamento educacional e economia pessoal; expansão das cidades e eventos sazonais.
- Critério de aceite: 30 FPS sustentados em dispositivo suportado, inspeção visual em múltiplas orientações, ausência de piscadas e regressões nos fluxos e saves. 60 FPS é uma meta de desempenho ideal, não uma garantia.
- Evidência local: `npm run validate:release` passou; 20 mil amostras RGBA e 400 projeções idênticas ao cálculo anterior. O benchmark do sampler (786.432 amostras por repetição) mediu 25,47 ms antes e 23,40 ms depois (~8,1% menor custo). Render estático incremental: 1,57 → 1,62 ms (sem ganho medido). P95 de interiores, em modo sintético, sala 17,69 → 10,72 ms; refeitório 13,05 → 10,10 ms; boutique 1,80 → 1,55 ms; casa 0,32 → 0,33 ms. Resultados variam e não provam FPS do jogo.
- Teste Chromium local não executou: binário /usr/lib/chromium/chromium ausente. A validação visual e em dispositivo real permanece pendente.

### 11.0 Beta 2 — diagnóstico e HUD

`CallbackDiagnostics` coleta intervalos reais entre callbacks visíveis e o custo do callback anterior; agrega uma janela de 60 segundos e separa os custos médios de simulação, renderização e rótulos. A classificação de cadência é indício, não prova de throttling. Menus e suspensões interrompem a continuidade; o loop não tenta compensar o sistema com timers, não acelera o tempo do jogo e não força redução da qualidade.

`placeWorldLabel` usa uma transformação inteira com a mesma âncora central, sem mudanças sucessivas em left/top. O controlador filtra candidatos invisíveis/distantes antes de ordenar por prioridade; calcula contexto de HUD uma vez por quadro. A seleção de iluminação usa `interiorLights` para respeitar os interruptores ao mover a câmera. O loop rejeita callbacks de uma geração cancelada.

Teste da versão anterior no navegador remoto: 4,0 FPS em movimento, 2,1 FPS parada, intervalo P95 de aproximadamente 1033 ms e custo JS observado de 2,7 ms por frame; não representa FPS do dispositivo real. A distância entre os indicadores motivou a instrumentação desta versão.

### Presença e animação dos NPCs (11.0 beta.3)

`npcVisible` representa a elegibilidade de agenda, inclusive para a lógica de
recompensas remotas e pré-carregamento. `npcPresent` exige também a entrada
física no cenário. `tickNPCGroup` registra a pose anterior e atualiza a lista
de ocupação a cada chegada, mantendo os atores em espera fora dos rótulos,
interações e colisões. `npcMotionSample` interpola posição, ângulo pelo menor
arco e distância acumulada no passo de IA de 50 ms; o mesmo resultado alimenta
sprite, sombra e acessórios. O estado de jogo e os atlas não são modificados
pela amostragem visual. `tests/npc-motion-v11.mjs` cobre estes contratos.

### Amostragem e movimento visual (11.0 beta.4)

`spriteSampleAxis` prepara índices de texels e fração bilinear. Para sprites
sem deformação, `samplePreparedSprite` usa uma coluna preparada por pixel X
e uma linha por pixel Y; a composição premultiplicada permanece exata. O
sampler escalar é mantido para a respiração animada. A rejeição no WebGL usa
a silhueta projetada completa antes de qualquer upload de textura.
`sampleActorPose` usa o mesmo alpha de posição do jogador, interpola ângulo
pelo menor arco e passada circular. `encounterApproach` conclui a aproximação
à âncora do banco com a função de colisão do mundo. Recreação alterna a cada
ciclo finalizado sem criar um prêmio adicional ou mudar o save.

### Orçamento de quadro e navegação (11.0 beta.5)

A busca A* em `route` memoriza a ocupação de cada célula da malha em um
`Uint8Array` com três estados (desconhecido/livre/bloqueado). O cache vive só
durante uma chamada síncrona com predicado de colisão estático. O ponto final
exato e as verificações de segmentos não são substituídos pelo cache. A ordem
dos vizinhos, custo, fila e desempate são preservados. O benchmark
`scripts/benchmark-navigation.mjs` mede consultas, tempo e assinatura dos caminhos.
`patchHUD` só atualiza valores diferentes, depois de escolher a missão final.
`CallbackDiagnostics` agrega fases do mesmo callback anterior ao intervalo
medido, separando simulação, render, rótulos, interface, manutenção periódica
e salvamento. A medição não contorna limites do navegador.

### Composição CPU incremental (11.0.0-beta.7)
Em quadros estacionários, os limites ortográficos conservadores da geometria dinâmica e dos sprites são unidos aos limites do quadro anterior. Somente essa região é restaurada a partir dos buffers estáticos e enviada ao Canvas. Caso a área supere 65% ou a projeção/iluminação mude, usa-se composição total. As rotinas de desenho, profundidade, escala e cor não mudam. A métrica `compositePixels` indica pixels enviados, não FPS. O teste `composite-v11.mjs` compara buffers e a tela simulada com referência integral.
O encontro do banco usa duração derivada das fases; a pose renderizada é interpolada com o mesmo alfa do movimento, sem modificar o relógio do bônus.

### Atualização e descarte de raster (11.0.0-beta.8)
O número publicado está em `version.json`, o jogo carregado em `GAME_VERSION`, e o worker instalado responde ao protocolo `GET_RELEASE_VERSION` via MessageChannel. Apenas um worker com versão superior gera o aviso de atualização. A revisão do cache da mesma versão pode ser ativada por verificação manual, após salvar, mas não recarrega a página. Workers antigos sem resposta não acionam falso aviso; metadados publicados mais novos continuam acessíveis por verificação manual.
Na CPU, triângulos sem interseção com as faixas expostas não precisam de coeficientes de rasterização. O teste compara os buffers com o raster congelado da Beta 7. Durante o dia a conversão de luz/cor usa os mesmos arredondamentos sem uma alocação RGB por triângulo. Malhas com mais de 3.000 triângulos usam limites conservadores de tela inteira para limitar custo de composição.

### Tempo visual e diagnóstico CPU (11.0.0-beta.9)
`advanceRestVisual` limita o avanço a um intervalo do atlas intermediário por quadro renderizado, não por callback; retorna ao ritmo nominal em 12 FPS ou mais. Em baixa cadência prolonga a sequência, e o comando de avançar continua disponível. A retomada de página zera a marca de tempo visual, evitando saltos por tempo oculto. O relógio do mundo e a liquidação do dia permanecem na rotina atômica existente. A respiração usa retângulo de cama fixo e deslocamento local, preservando cabeça e pés no colchão. No CPU os taps horizontais pré-calculados mantêm a mesma aritmética RGBA da Beta 8. O diagnóstico registra os custos da rasterização estática, composição, geometria dinâmica, sprites e upload Canvas exclusivamente nos quadros submetidos. Esses tempos são custos JS, não medição de GPU ou FPS de aparelho.
