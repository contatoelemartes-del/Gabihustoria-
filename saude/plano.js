// O plano inteiro: exercícios, treinos da semana, caminhadas, cardápios, passos e mercado.
export const SEMANAS = 8, FASES = [1, 1, 2, 2, 3, 3, 4, 4], fase = s => FASES[Math.min(Math.max(s, 1), SEMANAS) - 1] - 1;
export const NFASE = ['pegar o jeito', 'criar constância', 'ficar mais forte', 'subir o nível'];
// dose por fase: [séries, quantidade, observação]. seg: conta em segundos. lados: faz dos dois lados.
export const EX = {
  agacha: { n: 'agachamento na cadeira', onde: 'pernas e bumbum', dose: [[2, 8], [2, 12], [3, 10, 'agora só encosta na cadeira, sem sentar'], [3, 12, 'desce contando até 3']], como: ['Fica de costas pra uma cadeira firme, encostada na parede, pés na largura do quadril.', 'Leva o quadril pra trás e senta devagar.', 'Levanta empurrando o chão com o pé inteiro.'], erro: 'joelho caindo pra dentro. Pensa em apontar ele pro dedinho do pé.', facil: 'coloca uma almofada na cadeira, assim você desce menos.', cap: ['em pé', 'encosta na cadeira'] },
  flexao: { n: 'flexão na parede', onde: 'peito, ombros e braços', dose: [[2, 8], [2, 12], [3, 10, 'dá um passo a mais pra trás'], [3, 12, 'desce contando até 3']], como: ['Mãos na parede, na altura do peito, e um passo pra trás.', 'Dobra os cotovelos até o rosto chegar perto da parede.', 'Empurra de volta, com o corpo reto feito uma tábua.'], erro: 'empinar o quadril. Aperta de leve a barriga e o bumbum.', facil: 'chega os pés mais perto da parede.', cap: ['braço esticado', 'dobra o cotovelo'] },
  ponte: { n: 'ponte', onde: 'bumbum e atrás da coxa', dose: [[2, 10], [2, 12], [3, 12], [3, 12, 'segura 2 segundos lá em cima']], como: ['Deita de costas, joelhos dobrados e pés no chão.', 'Sobe o quadril apertando o bumbum.', 'Desce devagar.'], erro: 'forçar a lombar. Sobe só até o corpo ficar reto do ombro ao joelho.', facil: 'sobe só até a metade.', cap: ['deitada', 'sobe o quadril'] },
  quatro: { n: 'braço e perna em quatro apoios', onde: 'costas, barriga e equilíbrio', lados: 1, dose: [[2, 6], [2, 8], [3, 8], [3, 10]], como: ['Mãos embaixo dos ombros, joelhos embaixo do quadril. Usa uma toalha dobrada no joelho.', 'Estica um braço pra frente e a perna contrária pra trás.', 'Volta e troca de lado.'], erro: 'rodar o quadril. Imagina um copo de água nas suas costas.', facil: 'estica só a perna, com as duas mãos no chão.', cap: ['quatro apoios', 'estica os contrários'] },
  prancha: { n: 'prancha', onde: 'barriga', seg: 1, dose: [[2, 10], [2, 15], [3, 20], [3, 20, 'tenta tirar os joelhos do chão']], como: ['Antebraços no chão, cotovelos embaixo dos ombros.', 'Joelhos apoiados e corpo reto da cabeça ao joelho.', 'Segura respirando normal.'], erro: 'prender o ar ou deixar a barriga cair. Se cair, descansa.', facil: 'segura metade do tempo.', cap: ['com o joelho', 'mais difícil, sem o joelho'] },
  afundo: { n: 'afundo segurando na cadeira', onde: 'pernas e bumbum', lados: 1, dose: [[2, 6, 'desce só um pouquinho'], [2, 8], [3, 8], [3, 10]], como: ['Segura nas costas de uma cadeira firme e dá um passo pra trás com uma perna.', 'Dobra os dois joelhos e desce reto.', 'Sobe empurrando com o pé da frente.'], erro: 'jogar o corpo pra frente. Desce reto, como num elevador.', facil: 'desce menos.', cap: ['passo dado', 'dobra os dois joelhos'] },
  remada: { n: 'remada com mochila', onde: 'costas e braços', dose: [[2, 10, 'mochila com 1 ou 2 livros'], [2, 12], [3, 10, 'coloca mais um livro'], [3, 12]], como: ['Coloca uns livros na mochila. Inclina o corpo pra frente, joelhos um pouco dobrados.', 'Puxa a mochila até a barriga, com o cotovelo rente ao corpo.', 'Desce devagar.'], erro: 'costas curvadas. Deixa o peito aberto e olha pro chão à frente.', facil: 'tira peso da mochila.', cap: ['mochila embaixo', 'puxa pra barriga'] },
  pant: { n: 'ponta do pé', onde: 'panturrilha', dose: [[2, 12], [2, 15], [3, 15], [3, 15, 'segura 2 segundos lá em cima']], como: ['Em pé, com a mão na parede pra equilibrar.', 'Sobe na ponta dos pés.', 'Desce devagar.'], erro: 'descer despencando. A descida também conta.', facil: 'apoia as duas mãos.', cap: ['pé inteiro no chão', 'sobe na ponta'] },
  inseto: { n: 'inseto deitado', onde: 'barriga', lados: 1, dose: [[2, 6], [2, 8], [3, 8], [3, 10]], como: ['Deita de costas, braços pro teto e joelhos dobrados no ar.', 'Leva um braço pra trás e estica a perna contrária.', 'Volta e troca de lado.'], erro: 'descolar a lombar do chão. Se descolar, estica menos a perna.', facil: 'mexe só as pernas.', cap: ['braços e joelhos pra cima', 'estica os contrários'] },
  lateral: { n: 'prancha de lado', onde: 'lateral da barriga', seg: 1, lados: 1, dose: [[2, 8], [2, 10], [3, 12], [3, 15]], como: ['Deita de lado, com o cotovelo embaixo do ombro e os joelhos dobrados.', 'Sobe o quadril até o corpo ficar reto.', 'Segura e depois troca de lado.'], erro: 'deixar o ombro subir na orelha. Empurra o chão.', facil: 'segura metade do tempo.', cap: ['quadril no chão', 'sobe o quadril'] },
};
export const TREINOS = {
  A: { n: 'pernas e *firmeza*', ex: ['agacha', 'flexao', 'ponte', 'quatro', 'prancha'] },
  B: { n: 'costas e *equilíbrio*', ex: ['afundo', 'remada', 'pant', 'inseto', 'lateral'] },
  C: { n: 'corpo *inteiro*', ex: ['agacha', 'remada', 'flexao', 'ponte', 'inseto'] },
};
export const SEMANA = ['A', 'anda', 'B', 'desc', 'C', 'anda', 'desc']; // segunda a domingo
export const ANDA = [15, 15, 20, 20, 25, 30, 35, 40];
export const AQUECE = 'Marcha no lugar levantando os joelhos, círculos com os braços e com o quadril. É só pra esquentar.', ALONGA = 'Estica devagar: panturrilha na parede, atrás da coxa, peito e ombros. Uns 20 segundos cada, sem dor.';

