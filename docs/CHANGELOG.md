# Kátia: Escola dos Sonhos — histórico
Jogo original de gerenciamento escolar, em português brasileiro.

## 11.0.0-beta.9 — Descanso e atividades

- A sequência de descanso avança por quadros efetivamente renderizados, limitando saltos a um quadro intermediário; sob entrega insuficiente, a animação se prolonga em vez de perder poses. O botão de avançar e a transição única para o amanhecer permanecem.
- A respiração de Rafael não redimensiona a cama: a deformação é local e desativável por movimento reduzido. O renderizador CPU reutiliza os mesmos taps horizontais inclusive na respiração.
- Alunos alternam brincadeiras no parquinho e cinco atividades de lazer em TaquaCity, incluindo leitura e pulos na praça, com reservas existentes e sem bônus financeiro extra.
- Diagnóstico CPU detalha cenário, composição, geometria, sprites, envio ao Canvas e quantidade de renderizações integrais; P95 só considera quadros realmente produzidos.
- Sprites, resolução, save, bônus e horários preservados.

## 11.0.0-beta.8 — Cache e rasterização

- O worker instalado responde com sua própria versão. A presença de um worker aguardando não significa nova versão; verificar a mesma versão sincroniza o cache offline, sem recarregar a partida. Uma versão comprovadamente nova mantém a confirmação de atualização e o salvamento obrigatório.
- A rasterização CPU descarta triângulos fora das faixas expostas durante pan antes do cálculo baricêntrico; sombreamento diurno evita alocações de vetores RGB. Malhas dinâmicas excepcionalmente grandes recorrem à composição integral para evitar varreduras adicionais.
- Testes com a implementação de referência da Beta 7 comparam cor e profundidade bit a bit em 16 quadros reais, oito ângulos, noite e pan. Teste de atualização cobre versões iguais, antigas, novas, inválidas e workers que não respondem.
- Nenhum atlas, resolução, regra de jogo ou esquema de salvamento foi alterado.

## 11.0.0-beta.7 — Composição e sincronismo

- Canvas CPU recompõe apenas a união das áreas anterior e atual dos atores quando a câmera e a iluminação permanecem imóveis; pan, mudança de cenário, iluminação ou tamanho restauram a imagem inteira.
- A sincronização do encontro interpola a pose no mesmo relógio da posição visual. A duração de todas as fases é calculada da tabela, preservando os cinco segundos e a recompensa.
- Teste compara cor, profundidade e pixels efetivamente enviados com composição integral, incluindo desaparecimento de atores, noite, pan e resize.
- Nenhum sprite, resolução, save ou valor de recompensa foi substituído.

## 11.0.0-beta.6 — Correção emergencial da Beta 5

- A verificação no navegador detectou que o nome local `progress` ocultava a função de progressão durante a primeira atualização do HUD. Renomeado para `percent`.
- Novo teste executa a função real de atualização do HUD com as dependências controladas, cobrindo escola, missão fixada e cidade.
- Novo número de versão e cache para evitar o reaproveitamento de módulos da Beta 5. Nenhuma mudança em sprites ou save.

## 11.0.0-beta.5 — Navegação e orçamento de quadro

- A* reutiliza a ocupação da malha apenas durante a busca, com desempate e caminhos idênticos. A física continua validando os movimentos.
- Reserva de destinos dos NPCs calcula pontuação de cada candidato uma única vez.
- HUD prepara o estado final da missão antes de escrever; textos e estados iguais não são reatribuídos.
- Diagnóstico associa todas as fases ao callback correto e mostra custo P95 por etapa e pico de salvamento.
- Microbenchmark de 59 rotas: 288.934 para 45.370 consultas de colisão; mediana de 53,51 para 32,25 ms nesta execução. A assinatura SHA-256 dos caminhos permaneceu idêntica. Não é uma medição de FPS.
- Nenhum atlas, resolução, horário, recompensas ou save alterado.

## 11.0.0-beta.4 — Fluidez e recreação

- CPU reutiliza coordenadas de amostragem dos sprites não deformados, mantendo a operação RGBA idêntica; deslocamentos verticais do cenário usam cópia contígua.
- WebGL ignora sprites totalmente fora da tela antes de preparar texturas e evita procurar luzes durante o dia.
- Kátia sincroniza direção e passada com a posição visual; a aproximação ao banco avança a passada pela distância percorrida e completa o último passo no limite da fase.
- Turmas alternam quadra, parquinho e convivência ao concluir ciclos de recreio, incluindo corda, areia e pulos. Horário, colisões e recompensas continuam nos sistemas existentes.
- Sem troca de atlas, resolução ou formato de save. FPS de dispositivo continua pendente.

## 11.0.0-beta.3 — Movimento e presença dos NPCs

