# Kátia: Escola dos Sonhos

**Um jogo isométrico 2.5D original de gerenciamento escolar e evolução de uma comunidade, ambientado na cidade fictícia de DobraCity.**

**Versão 11.0.0-beta.8 — Um Mundo Vivo (renderização mais eficiente e atualização verificada)** · Português brasileiro · JavaScript ES Modules · WebGL · PWA · Node.js para desenvolvimento

## Sobre o jogo

Kátia começa com uma escola simples e transforma o campus coletando recursos, organizando atividades, construindo espaços e incentivando alunos e funcionários. O jogador gerencia a escola, acompanha o calendário e as necessidades dos personagens e desbloqueia novos campi conforme evolui.

- Mundo 3D navegável, câmera adaptativa, ciclo de dia e noite e iluminação.
- NPCs com tarefas, energia, motivação, rotinas, pausas e progressão.
- Economia fictícia, missões, melhorias, recursos e gestão escolar.
- Joystick flutuante por toque, controles de teclado e suporte a diferentes telas.
- Trilha original, efeitos sonoros, volumes independentes e ajustes de desempenho.
- Meta de 30 FPS no celular, limites WebGL de 30/60/120 FPS e monitor de desempenho em Configurações. O modo CPU tem meta máxima de 30 FPS e resolução adaptativa; o resultado real depende do hardware.
- Salvamento automático local, backup JSON e instalação PWA quando suportada.
- TaquaCity com viagens, boutique, academia e casa navegáveis; carteira pessoal e salário independentes da verba escolar, guarda-roupa e missões de exploração. Paradas de ônibus cobertas e integradas ao mapa permitem embarcar e retornar de graça.
- Boutique com seis vestidos, três modelos, provador de oito posições e caminhada demonstrativa. Conjunto esportivo gratuito durante as sessões de treino, com retorno à roupa anterior.
- Coleta por proximidade somente quando Kátia está parada; Rafael espera olhando para frente e volta o olhar para Kátia quando ela se aproxima.
- Entrada da casa com acesso pavimentado livre: sem marquise sobre Kátia nem degrau sob o círculo de interação; retorno pela mesma área, preservando o progresso.

- Rotina noturna: Rafael sai do banco às 19h, percorre os caminhos da escola e TaquaCity, dorme em casa das 19h55 às 6h, e retorna ao banco às 7h. O casal pode escolher descansar e avançar para o amanhecer com animações românticas em pijamas, bônus de disposição até as 8h e salvamento seguro.

## Publicação