/* desenhos: cabeça, linhas do corpo (as mais claras ficam atrás) e apoios */
const ch = 'M4 83H116', cad = (x, d) => `M${x} 83V60H${x + 20}V83M${d ? x + 20 : x} 60V36`;
const FIG = {
  agacha: [[[60, 14], 'M60 24V50V82H69', 'M60 29L71 38 82 35', cad(28)], [[63, 24], 'M59 33L45 58 66 60 61 82H70', 'M59 37L83 39', cad(28)]],
  flexao: [[[64, 19], 'M61 29L52 55 42 82H50', 'M61 32L101 33', 'M102 6V83'], [[84, 23], 'M77 32L60 57 42 82H50', 'M77 35L87 50 101 38', 'M102 6V83']],
  ponte: [[[16, 75], 'M27 78H60L78 57 85 82H94', 'M29 80L52 81', ''], [[16, 75], 'M27 78L60 61 80 56 85 82H94', 'M29 80L52 81', '']],
  quatro: [[[25, 48], 'M36 51H74V82H92', 'M37 52V82', ''], [[25, 50], 'M37 52V82M36 51H74V82H92M74 51L110 46', 'M36 50L8 33', '']],
  prancha: [[[24, 57], 'M35 62L64 70 90 81 104 74', 'M35 63V82H20', ''], [[24, 55], 'M35 60L66 67 104 77V82', 'M35 61V82H20', '']],
  afundo: [[[56, 14], 'M56 24V50L70 66 72 82H81M56 50L44 68 32 79 30 82', 'M56 29L72 42 92 44', cad(92)], [[56, 26], 'M56 36V60L76 61 73 82H82M56 60L49 80 30 77 28 82', 'M56 41L72 50 92 46', cad(92)]],
  remada: [[[82, 27], 'M72 34L44 50 54 66 46 82H55', 'M72 36V58', 'M65 59H79V74H65z'], [[82, 27], 'M72 34L44 50 54 66 46 82H55', 'M72 36L54 32 62 49', 'M55 50H69V65H55z']],
  pant: [[[60, 16], 'M60 26V52V82H69', 'M60 31L74 40 93 36', 'M94 6V83'], [[60, 11], 'M60 20V46V75L68 82', 'M60 25L74 34 93 31', 'M94 6V83']],
  inseto: [[[18, 74], 'M29 78H62V53H82', 'M32 77V46', ''], [[18, 74], 'M29 78H62V53H82M62 78L106 70', 'M32 77V46M32 77L5 58', '']],
  lateral: [[[25, 53], 'M35 61L62 79 84 81 102 81', 'M35 62V82H22', ''], [[25, 51], 'M35 59L60 70 84 81 102 81', 'M35 60V82H22', '']],
};
export const figura = (k, i) => { const [c, corpo, braco, apoio] = FIG[k][i]; return `<svg viewBox="0 0 120 90" role="img" aria-label="${EX[k].n}: ${EX[k].cap[i]}"><path class="ap" d="${ch}${apoio}"/><path class="br" d="${braco}"/><path class="co" d="${corpo}"/><circle cx="${c[0]}" cy="${c[1]}" r="8.500"/></svg>`; };