- Posição, orientação e fase de caminhada são amostradas no mesmo relógio de IA.
- Entradas simultâneas reservam espaço imediatamente; NPCs aguardando lugar não são desenhados nem interagem.
- Pontos de rota já atingidos não interrompem a caminhada. Vassoura e utensílio de cozinha têm movimento leve, com opção de movimento reduzido.
- Arte original, resolução, persistência e recompensas preservadas. FPS e aparência em aparelho real ainda não homologados.

## 11.0.0-beta.2 — Fluidez e diagnóstico

- Rótulos seguem a câmera por uma transformação única, sem alterar left/top a cada quadro; NPCs fora da área de interesse não são ordenados.
- Diagnóstico de fluidez separa cadência de chamadas da tela, trabalho JavaScript, simulação, renderização e rótulos. Não usa timers para contornar limites do navegador.
- Callback cancelado de um modo anterior não pode duplicar o loop.
- Movimentação da câmera respeita luzes apagadas em ambientes internos.
- Preserva sprites, animações, saves, resolução e configurações de qualidade. Meta de 30 FPS ainda requer medição física.

## 11.0.0-beta.1 — Um Mundo Vivo (etapa 1)

- Projeção sem alocações intermediárias de vetores, amostragem transparente com retorno antecipado e descarte de sprites fora da tela antes de preparar o atlas.
- NPCs preservam a silhueta completa na borda da câmera; interações próximas evitam consultar necessidades de personagens distantes.
- Em dias chuvosos, alunos em TaquaCity migram da praça para atividades internas, obedecendo aos horários e sem gerar prêmios indevidos.
- Nenhum arquivo de arte, configuração gráfica, regra de economia ou formato de save foi substituído.
- A homologação em celular real ainda é necessária; a versão é beta.

## 10.0.0-beta.18 — Tela ativa e desempenho

- Screen Wake Lock durante a partida visível; libera em segundo plano e tenta retomar no retorno ou interação. Depende do navegador e das políticas de energia.
- Renderização dos NPCs reutiliza uma única coleta de posições, projeções e sprites por quadro; sincronização de atlas acontece no passo de IA. Rótulos distantes não são projetados. Sem reduzir resolução, arte, animações ou quantidade de NPCs.
- Cache e versão PWA renovados. FPS real precisa de validação no aparelho.

## 10.0.0-beta.17 — NPCs ilustrados e atividades vivas

- Oito alunos com identidade própria, oito bases ilustradas de adultos, frente e costas em poses paradas e de passada; espelhamento direcional nos renderizadores CPU e WebGL.
- Poses de bola, corda, leitura e conversa específicas para os oito alunos; props animados por atividade e sombra ancorada no chão. Se a arte não carregar, o modelo anterior continua como fallback.
- Alunos distribuídos conforme horário e local: turmas, biblioteca, laboratório, artes, música, merenda e recreio. Durante a chuva, recreio coberto.
- Estações reais na quadra construída e no parquinho de ambos os campi, sem ocupar marcadores do jogador nem atravessar obstáculos; passeio na praça, boutique e academia após a saída.
- Atividades visuais repetem sem duplicar recompensas do ledger escolar. NPCs de lazer nunca movimentam a carteira da Kátia ou verba. As folhas de sprites de alta qualidade só são decodificadas para atores ativos.

## 10.0.0-beta.16 — Identidade visual de Kátia no quarto

- Nova folha de 14 poses aprovada por Rafael: Kátia mantém o rosto, cabelo loiro-acobreado e penteado cacheado da personagem principal durante o carinho e o sono.
- Os 66 quadros de movimento foram regenerados a partir das mesmas poses; o fallback e o modo de movimento reduzido usam a nova identidade. Rafael, duração, câmera, roupas e avanço do dia permanecem iguais.
- Atlas versionados e cache PWA renovado. A arte continua pré-calculada, sem interpolação custosa no celular.

## 10.0.0-beta.15 — Interior Engine e circulação dos NPCs

- 11 ambientes: 8 escolares, casa, boutique e academia. Iluminação e equipamentos próprios, novas peças integradas ao cenário isométrico e interações persistidas por campus/ambiente.
- NPCs escolhem destinos reservados, respeitam separação física de 0,46 unidades, evitam entradas e obstáculos, recalculam caminhos em caso de bloqueio e liberam reservas ao trocar de turno ou tarefa.
- Visitantes e atendentes da boutique e academia têm rotinas próprias sem interferência na carteira, merenda ou folha de pagamento escolar.
- Animação de atividade dos funcionários/alunos, posicionamento inicial separado e preservação de missões, dormir, treino, compras e estoque.
- Testes de regressão com ambientes decorados, aglomeração, horários, rotas, migração e economia. Benchmark de renderização sintética não substitui homologação em celulares reais.

## 10.0.0-beta.14 — Fluidez e desempenho do namoro e sono