O código-fonte fica em `main`; a edição estática é gerada por `npm run build:pages`, validada por `node scripts/check-pages.mjs` e publicada em `gh-pages`. O [jogo no GitHub Pages](https://rafaelgtejeda.github.io/katia-escola-dos-sonhos/) permite instalação PWA e salvamento local, mas não dispõe da API de backup remoto do Worker. `version.json` informa a versão publicada e o Service Worker mantém os arquivos de cada versão isolados.

## Executar localmente

Requisitos: Node.js 20+ (recomendado 22 ou superior), npm e navegador moderno com WebGL. Não é necessário instalar bibliotecas para executar a versão atual.

```bash
git clone https://github.com/rafaelgtejeda/katia-escola-dos-sonhos.git
cd katia-escola-dos-sonhos
npm run dev
```

Abra http://localhost:4173. Use WASD ou setas no computador; no celular, toque para definir um destino ou arraste para conduzir Kátia.

## Comandos

| Comando | Resultado |
|---|---|
| `npm run dev` | Servidor local de desenvolvimento |
| `npm test` | Compila o Worker e executa os testes de regressão e arquitetura |
| `npm run build:pages` | Gera a edição estática em `pages-dist/` |
| `npm run build` | Gera o Worker para o ambiente original |

## Arquitetura e padrões de projeto

A aplicação adota **arquitetura modular em camadas**, inspirada em separação de responsabilidades. Não é uma implementação integral de Clean Architecture: módulos históricos ainda misturam algumas responsabilidades.

| Camada | Módulos principais | Responsabilidade |
|---|---|---|
| Domínio | `model.mjs`, `school.mjs`, `life.mjs`, `city.mjs`, `collection.mjs`, `mission-engine.mjs` | Regras da escola, progressão, inventário, rotinas e economia |
| Aplicação | `main3.mjs`, `npc.mjs` | Orquestração do jogo, ações, IA e loop de simulação |
| Apresentação | `world.mjs`, `engine.mjs`, `animation.mjs`, `joystick.mjs`, HTML/CSS | Cenário, renderização, animação e interface |
| Infraestrutura | `save-repository.mjs`, `save-tools.mjs`, `audio.mjs`, `deployment.mjs` | Persistência, áudio, configuração e adaptadores |
| Servidor (opcional) | `worker/api.mjs` | Backup remoto isolado por usuário no ambiente original |

**Padrões implementados:** Repository para acesso a progresso, Strategy para selecionar backup remoto ou somente local, Adapter para HTTP e armazenamento do navegador, injeção de dependências no repositório, máquinas de estados nos NPCs e duas estratégias de renderização (WebGL e software).

Leia [a arquitetura detalhada](docs/ARCHITECTURE.md) e o [histórico de versões](docs/CHANGELOG.md).

## Organização do repositório

```text
web/               Jogo, módulos ES, interface e assets
  assets/          Arte otimizada, trilha e efeitos
  model.mjs        Estado e regras de domínio
  main3.mjs        Controlador e composição
  save-repository.mjs   Porta de acesso ao progresso
  deployment.mjs        Configuração do ambiente
worker/            API opcional de backup na nuvem
scripts/           Desenvolvimento e builds
tests/             Testes automatizados
docs/              Arquitetura e histórico
pages-dist/         Build estático (gerado, não versionado em main)
dist/              Build Worker (gerado, não versionado)
```

## Publicação GitHub Pages

A edição web estática usa os arquivos gerados por `npm run build:pages`. A branch `gh-pages` contém somente o build publicado. No GitHub, configure Settings → Pages → Deploy from a branch → gh-pages → / (root).

Jogue online: https://rafaelgtejeda.github.io/katia-escola-dos-sonhos/

Use sempre o endereço principal para receber atualizações. Os endereços versionados são instantâneos históricos.

GitHub Pages não executa o Worker nem a API de nuvem. A edição estática mantém o progresso no navegador e permite exportar/importar JSON. Para transferir o progresso de outro domínio, exporte o backup na origem e importe no destino. Não há sincronização automática.

## Desenvolvimento e qualidade

- Mantenha regras de negócio no domínio e APIs externas nos adaptadores.
- Use módulos com responsabilidade clara, nomes descritivos e dependências explícitas.
- Preserve os identificadores de entidades e versões de saves ao alterar o jogo.
- Cubra regras novas, migrações, regressões e estratégias de infraestrutura com testes.
- Não publique segredos, dados reais de alunos, arquivos de progresso ou credenciais.
- Atualize a documentação quando alterar contratos, comandos e comportamento.

## Limitações

O jogo não é um sistema de gestão escolar real. O campus é fictício, a economia é simulada e os dados não representam pessoas ou instituições reais. O modo de compatibilidade usa renderização por software. O desempenho depende do aparelho e do navegador. O código e os ativos são disponibilizados neste repositório sem uma licença de redistribuição definida; não presuma permissão para reutilização comercial.

A exportação utiliza os atlas WebP em vez dos PNGs antigos e não inclui credenciais nem a identidade privada do Site original.

### Correções 8.2.1

- Biblioteca municipal reposicionada, com acesso pavimentado; rotas e pontos de parada usam as mesmas coordenadas.
- Marcadores com altura calculada a partir do piso real e distância de segurança dos obstáculos.
- Mapa local com caminhos, lotes, prédios, móveis, posição da Kátia e destinos interativos.
- Testes automatizados cobrem os dois campi e seis ambientes internos, antes e depois das construções.
- Câmera suavizada sem saltos de coordenadas, qualidade estável durante o movimento, antisserrilhamento WebGL e camadas de pavimento sem sobreposição de profundidade.

### Ícones PWA (8.2.2)

Nova identidade visual com o retrato da Kátia, livro e escola. O manifesto usa PNG de 192 e 512 pixels para instalação e um conjunto separado de ícones maskable com margem segura. O HTML declara favicons de 16, 32 e 48 pixels (além do ICO) e Apple Touch Icons de 152, 167 e 180 pixels. Os caminhos versionados evitam misturar a arte antiga com a nova; os ícones também são pré-armazenados para uso offline. A atualização do ícone de um PWA já instalado depende do sistema e do navegador.

### Áudio do jogo (8.2.3)

Música e ambiente usam o mixer Web Audio por padrão, sem elementos de mídia contínua que acionem o player do navegador. Os sons pausam quando o documento fica oculto ou sai de página, retomando a posição ao voltar. Se a API ou a decodificação falhar, o player de compatibilidade usa Media Session com a capa PWA atual e controles de reprodução. A exibição final de controles nativos depende do navegador e do Android/iOS.

### Nitidez em movimento (8.2.4)

O renderer CPU usa resolução interna maior, mantém a cena estática em cache e desloca os buffers de cor e profundidade juntos a cada movimento ortográfico da câmera. Somente faixas recém-expostas são recalculadas. A rotação, zoom, iluminação, mudança de cenário e redimensionamento invalidam corretamente o cache. O WebGL usa maior densidade de pixels e ambos os renderers protegem a nitidez durante o movimento; sprites CPU passam por filtragem bilinear com alfa. O monitor mostra dimensões reais do buffer.

### Política de regressão

Antes de publicar, executar `npm run validate:release`. Toda correção deve incluir teste automatizado que reproduza o defeito, sempre que tecnicamente possível. Os testes existentes cobrem economia, saves, NPCs, cenários, caminhos e interações, áudio, PWA, FPS e renderização. A suíte de renderização compara pixel a pixel (cor e profundidade) o cache deslocado com uma renderização integral. A validação estática também verifica os arquivos reais que serão publicados. A automação em `.github/workflows/regression.yml` executa as verificações em pushes e pull requests para main. Uma aprovação nos testes não substitui a verificação de fluidez no aparelho físico.


### Estabilidade e controles (8.2.5)

- Controle de qualidade com velocímetro, três modos, indicação independente da renderização CPU/WebGL e alteração sem recarregar a página.
- Ícones vetoriais dos controles principais e menu; alvos de toque maiores em smartphones.
- Salvamento validado antes da migração: backup íntegro preservado quando a cópia principal contém dados inválidos.
- A localização da Kátia é restaurada quando válida, com recuperação de colisões durante a construção do cenário.
- A rede escolar recebe 5 moedas a cada 20 segundos enquanto possuir pelo menos uma horta, inclusive offline (limite de duas horas), independentemente do campus ativo. Frações de período são preservadas.
- O PWA pré-armazena o áudio e a edição legada; atualizações aguardam o fechamento do jogo ou aprovação em Configurações. Mantém um cache anterior para versões abertas.
- A suíte verifica 64 configurações externas e 928 destinos com percurso de ida e volta. O teste Chromium móvel verifica controles, persistência e offline. Para executá-lo localmente, instale Playwright 1.62.1, rode `npx playwright install chromium` e `npm run build:pages && npm run test:browser`.
- A taxa de FPS deve ser medida em um smartphone físico: Chromium automatizado não reproduz a GPU, temperatura ou condições reais de cada aparelho.

### Escola viva e gestão de recursos (8.3.0)

- **Escola → Estoque escolar:** despensa independente da mochila, por campus. Guarde e retire ingredientes, refeições, livros e papel, ou encomende lotes com a verba disponível. Cada unidade começa com estoque e recebe reposição diária limitada pela capacidade.
- A merendeira prepara refeições com ingredientes do estoque; alunos e funcionários consomem refeições disponíveis. Professores usam papel e o estagiário utiliza livros quando há biblioteca ou papel para apoiar a sala. Tarefas bloqueadas por falta de material não rendem dinheiro, XP ou indicadores de trabalho.
- Quatro projetos semanais independentes por campus: merenda, aprendizagem, biblioteca e cuidado. Ações válidas da Kátia e da equipe acumulam progresso, com uma recompensa por projeto a cada semana.
- NPCs preservam a posição em reformas na mesma área e recalculam suas rotas. Estudantes fazem atividades escolares durante as aulas e descansam no recreio.
- Salvamentos antigos recebem o estoque inicial sem alterar sua verba, mochila ou construções. Os preços e quantidades são parâmetros de equilíbrio do jogo e podem ser ajustados após testes com jogadores.

- Recuperação de áudio quando Android interrompe ou encerra o contexto Web Audio. Configurações → Reativar áudio permite recuperar manualmente sem redefinir o progresso ou alterar os volumes. O som continua pausado fora do jogo.

### Interface mobile (8.3.1)

- Ícones coloridos originais da barra inferior restaurados; o menu mantém seus seis atalhos.
- Grade responsiva reserva regiões separadas para a câmera, ação e navegação, respeitando orientação e áreas seguras.
- Rótulos de cenário evitam os controles e bordas por meio de cálculo geométrico, com medições do HUD apenas quando o layout muda.
- Regressão Chromium mede a interface em cinco resoluções de retrato, paisagem e desktop.

### Força do Amor (8.3.2)

Encontre Rafael no banco ao lado da fonte da praça municipal. Kátia senta ao lado dele durante cinco segundos; os corações ativam um bônus de 50% na velocidade de caminhada e coleta e no ritmo de atividades com espera, por 60 segundos. O reencontro fica disponível novamente após três minutos. Os prazos são preservados no salvamento e expiram mesmo com o jogo fechado.

### Alimentação organizada (8.3.3)

Receba ingredientes no pátio até construir a horta; depois, colha exclusivamente nela. Prepare a merenda na cozinha e sirva no balcão provisório até construir o refeitório, que passa a ser o único espaço de distribuição. O estoque escolar continua acessível e usa quantidades reais. A missão principal acompanha refeições servidas, o projeto acompanha preparo, e o desafio semanal acompanha reciclagem.

### Encontro na praça (8.3.4)

Os sprites sentados usam ancoragem no assento e profundidade em dois segmentos, com orientação corrigida. A identificação de Rafael fica acima da cabeça. Toque no personagem para caminhar até o ponto de encontro.


### Campanha e fluxos (8.4.0)

- As oito missões principais têm orientação de próximo passo, destino e requisitos.
- Desafios diários, semanais, eventos e projetos ficam reunidos em Missões. Recompensas concluídas são garantidas antes da renovação do calendário.
- Mochila cheia: reciclar, guardar, usar ou descartar itens com confirmação; capacidade de melhorias compatível com o salvamento.
- Rotas para estações internas, cozinha, biblioteca de outro campus e pessoas mais claras; aula com intervalo persistente.
- A campanha inteira é simulada sem alterar artificialmente o progresso em `tests/campaign.mjs`, incluindo recompensas, estoque, migração e recuperação de estados.

### Tela cheia (8.4.1)

HUD superior organizado em grade de fluxo, respeitando recortes e áreas seguras. O botão de tela cheia atualiza estado e ícone e a transição cancela apenas a entrada ativa do joystick, sem recarregar a partida.

### Pátio da biblioteca (8.4.2)

O campus municipal tem um acesso mais amplo à biblioteca, sem pérgola ou mobiliário atravessando a circulação. O banco e a árvore ficam na área periférica, e a coleta de papel foi deslocada para o lado sul da avenida. A praça de Rafael e os demais pontos interativos foram preservados.


### Escola viva (8.5.0)

- Navegação de missão com itinerário entre salas, saída pelo ponto de porta, chegada ao prédio e estação interna; cancelamento pelo botão de ação, toque ou joystick.
- Nove metas permanentes após a campanha, com progresso cumulativo e recompensas únicas.
- Cadência de trabalho comum por funcionário (75 minutos escolares) em cenas visíveis e remotas, persistida e sem recompensa duplicada. Pausas de autocuidado e recuperação no fim do expediente.
- Estoque com transferência em lote e interface compacta opcional; desafios semanais centralizados em Missões.
- Encontro com Rafael com etapas de texto durante a animação, mantendo duração e bônus existentes.
- Regressão de jornadas entre salas, 30 dias de economia/folha, conservação de objetos, persistência e recompensas.
- Mapa destaca o próximo destino da missão e traça o segmento navegável no ambiente atual.


### Fluidez e eficiência (8.5.1)
- Configurações → Diagnóstico de fluidez: caminhe por pelo menos dez segundos, fique parada por dez segundos e reabra as configurações. Mostra FPS observado, P95 dos intervalos, quadros acima de 50 ms e duração de cada amostra. Zerar inicia uma nova medição. Não mede diretamente potência ou bateria.
- Menus têm processamento periódico a cada 250 ms; em segundo plano o loop é suspenso e retomado sem acumular passos de simulação. A horta mantém sua regra de tempo real.
- Marcadores reaproveitam geometria enquanto a cena e a seleção não mudam; rótulo da personagem conserva a posição validada entre atualizações.

### Visibilidade e entradas (8.5.2)
- Refeitório com acesso aberto e piso mais largo; entrada do laboratório deslocada para a lateral do corredor. Kátia permanece identificável atrás de elementos opacos: apenas os pixels ocultos são semitransparentes. O banco e os personagens sentados mantêm a oclusão original.

### Pátio reorganizado (8.5.3)
- Laboratório transferido para o setor leste de DobraCity, com praça de entrada independente e ligação às duas avenidas. Árvores e banco que interferiam no acesso foram reposicionados. Refeitório permanece no setor oeste. Retirada a transparência da versão 8.5.2; a profundidade natural do cenário é preservada.
 
### Missões e gestão escolar (8.6.0)
- Próxima ação da campanha diretamente no cartão do HUD, com orientação para liberar espaço antes de buscar ingredientes.
- Gestão → Relatório diário: receitas e despesas por categoria, saldo inicial e final e atividades na rede, com histórico de sete dias encerrados e dia atual. A contabilização começa na atualização; o primeiro dia pode ser parcial.
- Configurações mostra a versão atual, verificação manual e indicador persistente quando há atualização pronta. O progresso é salvo antes de aplicar.

 
### Rotinas escolares inteligentes (8.7.0)
- Alunos alternam entre aulas, recreio, merenda e saída conforme o relógio; recuperam energia nas pausas e diversificam as atividades usando ambientes desbloqueados.
- Atividades e necessidades têm controle de frequência persistente compartilhado entre pessoas visíveis e simuladas fora do ambiente, sem duplicar resultados ao trocar de sala.
- Merenda consome estoque real; ausência de estoque não bloqueia indefinidamente todas as demais tarefas.
- Menu Pessoas mostra o período, presença, necessidades de atenção e rotina prevista de cada personagem. A rotina é uma previsão, não rastreamento físico entre salas.

 
### Expansão cultural (8.8.0)
- Construir → Expansão do terreno: desbloqueie 14 unidades adicionais de largura em cada campus, de forma independente, com novas avenidas e praças.
- Sala de artes e sala de música com interiores próprios, atividades pedagógicas, melhorias e decoração.
- Projeto Cultura na escola: complete três atividades em cada nova sala, ganhe uma recompensa única de 180 de verba.
- Os cinco espaços originais, oito missões e conquistas da campanha continuam independentes. O terreno e as novas salas são opcionais; a localização e o progresso são preservados ao salvar.

### O amor que inspira (8.9.0)
- Pessoas → Kátia e Rafael: diário do casal com histórico, lembranças, dias juntos e quatro marcos de vínculo.
- Dez encontros com frases próprias; o clima e horário escolhem momentos diferentes.
- O turbo continua sendo +50% por um minuto, com três minutos entre ativações. Encontros completos são registrados a partir desta versão; os salvamentos e boosts anteriores continuam compatíveis.

### Fluidez e qualidade visual (9.0.0)
- Interpolação de movimento entre passos fixos da simulação: a câmera, o sprite, a sombra e a etiqueta da Kátia usam a mesma posição visual, sem mudar colisões ou progresso.
- Etiquetas dos NPCs acompanham a posição interpolada; a direção cardinal utiliza a mesma seleção de oito direções.
- Filtro de sprites WebGL limitado ao quadro do atlas. Iluminação completa e estável durante o movimento no renderizador CPU, preservando o cache de terreno à noite.
- Configurações → Cenário limpo: opção para ocultar nomes distantes, mantendo destinos ativos, marcadores e mapa; desativada inicialmente para preservar a interface.
- A meta de FPS segue dependente do dispositivo. A RAKA Engine não é uma dependência desta versão.


### Correção 9.0.1 — Estabilidade durante a caminhada
Profundidades separadas para pavimentos, toldos, bandeiras e escorregador; desempate estável na rasterização CPU; etiquetas com histerese temporal e pés e sombras sobre pisos elevados. Mantém as funcionalidades da 9.0.0 e as versões PWA anteriores.

### Versão 9.2.0
A campanha original continua disponível no diário de missões. O novo motor de objetivos mantém estado serializável e oferece temporadas, missões contextuais, histórico, atribuição à equipe e recompensas registradas no relatório financeiro. O banco do casal usa atlas de oito direções e etapas de encontro, mantendo o sistema de relacionamento e o bônus original.
Para atualizar a PWA, abra Configurações → Verificar; se houver atualização, toque em Atualizar. Não apague o armazenamento. A distribuição estática usa módulos imutáveis por versão e o cache antigo permanece disponível durante a transição.

### Coleta e indicadores (10.0.0-beta.5)
As regras de coleta e apresentação compartilham o mesmo estado de movimento: ao caminhar, frear, usar teclado/joystick, entrar em encontro ou abrir menu, a notificação local de coleta é encerrada. A ação por proximidade só reaparece após 160 ms parada. Os locais continuam identificados pelos nomes, e renda passiva é indicada separadamente.

### Transporte animado (10.0.0-beta.6)
A parada foi transferida para uma nova faixa pública de 5,2 unidades junto à saída dos campi; os prédios anteriores não foram deslocados. O transporte gratuito utiliza um ônibus cartoon original, buzina integrada ao volume de efeitos, abertura de portas, caminhada de embarque, subida no degrau, partida, transição, chegada e desembarque. A viagem bloqueia controles de locomoção e ações duplicadas até terminar. Em caso de fechamento do jogo, o progresso é salvo na parada segura mais recente, não dentro do veículo. Rotas para lojas e escola continuam depois do desembarque.


### TaquaCity integrada (10.0.0-beta.8)
- Os trechos de asfalto fora das duas faixas são colisões de pedestres, não edifícios; o transporte mantém a sua simulação independente.
- O itinerário da vida pessoal resolve o local e a estação ao longo de campus, ônibus, cidade e interior. O HUD prioriza missões pessoais em TaquaCity sem descartar a missão escolar fixada.
- `web/workout.mjs` oferece fases determinísticas e posição segura. O treino não existe no save até concluir; fechar/recarregar restaura a estação e não debita. A animação reutiliza os sprites de movimento existentes, com elevação da esteira, passos e deslocamento funcional.
- `salaryStatus` descreve o expediente sem alterar o salário; o recebimento vencido no mesmo dia é acertado na inicialização.
- Exercite o fluxo em `tests/city-v10.mjs` e `tests/browser.mjs`.