/* comida: arroz e carne ficam sempre, o resto entra aos poucos. sem feijão. */
export const PASSOS = [['uma fruta por dia', 'Só isso. Arroz e carne continuam iguais. Banana, maçã ou laranja, a hora que quiser.'], ['uma cor no almoço', 'Junto do arroz e da carne, 2 colheres de cenoura ou tomate.'], ['café da manhã com ovo ou iogurte', 'Começar com proteína segura a fome até o almoço.'], ['uma cor no jantar também', 'Pode ser a mesma do almoço, já pronta na geladeira.'], ['provar um legume novo', 'Abobrinha, chuchu ou abóbora. Prova em dias e preparos diferentes antes de dizer que não gosta.'], ['uma folha no prato', 'Couve refogada com alho ou alface. Um pouquinho já conta.'], ['peixe uma vez', 'Sardinha em lata é barata e já vem pronta.'], ['prato colorido', 'Metade do prato de legumes e verduras, um quarto de arroz e um quarto de carne, frango, ovo ou peixe.']];
const f = t => t.trim().split('\n').map(l => l.split('|').map(q => q.trim()));
export const REF = [['c', 'café da manhã'], ['a', 'almoço'], ['l', 'lanche'], ['j', 'jantar']];
export const CARDAPIO = [f(`
pão com ovo mexido | arroz, carne moída com cenoura picadinha | banana | arroz, frango desfiado e tomate
iogurte natural com banana e aveia | arroz, frango grelhado e tomate | maçã | arroz e omelete de queijo
pão com queijo e banana | arroz, bife acebolado e cenoura ralada | pipoca de panela | arroz, carne moída com batata
pão com ovo mexido e laranja | arroz, frango de panela com batata e cenoura | iogurte natural com banana | arroz, ovo mexido e tomate
iogurte natural com maçã e aveia | arroz, bife e batata cozida | laranja | arroz, frango desfiado e cenoura
pão com queijo e laranja | arroz, carne de panela com batata e cenoura | banana | sanduíche de frango com tomate
pão com ovo mexido e banana | arroz, frango assado com batata | pipoca de panela | sobra do almoço com tomate`), f(`
pão com ovo mexido e mamão | arroz, carne moída com abobrinha | banana | arroz, frango desfiado e cenoura
iogurte natural com banana e aveia | arroz, frango grelhado e tomate | maçã | arroz e omelete de queijo com tomate
cuscuz com ovo | arroz, bife acebolado e abóbora assada | iogurte natural com mamão | arroz, carne moída com cenoura
pão com queijo e mamão | arroz, frango de panela com chuchu e cenoura | pipoca de panela | arroz, ovo mexido e abobrinha
iogurte natural com maçã e aveia | arroz, bife e cenoura ralada com tomate | banana | arroz, frango desfiado e abóbora
cuscuz com queijo | arroz, carne de panela com batata e cenoura | maçã | sanduíche de frango com tomate e cenoura ralada
pão com ovo mexido e banana | arroz, frango assado com batata e abobrinha | iogurte natural com banana | sobra do almoço com tomate`), f(`
pão com ovo mexido e mamão | arroz, carne moída com abobrinha e alface | banana | arroz, frango desfiado, cenoura e couve
iogurte natural com banana e aveia | arroz, frango grelhado, brócolis e tomate | maçã | omelete de queijo com tomate e batata-doce
cuscuz com ovo | arroz, bife acebolado, abóbora e couve | iogurte natural com mamão | arroz, carne moída com cenoura e salada de repolho
mingau de aveia com banana | arroz, sardinha, tomate e alface | pipoca de panela | arroz, ovo mexido, abobrinha e cenoura
iogurte natural com maçã e aveia | arroz, bife, brócolis e cenoura | banana | arroz, frango desfiado, abóbora e couve
cuscuz com queijo e mamão | arroz, carne de panela com batata-doce e cenoura, salada de repolho | maçã | sanduíche de frango com tomate e alface
pão com ovo mexido e banana | arroz, frango assado com abobrinha e batata-doce | iogurte natural com banana | sobra do almoço com salada de tomate`)];
export const QUAL = s => s < 3 ? 0 : s < 6 ? 1 : 2, NCARD = ['semanas 1 e 2', 'semanas 3 a 5', 'semanas 6 a 8'];
const base = { 'carnes e ovos': ['ovos (1 dúzia)', 'frango, peito ou sobrecoxa (1 kg)', 'carne moída (400 g)', 'bife (300 g)', 'carne de panela (300 g)'], 'laticínios': ['iogurte natural (4 potes)', 'queijo (150 g)', 'leite (1 litro)'], despensa: ['arroz (1 kg)', 'pão (1 pacote)', 'aveia', 'milho de pipoca', 'óleo ou azeite'] };
export const MERCADO = [
  { frutas: ['bananas (7)', 'maçãs (3)', 'laranjas (4)'], legumes: ['cenouras (5)', 'tomates (5)', 'batatas (6)', 'cebolas (3)', 'alho'], ...base },
  { frutas: ['bananas (7)', 'maçãs (4)', 'mamão (1)'], legumes: ['cenouras (6)', 'tomates (5)', 'abobrinhas (2)', 'abóbora (500 g)', 'chuchu (1)', 'batatas (4)', 'cebolas (3)', 'alho'], ...base, despensa: [...base.despensa, 'flocão de cuscuz'] },
  { frutas: ['bananas (7)', 'maçãs (4)', 'mamão (1)'], legumes: ['cenouras (6)', 'tomates (6)', 'abobrinhas (2)', 'abóbora (500 g)', 'brócolis (1)', 'batata-doce (3)', 'repolho (1 pequeno)', 'cebolas (3)', 'alho'], folhas: ['alface (1 pé)', 'couve (1 maço)'], ...base, despensa: [...base.despensa, 'flocão de cuscuz', 'sardinha em lata (1)'] }];