- Quadros intermediários calculados fora do jogo (66 amostras, aproximadamente 12 fps de animação), preservando as 14 poses aprovadas, duração, câmera e avanço do dia.
- Páginas da animação carregadas apenas no quarto, preparadas em tempo ocioso e liberadas ao sair. Arte anterior permanece como fallback.
- Respiração localizada no cobertor, sem deslocar a cama; preferência por movimento reduzido respeitada.
- Cálculos de iluminação e amostragem bilinear otimizados no renderizador CPU, sem mudar a meta de FPS. Cena de descanso elimina geometria dinâmica desnecessária e evita mudanças de resolução durante o encontro.

## 10.0.0-beta.13 — Correção visual e animação na cama

- Rafael de barba e pijama azul em oito vistas isométricas ilustradas, totalmente coberto nos pés; o antigo modelo geométrico foi retirado.
- A cama do casal agora tem 14 quadros de interação diretamente no cenário, com câmera enquadrada e retorno à vista anterior no amanhecer.
- Projeção com profundidade comum aos renderizadores WebGL e CPU, sem duplicar a cama nem o avatar.
- Preserva o horário, o bônus, a carteira, a roupa e o registro de noites; inclui testes de regressão da arte e da passagem de dia.

## 10.0.0-beta.12 — Noite de Kátia e Rafael

- Rotina determinística: banco das 7h às 19h, percurso navegável, viagem entre cidades, Rafael de barba dormindo na cama de casal das 19h55 às 6h.
- Troca de roupa no momento do descanso: pijama azul e lilás floral; sequência de carinho, sono, transição noturna e amanhecer usando arte original aprovada.
- Interação livre na casa, com avanço seguro para 6h, bônus de disposição de +10% até 8h, histórico de noites descansadas e preservação do guarda-roupa.
- Um único fluxo de mudança de dia para folha, relatórios, salário, missões e recompensas; recarga durante a animação não duplica o descanso.
- PWA atualizada e testes determinísticos de rotas, horário, mudança de dia, persistência e assets.

## 10.0.0-beta.11 — Entrada da casa em TaquaCity

- Marquise substituída por moldura discreta junto à porta; soleira curta, calçada contínua e ponto de interação afastado da construção. Árvore lateral reposicionada para não encobrir o círculo.
- Entrada, plataforma e retorno compartilham coordenadas centralizadas. Kátia sai em posição livre ao lado do marcador. Salvamentos Beta 10 próximos à entrada seguem válidos, sem alteração da carteira ou do guarda-roupa.
- Testes de profundidade verificam personagem inteira e marcador completo em cinco ângulos frontais e laterais, no dia/noite, em retrato/paisagem. A oclusão pela casa em vistas de trás continua natural.

## 10.0.0-beta.10 — Estabilidade e recuperação

- Provador mantém o mesmo canvas e o foco dos controles ao girar ou demonstrar a caminhada; as poses avançam por tempo decorrido e a seleção de roupa fica disponível também na escola, sem alterar o uniforme escolar.
- Treino concluído registra cobrança e bônus exatamente uma vez, antes de começar o desembarque do equipamento. Cancelar antes de terminar continua gratuito. Voltar ao jogo durante a recuperação conserva a recompensa e a posição segura; a esteira mantém a orientação no retorno.
- Verificação manual distingue versões beta numericamente, rejeita metadados inválidos e não sugere downgrade. O Worker também distribui `version.json`.
- Testes específicos de versão, cobrança, persistência e controles; validação física em Android continua necessária.

## 10.0.0-beta.9 — Moda e animações de treino

- Dois modelos de vestido adicionais: Rosé Transpassado (96 moedas) e Sol de Verão (112 moedas). Preservados os quatro vestidos, preços, compras, extrato e seleção existentes.
- Provador com oito orientações, prévia de caminhada antes da compra e acesso pela boutique, espelho e guarda-roupa. Experimentar não muda o inventário nem cobra.
- Conjunto Movimento gratuito durante a academia, incluindo a caminhada na esteira e três agachamentos no treino funcional. Retorno ao traje selecionado após a sessão e cancelamento; cobrança e bônus sem alterações.
- Atlases WebP compactados, células de 256 px alinhadas pelos pés; passos alternados espelhados e vistas diagonais aproximadas. Assets e módulos novos incluídos no cache PWA.
- Novos testes de enquadramento dos atlases, compatibilidade de salvamentos, poses e provador.

## 10.0.0-beta.8 — Vida pessoal e mobilidade em TaquaCity

- Ruas, faixas e calçadas no mapa; travessias pedestres com colisão nas áreas de tráfego e conservação das rotas de ida e volta.
- Atalhos da cidade e missões pessoais seguem toda a rota até o balcão da boutique, esteira ou guarda-roupa, mesmo partindo da escola.
- Treinos de caminhada e funcional são atividades simuladas no cenário com preparação, exercício e retorno ao ponto seguro. Cancelamento e recarga não cobram; sessão concluída cobra uma vez e aplica o bônus existente.
- Relógio do HUD é sincronizado no momento da abertura dos menus, sem avançar após a pausa.
- Miniaturas de vestidos respeitam o layout dos cartões e não interceptam o toque nos controles da boutique e do guarda-roupa.
- HUD urbano acompanha missões pessoais, carteira mostra o estado do expediente, e salário pendente é recuperado no carregamento sem duplicar. Mantidos preços, trajes adquiridos, regras e economia escolar.

