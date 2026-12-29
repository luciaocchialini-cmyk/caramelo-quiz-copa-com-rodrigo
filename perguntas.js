/* CARAMELO QUIZ DA COPA: edição especial, sem número. 10 perguntas difíceis, só de Copa do Mundo.
   q = enunciado | a = respostas | c = posição da certa (0 a 3) | z = zoeira de cada errada
   arte = nomes de desenhos.js | seg = segundos para responder | tipo = brincadeira dos botões (jogo.js) */
const EDICAO = { id: 'caramelo-quiz-copa', cor: '#d98c3b' };

const PERGUNTAS = [
  { q: 'Quem fez o primeiro gol da história das Copas, em 1930?', a: ['Guillermo Stábile', 'Pelé', 'Lucien Laurent', 'Just Fontaine'], c: 2, seg: 20, arte: 'bola interrogacao',
    z: ['Ele foi o artilheiro de 1930, mas o primeiro gol foi de um francês.', 'Em 1930 ele nem tinha nascido!', '', 'Francês, sim. Mas ele jogou em 1958.'] },
  { q: 'Qual foi a ÚNICA seleção que não perdeu nenhum jogo na Copa de 2010?', a: ['Espanha', 'Nova Zelândia', 'Holanda', 'Brasil'], c: 1, seg: 20, arte: 'copa interrogacao',
    z: ['Foi campeã, mas perdeu o primeiro jogo para a Suíça!', '', 'Perdeu só um. A FINAL.', 'Perdeu para a Holanda, nas quartas.'] },
  { q: 'Na final de 1930, os dois times brigaram pela bola. Como resolveram?', a: ['No par ou ímpar', 'Jogaram com duas ao mesmo tempo', 'O juiz trouxe a dele', 'Uma bola em cada tempo'], c: 3, seg: 20, arte: 'bola bola',
    z: ['Seria mais rápido, mas não.', 'Imagine a confusão!', 'O juiz só trouxe o apito.', ''] },
  { q: 'Quem foi eleito o MELHOR jogador da Copa de 2002?', a: ['Oliver Kahn', 'Ronaldo', 'Rivaldo', 'Ronaldinho'], c: 0, seg: 16, tipo: 'pisca', arte: 'trofeu interrogacao',
    z: ['', 'Foi o artilheiro! Mas o prêmio foi para um goleiro.', 'Merecia, mas não foi.', 'Fez gol do meio da rua, mas não foi.'] },
  { q: 'Qual foi o primeiro país a receber a Copa DUAS vezes?', a: ['Itália', 'França', 'México', 'Brasil'], c: 2, seg: 14, arte: 'copa copa',
    z: ['A segunda dela foi em 1990.', 'A segunda dela foi em 1998.', '', 'A segunda foi em 2014. Melhor nem lembrar.'] },
  { q: 'Qual destes já foi mascote de uma Copa do Mundo?', a: ['Um abacaxi', 'Uma pimenta', 'Um caramelo', 'Um pão de queijo'], c: 1, seg: 14, tipo: 'gira', arte: 'cachorro interrogacao',
    z: ['Laranja já foi. Abacaxi, não!', '', 'Ainda não. É uma INJUSTIÇA!', 'Eu comeria o mascote.'] },
  { q: 'Quem fez 5 gols em UM só jogo, na Copa de 1994?', a: ['Romário', 'Stoichkov', 'Roberto Baggio', 'Oleg Salenko'], c: 3, seg: 12, arte: 'placar bola',
    z: ['Fez 5 na Copa INTEIRA.', 'Dividiu a artilharia, mas não fez 5 em um jogo.', 'Esse ficou famoso por um que NÃO fez.', ''] },
  { q: 'Quem fez um gol contra E um gol a favor na mesma final, em 2018?', a: ['Modrić', 'Griezmann', 'Mandžukić', 'Pogba'], c: 2, seg: 12, arte: 'franca bola',
    z: ['Foi o melhor da Copa, mas não fez gol na final.', 'Ele só fez a favor.', '', 'Um gol só, e no lado certo.'] },
  { q: 'Áustria e Suíça, em 1954: o jogo com mais gols das Copas. Quanto foi?', a: ['7 a 5', '6 a 5', '8 a 3', '10 a 1'], c: 0, seg: 14, arte: 'placar',
    z: ['', 'Faltou um. Foram DOZE gols!', 'Esse foi Hungria e Alemanha, no mesmo ano.', 'Esse foi Hungria e El Salvador, em 1982.'] },
  { q: 'Em que cidade a taça Jules Rimet foi roubada em 1983 e NUNCA mais apareceu?', a: ['Londres', 'Rio de Janeiro', 'Roma', 'Na casa do Rodrigo'], c: 1, seg: 14, tipo: 'troca', arte: 'copa interrogacao',
    z: ['Lá foi em 1966, e um cachorro achou!', '', 'Em Roma ela ficou escondida em uma caixa de sapatos.', 'Calma. O Rodrigo ainda vai aparecer…'] },
];

/* Título de quem erra ou termina, pelo número de acertos */
const TITULOS = [[0, 'Perna de Pau'], [2, 'Gandula'], [4, 'Reserva do Rodrigo'], [6, 'Titular'], [8, 'Camisa 10'], [10, 'Campeão do Mundo']];

const ELOGIOS = ['Au! Golaço!', 'Na gaveta!', 'Que drible!', 'O VAR confirmou.', 'A torcida gritou!', 'Olé!'];