export const RECEITAS = [
  ['carne moída com legume *escondido*', 'Rala cenoura ou abobrinha bem fininha. Refoga alho e cebola, coloca a carne até secar a água, junta o legume e mexe 5 minutos. Quase não dá pra sentir a textura.'],
  ['legume assado que fica *docinho*', 'Corta cenoura, abóbora ou abobrinha em pedaços iguais. Óleo, sal e alho. Forno a 200 graus por uns 30 minutos, até dourar na ponta. Assado fica bem diferente de cozido.'],
  ['frango desfiado pra *semana*', 'Cozinha 500 g de peito com alho, cebola e sal por uns 20 minutos na pressão. Desfia e guarda em potes: até 3 dias na geladeira, o resto no congelador.'],
  ['couve de *2 minutos*', 'Corta bem fininha. Frigideira quente, fio de óleo, alho, couve e sal. Mexe 2 minutos e desliga ainda verdinha.'],
  ['omelete de *panela só*', 'Bate 2 ovos com sal, tomate picado e queijo. Frigideira com um fio de óleo em fogo baixo, tampa 3 minutos, dobra e pronto.']];
export const PREPARO = ['separar um cantinho livre no chão, do tamanho de uma toalha', 'achar uma cadeira firme, sem rodinha', 'separar mochila, uns livros e um tênis', 'fazer o mercado da semana 1', 'ver os exercícios do treino de segunda'];
export const TESTES = [['agacha', 'sentar e levantar da cadeira em 30 segundos', 'vezes'], ['prancha', 'prancha com o joelho no chão', 'segundos'], ['parede', 'flexões na parede sem parar', 'vezes']];