## 10.0.0-beta.7 — Medida do campus

- A área física externa do ponto de ônibus não entra no cálculo exibido do terreno escolar.

## 10.0.0-beta.6 — Ônibus animado e embarque

- Paradas escolares transferidas para o lado de fora do portão sul, com calçada, faixa exclusiva de ônibus e acesso de pedestres; a geometria escolar anterior e os salvamentos permanecem válidos.
- Ônibus cartoon verde-claro, modelo original com geometria de baixo custo integrada à câmera e iluminação, rodas em movimento, faróis, luz de freio, portas deslizantes e buzina de dois toques no mixer do jogo.
- Viagem com 11 etapas de simulação, embarque e desembarque pelos degraus, transição entre cenas, bloqueio de ações duplicadas e continuidade de rotas guiadas. Salvar/fechar no percurso guarda a última parada segura, sem cobrança ou viagem duplicada.
- Testes de geometria, colisões, várias frequências, estado da máquina e regressão de navegação em navegador; homologação em Android físico pendente.

## 10.0.0-beta.5 — Coleta sem falso indicador

- Movimento por rota, teclado, joystick (inclusive pequenos deslocamentos e frenagem), encontro, menu e pausa interrompem a coleta e o efeito correspondente. O indicador de ação e o destaque do recurso só voltam após 160 ms parada; a ação expressa de chegada permanece disponível.
- Nomes dos recursos no mapa são referências fixas, sem ícone de coleta; o ícone aparece na ação contextual e no ganho real. Renda de funcionários e horta permanece separada como verba, sem indicar coleta da Kátia.
- Testes de lógica em quatro frequências e cenário de interação no navegador; a homologação em Android físico permanece pendente.

## 10.0.0-beta.4 — Pontos de ônibus

- Paradas cobertas nos dois campi de DobraCity e em TaquaCity, com banco, placa de transporte, faixa tátil, iluminação e área de embarque.
- Pontos de viagem dos campi mantidos; chegada e embarque em TaquaCity foram alinhados à calçada da rua, sem alterar posições salvas anteriormente. O mapa destaca as paradas e rotas continuam integradas às missões e aos interiores. Viagens continuam gratuitas e sem simulação de percurso do veículo.
- Testes de colisão, acesso, rotas, mapa e viagem de ida/volta.

## 10.0.0-beta.3 — TaquaCity (prévia)

- Integração sobre o código do GitHub, preservando a escola, estoque, carreira, expansão, rotinas, relacionamento e renderização existentes.
- Viagens entre DobraCity e TaquaCity, interiores navegáveis da boutique, academia e casa, rotas entre cenas e restauração da localização.
- Carteira pessoal separada da verba escolar: salário fictício por turno, compra e uso de vestidos, sessão de academia limitada a uma por dia e recompensa de missão pessoal sem duplicação.
- Rafael no banco olha para frente quando sozinho; aproximação de Kátia muda o olhar com histerese. Coleta manual e por proximidade exige que Kátia esteja parada; ganho da horta não exibe indicação de coleta em caminhada.
- PWA com metadados de versão e atualização, suporte a versões beta no pacote estático e manutenção dos endereços de versões anteriores no GitHub Pages.
- Testes de regressão do repositório e testes específicos de cidade, economia pessoal, coleta, olhar e navegação entre cenas. A homologação visual e de FPS em dispositivos físicos permanece pendente.

## Arquitetura
- `web/model.mjs`: modelo de domínio, regras econômicas, migração do salvamento, missões e conquistas.
- `web/engine.mjs`: projeção ortográfica 3D, geometria, iluminação, renderização WebGL e fallback por software com Z-buffer; navegação A*.
- `web/world.mjs`: composição do campus, dos cinco interiores, obstáculos, locais de trabalho e personagens.
- `web/main3.mjs`: controlador do jogo, entrada, câmera, simulação, HUD, automação, persistência e efeitos.
- `web/legacy.html`: versão de compatibilidade anterior, disponível caso nenhum renderizador 3D possa iniciar.

## Verificação
`node tests/simulation.mjs` verifica regras do inventário, receitas, reciclagem, compra, missões, migração, rotas e geometria de todas as cenas. A versão não requer instalação de dependências para rodar.

## Persistência e limites
A economia é apenas fictícia. A versão usa armazenamento local do navegador, migrando o salvamento v1. Ganhos offline de horta e equipe são limitados a duas horas. Não há autenticação, ranking online, transações comerciais ou sincronização de conta. A renderização WebGL é preferida; a alternativa CPU usa a mesma geometria e lógica do jogo, com resolução adaptativa. A personagem Kátia tem ilustração original pré-renderizada com atlas de dezesseis poses de caminhada e quatro poses de repouso; o cenário mantém geometria 3D. O modo leve pode ser ativado pelo botão de desempenho ou com ?modo=leve. A rede de escolas possui construções independentes e equipe automatizada.

## Progressão e NPCs (v5)
Campus fictício de DobraCity com 36×32 unidades, mapa interativo, novos recursos desbloqueados por nível e funções contratáveis. `npc.mjs` usa máquinas de estados para deslocamento A*, execução de tarefas, pausas e desmotivação. Kátia incentiva funcionários e alunos pessoalmente. A motivação, energia e atividades são persistidas; NPCs trabalham no cenário ativo e não recebem pagamentos por tarefas não concluídas. O mapa e os personagens são ilustrativos, não reproduções da escola real.

## Fachada e renderização (v6)
A fachada de DobraCity é uma interpretação original das referências externas fornecidas: telhado de quatro águas, toldos verdes, muro ilustrado e portão aberto. As dimensões e os interiores continuam fictícios para o jogo. A animação é medida pela distância percorrida e o sprite usa a profundidade do cenário (WebGL e software), com preservação da área de colisão e dos caminhos.

## Controles e abertura (v6.1)
Joystick flutuante ancorado em cada toque ou clique no cenário. Arrastar aciona movimento analógico; tocar rapidamente seleciona o destino. Perda de foco e eventos de cancelamento zeram a entrada. O carregamento exibe etapas reais de criação da cena, decodificação de imagens e primeiro quadro renderizado.

## Abertura única (v6.2)
CSS crítico da abertura incorporado no HTML, pré-carga da arte WebP, estilos do jogo carregados sem bloquear o primeiro quadro. A escola permanece oculta e inerte até o primeiro quadro estar renderizado. A entrada não apresenta modal de boas-vindas nem recarrega a página na seleção automática do renderizador. O tutorial continua nas configurações. As três novas imagens WebP somam aproximadamente 712 KiB (contra 3,5 MiB dos PNGs).

## Cenário e paisagismo (v6.3)

- Campus original em DobraCity: alamedas de bloquetes, gramado com variação natural, fonte em praça circular, canteiros, pergolados, luminárias de jardim e quadros de avisos.
- O jardim e os caminhos usam superfícies simples em vez de blocos por junta, e funcionam nos dois renderizadores.
- A implantação do campus continua fictícia; a fachada segue inspirada nas fotos fornecidas.
- Novas barreiras físicas para os elementos de paisagismo, com teste de todas as rotas de interação nos dois campi antes e depois das construções.

## Correção urbanística (v6.4)
- Refeitório fora das alamedas nos dois campi, com acesso dedicado no campus de DobraCity.
- Parquinho infantil em vez da segunda quadra, com escorregador, balanços e caixa de areia; mantém o identificador e a atividade de lazer existentes.
- Mesmos IDs de construção e dados persistidos: não é necessário reiniciar o jogo.
- Testes de rotas e de sobreposição das construções com as alamedas.

## Gestão e rotinas escolares (v7.0)
- Horários do dia, aulas, recreios, merenda e descanso, com clima e avisos de mudança de período.
- Secretaria visitável, interiores detalhados, novas colisões de mobiliário e passagem coberta.
- Painel de gestão: limpeza, conservação, aprendizagem e satisfação, investimentos e manutenção.
- Prioridades por funcionário, capacitação com três níveis, melhorias por ambiente, desafio semanal.
- Separação suave entre personagens, passos de NPCs por distância, menos sobreposição de etiquetas.
- Cópia de segurança local; ajuste de resolução WebGL em telas pequenas e descarte de NPCs fora da tela.
- Testes automatizados de rotas nos campi e nos interiores, rotinas, manutenção, gestão, migração e recuperação de saves.
- Mantida a arte de Kátia em quatro direções. As rotinas são simuladas no ambiente ativo, não uma simulação persistente de todos os ambientes simultaneamente.

## v7.1 — Iluminação e telas
Postes e luzes das entradas têm alcance espacial, iluminando cenário e personagens nos dois renderizadores. A luz ambiente varia com amanhecer/entardecer. A protagonista possui oito direções e uniformes desbloqueáveis. Câmera panorâmica adaptativa, tela cheia quando disponível, interface para tablets/desktop e resolução ajustada à carga. Os NPCs em áreas não ativas executam trabalhos em segundo plano por intervalos simulados, sem duplicar tarefas da área ativa.

## v8.0 — Vida escolar e salvamento
- Personalidades determinísticas e necessidades individuais, vínculos e pausas, presença por horários, faltas simuladas, cobertura de faltas e folha diária fictícia.
- Calendário de sete eventos recorrentes, metas e recompensas, decoração festiva e novas conquistas. Personalização por posições seguras nos interiores, com móveis e colisões reais.
- Ambiente sonoro original, efeitos existentes e opção de desligar, PWA com cache offline e instalação quando o navegador oferece suporte.
- Cópias JSON portáteis e salvamento manual na nuvem, isolado pela identidade de acesso ao Site, em R2. A nuvem não substitui automaticamente o progresso local; sobrescrita/restauração pedem confirmação.
- Fonte estática em web/, Worker autossuficiente gerado por node scripts/build.mjs; npm test verifica simulação e API com armazenamento de teste.
- Não inclui aplicativos nativos de lojas nem simulação física simultânea de todas as salas; eventos, vínculos e cobertura são abstrações de jogo.

## v8.1 — Desempenho e som
- Índice espacial para colisões, A* com heap, malhas esféricas reutilizadas, setores de geometria com descarte fora da tela, buffer dinâmico sem realocações contínuas e iluminação CPU pré-calculada por setor.
- Atualização dos NPCs em passo fixo de 20 Hz, interpolação visual, qualidade adaptativa, modo leve WebGL e fallback CPU de resolução limitada. Pausa da renderização do cenário durante menus, mantendo o áudio ativo.
- Música instrumental original em loop, seis efeitos originais compactados e som ambiente diurno. Controles independentes de volume, confirmação de carregamento, ativação após gesto real e pausa ao ocultar a página.
- Teste local isolado (mesma máquina): malhas de 12 NPCs × 60 quadros 1046,5 → 329,6 ms; 45 rotas A* 189,0 → 110,8 ms. Não são medições de FPS em celular físico.

## GitHub Pages — edição estática

A edição GitHub Pages preserva o jogo completo em DobraCity, com gráficos, música, efeitos, NPCs e persistência local. O serviço de nuvem do Site original depende de Worker/R2 e não é executado pelo GitHub Pages. A edição estática mantém exportação/importação JSON para transportar o progresso entre navegadores e aparelhos. Não há transferência automática do progresso entre domínios.

```bash
npm test
npm run dev
npm run build:pages
```

Não há dependências externas de execução. O build gera `pages-dist/` com recursos, manifesto PWA e service worker ajustados para o subdiretório do repositório. A publicação usa o conteúdo gerado na branch `gh-pages`, pasta raiz. No GitHub, selecione Settings → Pages → Deploy from a branch → gh-pages → / (root). A edição hospedada originalmente no ChatGPT continua usando `npm run build`.

Arquivos: `scripts/build-pages.mjs` adapta a edição estática; `worker/api.mjs` é exclusivo do ambiente original. Os dados dos jogadores ficam no navegador ou, na edição original, no armazenamento privado da plataforma; não fazem parte deste repositório.

A exportação pública contém os atlas WebP usados pelo jogo; os três PNGs antigos de desenvolvimento, redundantes e não referenciados, não são distribuídos. O identificador privado do Site original não é incluído. Para publicar o Worker em outro ambiente, configure a identidade e o armazenamento nesse ambiente.

## v8.2 — Performance Update
- Meta automática de 30 FPS no celular e no fallback CPU; limites ajustáveis de 30, 60 e 120 no WebGL, limitados pela taxa real da tela e pela capacidade do aparelho.
- Deadline de renderização sem deriva e simulação a passo fixo de 60 Hz, com IA a 20 Hz e limite de recuperação após pausas.
- Cache de poses dos NPCs com translação de vértices, malhas dinâmicas reutilizadas, decoração em frequência menor e cache estático de copas/flags no CPU.
- Menos atualizações do DOM, resolução dinâmica mais sensível a perdas de FPS, antialiasing WebGL desativado para reduzir carga, câmera CPU quantizada e opção de tentar WebGL novamente.
- Monitor opcional com FPS observados, meta, renderizador, escala e duração média do quadro no thread principal. O monitor não é uma medição do tempo de GPU.
- A meta de FPS não é garantia de desempenho em hardware real. O modo CPU sacrifica animações decorativas e resolução para preservar a jogabilidade.

## v8.2.1 — Cenários e navegação

- Biblioteca de DobraCity reorganizada com acesso pavimentado e ponto de entrada externo.
- Contrato único de pontos de interação, com separação entre objeto visual e parada navegável, altura do piso, distância de interação e validação de percurso.
- Novo mapa local gerado pelo cenário, com caminhos, construções, mobiliário, lotes e posição da personagem.
- Testes de regressão de alcance e colisão em ambos os campi e nas salas.
- Câmera com amortecimento contínuo e zona de tolerância, sem arredondamento em blocos. Resolução e detalhe não mudam durante a caminhada; quedas artificiais de cadência não reduzem resolução quando a renderização está barata. Antisserrilhamento WebGL e separação de profundidade dos cruzamentos de pavimento.

## v8.2.2 — Identidade visual PWA

- Nova arte original de instalação em 192/512 px, variantes maskable separadas com área segura, favicons PNG/ICO e Apple Touch Icons 152/167/180 px.
- Metadados, cache offline, URLs versionadas e testes de dimensões e entrega de arquivos. O identificador do PWA e as chaves de progresso permanecem inalterados.

## v8.2.3 — Áudio e integração Android

- Música e ambiente migrados para Web Audio, evitando transformar o jogo em player de música em uso normal.
- Pausa no segundo plano, retomada da posição, cancelamento de efeitos e proteção contra decodificação atrasada.
- Player de compatibilidade com capa PWA atual, metadados e botões play/pause/stop; limpeza da sessão ao ocultar o jogo.

## v8.2.4 — Nitidez em movimento e regressão

- Buffer de renderização maior em CPU e WebGL; limites de resolução estáveis durante a caminhada.
- Cache estático ortográfico incremental: deslocamento inteiro por pixel, reuso de cor/profundidade, renderização das faixas expostas e invalidação na rotação, zoom ou iluminação.
- Filtragem bilinear de sprites CPU sem vazamento entre quadros. Monitor informa resolução real.
- Testes de paridade visual e profundidade, 49 deslocamentos assinados, filtros e política de resolução; validação do build estático e workflow de regressão.

## v8.2.5 — Estabilidade, salvamentos e controles
- Correção da seleção de backup válido e proteção da cópia anterior.
- Renda offline integrada à rede de campi; posição persistida e validada.
- Seletor gráfico sem recarregamento, ícones de controle e menu e melhor área de toque.
- Cache offline de áudio, edição legada e atualização explícita do PWA.
- Cobertura de 928 pontos em 64 configurações e teste de Chromium móvel.

## v8.3.0 — Escola viva e gestão de recursos
- Estoque real por campus, compras, transferência de mochila e reposição diária.
- Funcionários usam insumos para produzir resultados, alunos consomem refeições reais.
- Quatro projetos semanais por unidade, com recompensas únicas e indicadores.
- NPCs permanecem no local durante reformas, recalculando as rotas.
- Regressões de conservação do inventário, limites, tarefas bloqueadas, recompensas, migração, rotinas e interface Chromium.
- Recuperação do contexto de áudio interrompido, fechado ou com retomada pendente; ação explícita de reativação e testes de regressão.

## v8.3.1 — Interface mobile e ícones clássicos
- Restaurados os seis ícones coloridos anteriores da navegação.
- Grade de HUD sem sobreposição de câmera, ação e barra.
- Posicionamento de rótulos evita controles e bordas, com validação geométrica e cinco resoluções de navegador.

## v8.3.2 — Força do Amor

- Rafael sentado na praça, com camiseta rosa e bermuda jeans.
- Encontro de cinco segundos, corações e bônus temporário de velocidade sem multiplicar recompensas.
- Prazos persistentes, sprites multidirecionais e cache offline.
- Testes de duração, recarga, salvamento e navegação até a praça.

## v8.3.3 — Alimentação organizada

- Coleta de ingredientes única por campus: recebimento inicial ou horta construída.
- Cozinha para preparo; distribuição no refeitório assim que construído.
- Objetivos de preparo, distribuição, assistência individual e reciclagem distintos; recompensas já resgatadas preservadas.
- Regressão para os dois campi e todas as combinações de horta/refeitório.

## v8.3.4 — Encontro na praça

- Corrige a sobreposição do banco sobre o corpo de Rafael e Kátia.
- Ancoragem dos quadris e projeção dos pés em ambos os renderizadores.
- Direções diagonais corretas, etiqueta acima do rosto e toque direto no Rafael.
- Testes de projeção em oito ângulos e de oclusão no cenário real.


## v8.4.0 — Campanha e fluxos

- Guia contextual para as oito missões, navegação direta, orientações para mochila cheia e construção no campus correto.
- Recompensas diárias, semanais, eventos e projetos concluídos são concedidas antes de expirarem, uma única vez.
- Organização dos desafios no menu Missões, progresso da campanha e ações de recuperação de inventário.
- Intervalo de atividades pedagógicas persistente, validação de localização e recuperação de estados de NPCs.
- Regressão da campanha completa e dos fluxos de recompensa, inventário, salvamento e campus.

## v8.4.1 — Tela cheia

- Missão e relógio seguem a altura real do cabeçalho de recursos, respeitando as áreas seguras do dispositivo.
- Entrada e saída de tela cheia sincronizam ícone, acessibilidade, renderização e joystick.
- Testes de navegador para áreas seguras, transições e ausência de sobreposição, preservando o progresso.

## v8.4.2 — Pátio da biblioteca

- Entrada e circulação da biblioteca abertas e livres de obstáculos altos.
- Banco, decoração e árvore redistribuídos; papel deslocado ao sul da avenida.
- Praça romântica, fontes, missões e salvamento preservados.
- Teste de regressão do corredor livre e dos pontos de interação em todos os estados de construção.


## v8.5.0 — Escola viva

- Rotas de missão encadeadas, com cancelamento explícito e chegada à estação interna.
- Nove objetivos permanentes após campanha, aproveitando progresso já acumulado.
- Cadência de trabalho compartilhada de 75 minutos escolares, prevenção de duplicação e recuperação gradual de motivação.
- Transferências de estoque em lote, interface compacta opcional e desafios centralizados.
- Textos contextuais do encontro romântico; sem alteração do multiplicador ou dos sprites.
- Testes de navegação entre ambientes, economia por 30 dias, estoque e persistência.
- Mapa com destino da missão destacado e trajeto do segmento atual.

## v8.5.1 — Fluidez e eficiência
- Suspensão explícita em segundo plano, menu com frequência reduzida e retomada sem duplicar callbacks.
- Diagnóstico local de FPS e intervalos de quadro, separado por movimentação e repouso.
- Cache de marcadores e correção da alternância de posicionamento do rótulo da Kátia.
- Testes de regressão do agendamento e diagnóstico. O desempenho e a autonomia reais dependem do dispositivo.

## v8.5.2 — Visibilidade e entradas
- Acesso aberto ao refeitório, corredor lateral do laboratório e visualização de Kátia quando encoberta. Testes de visibilidade de todas as entradas construídas dos dois campi.
- Corrigida a precisão incompatível entre etapas dos shaders GLSL, que podia impedir a inicialização WebGL.

## v8.5.3 — Pátio reorganizado
- Mudança física do laboratório para um terreno independente, afastado do refeitório. Praça conectada às avenidas e paisagismo fora da passagem.
- Removida a transparência sobre obstáculos; mantida a correção de inicialização WebGL.
- Verificação de 45 pontos do corpo em oito rotações e do acesso direto à praça.

 
## v8.6.0 — Missões e gestão
- Acesso direto à próxima tarefa e recuperação de espaço insuficiente para ingredientes.
- Relatório financeiro e operacional diário da rede, com histórico dos últimos sete dias encerrados.
- Versão e atualização manual em Configurações, sinal persistente de atualização disponível.
- Testes de regressão para contabilidade, virada do dia, migração, interface e fluxo de missão.

 
## v8.7.0 — Rotinas escolares inteligentes
- Agenda de alunos por período, atividades variadas, recuperação no recreio e merenda sem consumo duplicado.
- Necessidades e atividades compartilhadas entre simulação visual e de outros ambientes, com persistência.
- Recuperação gradual mesmo sem estoque de comida; fome permanece registrada.
- Painel Pessoas com presença, rotina prevista e atenção necessária.
- Testes de regressão de agenda, estoque, persistência e dia escolar nos dois campi.

 
## v8.8.0 — Expansão cultural
- Novo setor oriental opcional para cada campus, sem deslocar construções originais.
- Sala de artes e sala de música com atividades, melhorias e projeto de expansão.
- Mapa e salvamento reconhecem terrenos e interiores novos.
- Regressão dos lotes, desbloqueios, caminhos, saldo, recompensa e persistência.

## v8.9.0 — O amor que inspira
- Diário do casal, dez momentos, quatro marcos, histórico dos últimos 12 encontros e rota até o banco em DobraCity.
- Diálogos durante o encontro e memórias persistidas após a conclusão. Mantidos os sprites e a duração e frequência do turbo.
- Regressão de progressão, contexto, cooldown, migração, backup e interface do diário.

## v9.0.0 — Fluidez e qualidade visual
- Posição visual interpolada e compartilhada por câmera, sprite, sombra e etiquetas; NPCs com etiquetas sincronizadas.
- Atlas WebGL sem amostragem de poses vizinhas e cache noturno CPU independente da posição da câmera.
- Preferência Cenário limpo, compatível com salvamentos anteriores.
- Regressão a 30–144 Hz, iluminação, profundidade, filtros de atlas, persistência e interface.


## v9.0.1 — Correção de cintilação
- Corrige faces coplanares e pavimentação em cruzamentos, cumeeiras estreitas e detalhes da fonte.
- WebGL usa profundidade estrita e atributos compatíveis com sprites sentados; CPU mantém o primeiro fragmento em empate.
- Etiquetas conservam posição válida e têm atraso de 130 ms para reaparecer; personagens seguem altura das superfícies sem alterar colisões.
- Cache e release estática renovados; regressões adicionais para estabilidade visual.

## 9.2.0 — Sincronização GitHub Pages e evolução das missões

- Base preservada: todos os sistemas da versão 9.0.1 (campanha, estoque, fluxo escolar, gestão, expansão, relacionamento, salvamento, renderização e PWA).
- Diário com missões simultâneas, objetivos contextuais, sete temporadas, histórico, fixação, delegação e recompensas contabilizadas na gestão. As missões não substituem a campanha original. As missões completas do dia são liquidadas antes do fechamento do relatório.
- Banco do casal com quatro atlas de oito ângulos e transição de aproximação, sentar e carinho; sprites e geometria anteriores permanecem como fallback. Preservados os diálogos, memórias, multiplicador e cooldown da versão 9.0.1.
- Página e módulos com versão imutável; cache PWA 9.2.0 e verificação do service worker sem cache HTTP. Dados locais permanecem no mesmo armazenamento.
- TaquaCity e economia pessoal são uma expansão futura, não incluída nesta versão.
