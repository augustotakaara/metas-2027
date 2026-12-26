/*
  testes.js: confere as regras do app (logica.js) com dados inventados.
  Nada aqui lê ou grava os seus dados: tudo acontece só na memória.
  Para rodar, abra testes.html.
*/
(function () {
  'use strict';

  const L = window.Logica;
  const resultados = [];
  let grupoAtual = '';

  function grupo(nome) {
    grupoAtual = nome;
  }

  function igual(nome, obtido, esperado) {
    const a = JSON.stringify(obtido);
    const b = JSON.stringify(esperado);
    resultados.push({ grupo: grupoAtual, nome: nome, ok: a === b, obtido: a, esperado: b });
  }

  // ---------- Ajudas para montar situações ----------

  function estadoEm(hoje, inicio) {
    L.definirHoje(hoje);
    const e = L.estadoNovo();
    if (inicio) e.inicio = inicio;
    return e;
  }

  function copia(e) {
    return JSON.parse(JSON.stringify(e));
  }

  // Marca os primeiros "n" dias de uma semana para uma meta.
  function marcarSemana(e, inicio, id, n) {
    L.diasDaSemana(inicio).slice(0, n).forEach(function (dia) {
      if (!L.marcada(e, dia, id)) L.alternar(e, dia, id);
    });
  }

  function linha(resumo, id) {
    return resumo.linhas.filter(function (l) { return l.meta.id === id; })[0];
  }

  const IDS_DA_SEMANA = ['evangelho', 'leitura15', 'treino-manha', 'treino-1130', 'banho-gelado', 'alongamento',
    'noites-casa', 'noite-casal', 'jogos-filmes', 'ler-meninas', 'esporte'];

  // ============================================================
  grupo('Datas e semana de segunda a domingo');

  igual('1º de janeiro de 2027 é sexta-feira', L.diaSemana('2027-01-01'), 5);
  igual('a semana de 1/1/2027 começa na segunda 28/12/2026', L.inicioSemana('2027-01-01'), '2026-12-28');
  igual('domingo 3/1 ainda é da mesma semana', L.inicioSemana('2027-01-03'), '2026-12-28');
  igual('segunda 4/1 abre uma semana nova', L.inicioSemana('2027-01-04'), '2027-01-04');
  igual('a semana tem 7 dias, de segunda a domingo', L.diasDaSemana('2027-01-06'),
    ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10']);
  igual('segunda é o dia 1 e domingo é o dia 7', [L.diaSemana('2027-01-04'), L.diaSemana('2027-01-10')], [1, 7]);
  igual('depois de 31/12/2026 vem 1/1/2027', L.somaDias('2026-12-31', 1), '2027-01-01');
  igual('depois de 31/1 vem 1/2', L.somaDias('2027-01-31', 1), '2027-02-01');
  igual('fevereiro de 2027 tem 28 dias', L.somaDias('2027-02-28', 1), '2027-03-01');
  igual('fevereiro de 2028 tem 29 dias (ano bissexto)', L.somaDias('2028-02-28', 1), '2028-02-29');
  igual('depois de 31/12/2027 vem 1/1/2028', L.somaDias('2027-12-31', 1), '2028-01-01');
  igual('voltar 7 dias de 3/1/2027 cai em 27/12/2026', L.somaDias('2027-01-03', -7), '2026-12-27');
  igual('a semana de 29/3 a 4/4 cruza dois meses', [L.inicioSemana('2027-04-02'), L.diasDaSemana('2027-04-02')[6]], ['2027-03-29', '2027-04-04']);
  igual('a semana de 27/12/2027 a 2/1/2028 cruza dois anos', [L.inicioSemana('2028-01-01'), L.diasDaSemana('2028-01-01')[6]], ['2027-12-27', '2028-01-02']);
  igual('mês seguinte a dezembro é janeiro do outro ano', L.somaMeses('2027-12', 1), '2028-01');
  igual('mês anterior a janeiro é dezembro do ano anterior', L.somaMeses('2027-01', -1), '2026-12');
  igual('o ano tem 12 meses, de janeiro a dezembro', [L.mesesDoAno(2027).length, L.mesesDoAno(2027)[0], L.mesesDoAno(2027)[11]], [12, '2027-01', '2027-12']);

  // ============================================================
  grupo('Metas do dia');

  (function () {
    const e = estadoEm('2027-01-13', '2026-12-28');
    igual('de segunda a sexta aparecem 6 metas diárias', L.metasDoDia(e, '2027-01-13').diarias.length, 6);
    igual('no sábado o treino das 11h30 não aparece', L.metasDoDia(e, '2027-01-16').diarias.map(function (m) { return m.id; }).indexOf('treino-1130'), -1);
    igual('no domingo aparecem 5 metas diárias', L.metasDoDia(e, '2027-01-17').diarias.length, 5);
    igual('as 5 metas semanais aparecem todos os dias', [L.metasDoDia(e, '2027-01-13').semanais.length, L.metasDoDia(e, '2027-01-17').semanais.length], [5, 5]);
    const treino = L.metaPorId(e, 'treino-manha');
    igual('treino da manhã: 4h de segunda a sábado, 5h no domingo', [treino.horario[1], treino.horario[6], treino.horario[7]], ['4h', '4h', '5h']);
    igual('alvos: 7, 7, 7, 5, 7, 7 nas diárias', ['evangelho', 'leitura15', 'treino-manha', 'treino-1130', 'banho-gelado', 'alongamento'].map(function (id) { return L.metaPorId(e, id).alvo; }), [7, 7, 7, 5, 7, 7]);
    igual('alvos: 3, 1, 1, 3, 1 nas semanais', ['noites-casa', 'noite-casal', 'jogos-filmes', 'ler-meninas', 'esporte'].map(function (id) { return L.metaPorId(e, id).alvo; }), [3, 1, 1, 3, 1]);
    igual('todas as metas pertencem a uma das 5 saúdes', e.metas.every(function (m) { return L.SAUDES.some(function (s) { return s.id === m.saude; }); }), true);
    igual('nenhum valor em dinheiro ou peso vem preenchido', [e.ajustes.pesoInicial, e.ajustes.dividaInicial, Object.keys(e.ajustes.metasMes).length, Object.keys(e.meses).length], [null, null, 0, 0]);
  })();

  // ============================================================
  grupo('Marcar o dia e somar a semana');

  (function () {
    const e = estadoEm('2027-01-13', '2026-12-28');
    igual('marcar devolve "marcada"', L.alternar(e, '2027-01-13', 'evangelho'), true);
    igual('o dia fica marcado', L.marcada(e, '2027-01-13', 'evangelho'), true);
    igual('tocar de novo desmarca', [L.alternar(e, '2027-01-13', 'evangelho'), L.marcada(e, '2027-01-13', 'evangelho')], [false, false]);
    igual('dia sem nenhuma marca não ocupa espaço', e.marcas['2027-01-13'], undefined);

    L.diasDaSemana('2027-01-04').forEach(function (dia) {
      L.metasDoDia(e, dia).diarias.forEach(function (m) { L.alternar(e, dia, m.id); });
    });
    const cheia = L.resumoSemana(e, '2027-01-04');
    igual('semana cheia: treino da manhã 7 de 7', [linha(cheia, 'treino-manha').feito, linha(cheia, 'treino-manha').alvo], [7, 7]);
    igual('semana cheia: treino das 11h30 5 de 5', [linha(cheia, 'treino-1130').feito, linha(cheia, 'treino-1130').alvo], [5, 5]);
    igual('os dois treinos somam 12 de 12', [cheia.treinos.feito, cheia.treinos.alvo], [12, 12]);
    igual('6 metas diárias no alvo; as semanais ainda não', cheia.noAlvo, 6);
    igual('progresso do dia: 6 de 6 na quarta, 5 de 5 no domingo', [L.progressoDia(e, '2027-01-06'), L.progressoDia(e, '2027-01-10')], [{ feito: 6, total: 6 }, { feito: 5, total: 5 }]);

    L.alternar(e, '2027-01-05', 'noites-casa');
    L.alternar(e, '2027-01-07', 'noites-casa');
    L.alternar(e, '2027-01-09', 'noites-casa');
    igual('meta semanal conta os dias em que aconteceu', linha(L.resumoSemana(e, '2027-01-04'), 'noites-casa').feito, 3);
    igual('meta semanal no alvo com 3 de 3', linha(L.resumoSemana(e, '2027-01-04'), 'noites-casa').noAlvo, true);
  })();

  // ============================================================
  grupo('Virada de semana');

  (function () {
    const e = estadoEm('2027-01-10', '2026-12-28'); // domingo
    marcarSemana(e, '2027-01-04', 'evangelho', 7);
    marcarSemana(e, '2027-01-04', 'treino-manha', 6);
    const domingo = L.resumoSemana(e, L.hoje());
    igual('no domingo a semana é a de 4 a 10/1 e não sobra nenhum dia', [domingo.inicio, domingo.fim, domingo.diasRestantes], ['2027-01-04', '2027-01-10', 0]);
    igual('no domingo, evangelho 7 de 7', linha(domingo, 'evangelho').feito, 7);

    L.definirHoje('2027-01-11'); // segunda
    const segunda = L.resumoSemana(e, L.hoje());
    igual('na segunda abre a semana de 11 a 17/1', [segunda.inicio, segunda.fim, segunda.diasRestantes], ['2027-01-11', '2027-01-17', 6]);
    igual('a semana nova começa zerada', [linha(segunda, 'evangelho').feito, linha(segunda, 'treino-manha').feito, segunda.noAlvo], [0, 0, 0]);
    igual('na segunda, a tela Hoje começa vazia', L.progressoDia(e, '2027-01-11'), { feito: 0, total: 6 });
    igual('a comparação da segunda olha só a segunda anterior', [segunda.diasComparados, linha(segunda, 'evangelho').anterior], [1, 1]);
    igual('a semana passada continua guardada inteira', [linha(L.resumoSemana(e, '2027-01-04'), 'evangelho').feito, linha(L.resumoSemana(e, '2027-01-04'), 'treino-manha').feito], [7, 6]);
    igual('semana passada vista depois: compara com a anterior inteira', L.resumoSemana(e, '2027-01-04').diasComparados, 7);

    L.definirHoje('2027-01-13'); // quarta
    L.alternar(e, '2027-01-11', 'evangelho');
    L.alternar(e, '2027-01-12', 'evangelho');
    const quarta = L.resumoSemana(e, L.hoje());
    igual('na quarta: 2 feitos contra 3 da semana anterior até quarta', [linha(quarta, 'evangelho').feito, linha(quarta, 'evangelho').anterior], [2, 3]);
    igual('dias que ainda não chegaram ficam como futuros', linha(quarta, 'evangelho').dias.map(function (d) { return d.futuro; }), [false, false, false, true, true, true, true]);

    const novo = estadoEm('2027-01-13');
    igual('sem semana anterior de uso, não há comparação', [L.resumoSemana(novo, L.hoje()).temAnterior, L.resumoSemana(novo, L.hoje()).linhas[0].anterior], [false, null]);
  })();

  // ============================================================
  grupo('Semana que cruza o mês e o ano');

  (function () {
    const e = estadoEm('2028-01-02', '2026-12-28'); // domingo, último dia da semana 27/12/2027 a 2/1/2028
    ['2027-12-27', '2027-12-29', '2027-12-31', '2028-01-01', '2028-01-02'].forEach(function (dia) { L.alternar(e, dia, 'evangelho'); });
    const r = L.resumoSemana(e, L.hoje());
    igual('a semana soma dias de dezembro de 2027 e de janeiro de 2028', [r.inicio, r.fim, linha(r, 'evangelho').feito], ['2027-12-27', '2028-01-02', 5]);
    igual('no dia 31/12 e no dia 1/1 a semana é a mesma', L.inicioSemana('2027-12-31') === L.inicioSemana('2028-01-01'), true);

    const m = estadoEm('2027-04-04', '2026-12-28'); // semana 29/3 a 4/4
    ['2027-03-29', '2027-03-31', '2027-04-01', '2027-04-03'].forEach(function (dia) { L.alternar(m, dia, 'alongamento'); });
    igual('a semana soma dias de março e de abril', linha(L.resumoSemana(m, L.hoje()), 'alongamento').feito, 4);

    const p = estadoEm('2027-01-03', '2026-12-28'); // primeira semana: 28/12/2026 a 3/1/2027
    marcarSemana(p, '2026-12-28', 'evangelho', 7);
    const primeira = L.resumoSemana(p, L.hoje());
    igual('primeira semana cheia desde 28/12, com alvo normal de 7', [primeira.inicio, linha(primeira, 'evangelho').feito, linha(primeira, 'evangelho').alvo], ['2026-12-28', 7, 7]);
  })();

  // ============================================================
  grupo('Corrigir dias anteriores');

  (function () {
    const e = estadoEm('2027-02-03', '2026-12-28'); // quarta
    marcarSemana(e, '2027-01-25', 'evangelho', 4); // semana passada: 4 de 7
    L.alternar(e, '2027-02-01', 'evangelho');
    const antes = copia(e);

    L.alternar(e, '2027-01-30', 'evangelho'); // esqueci de marcar o sábado passado
    igual('marcar o sábado passado soma na semana passada', linha(L.resumoSemana(e, '2027-01-25'), 'evangelho').feito, 5);
    igual('a semana atual não muda com a correção', linha(L.resumoSemana(e, '2027-02-01'), 'evangelho').feito, 1);
    igual('a comparação desta semana usa o valor corrigido até quarta', linha(L.resumoSemana(e, '2027-02-01'), 'evangelho').anterior, 3);
    igual('só o dia corrigido mudou nos dados', Object.keys(e.marcas).filter(function (d) { return JSON.stringify(e.marcas[d]) !== JSON.stringify(antes.marcas[d]); }), ['2027-01-30']);

    L.alternar(e, '2027-01-26', 'evangelho'); // marquei a terça por engano: desmarco
    igual('desmarcar um dia passado diminui a semana passada', linha(L.resumoSemana(e, '2027-01-25'), 'evangelho').feito, 4);

    L.alternar(e, '2027-01-13', 'noites-casa'); // três semanas atrás
    igual('dá para corrigir semanas mais antigas', linha(L.resumoSemana(e, '2027-01-11'), 'noites-casa').feito, 1);
    igual('corrigir janeiro estando em fevereiro não mexe em fevereiro', L.progressoDia(e, '2027-02-03').feito, 0);

    L.alternar(e, '2027-01-30', 'treino-1130'); // sábado não tem treino das 11h30
    igual('o treino das 11h30 não vale no sábado', L.valeNoDia(L.metaPorId(e, 'treino-1130'), '2027-01-30'), false);
  })();

  // ============================================================
  grupo('Mês: contagens, números e virada de mês');

  (function () {
    const e = estadoEm('2027-01-31', '2026-12-28');
    L.mudarContagemMes(e, '2027-01', 'livro', 1);
    L.mudarContagemMes(e, '2027-01', 'dia-casal', 1);
    L.definirNumeroMes(e, '2027-01', 'peso', 118);
    L.definirNumeroMes(e, '2027-01', 'guardado', 650);
    L.definirNumeroMes(e, '2027-01', 'reserva', 2000);
    L.definirNumeroMes(e, '2027-01', 'divida', 9200.5);
    e.ajustes.pesoInicial = 120;
    e.ajustes.dividaInicial = 10000;
    L.definirMetaDoMes(e, '2027-01', 'guardar', 600);

    const jan = L.resumoMes(e, '2027-01');
    igual('janeiro: livro 1 de 1, no alvo', [jan.contagens[0].meta.id, jan.contagens[0].feito, jan.contagens[0].alvo, jan.contagens[0].noAlvo], ['livro', 1, 1, true]);
    igual('janeiro: números guardados como digitados', jan.numeros, { peso: 118, guardado: 650, reserva: 2000, divida: 9200.5 });
    igual('janeiro: meta de guardar digitada e meta de peso calculada (120 − 2,5)', [jan.metas.guardar, jan.metas.peso], [600, 117.5]);

    L.definirHoje('2027-02-01');
    const fev = L.resumoMes(e, L.mesDe(L.hoje()));
    igual('em 1º de fevereiro o mês é fevereiro', fev.mes, '2027-02');
    igual('fevereiro começa zerado', [fev.contagens.map(function (c) { return c.feito; }), fev.numeros], [[0, 0, 0, 0], { peso: null, guardado: null, reserva: null, divida: null }]);
    igual('fevereiro mostra os registros de janeiro como anteriores', [fev.anterior.peso, fev.anterior.reserva, fev.anterior.divida], [{ mes: '2027-01', valor: 118 }, { mes: '2027-01', valor: 2000 }, { mes: '2027-01', valor: 9200.5 }]);
    igual('meta de peso de fevereiro: 120 − 5', fev.metas.peso, 115);
    igual('sem meta de guardar digitada para fevereiro', fev.metas.guardar, null);
    igual('janeiro continua guardado depois da virada', L.resumoMes(e, '2027-01').numeros.guardado, 650);

    L.definirNumeroMes(e, '2027-01', 'peso', 117.2); // corrigir janeiro estando em fevereiro
    igual('corrigir o peso de janeiro muda o "anterior" de fevereiro', L.resumoMes(e, '2027-02').anterior.peso.valor, 117.2);
    L.definirNumeroMes(e, '2027-01', 'reserva', null);
    igual('apagar um número deixa o campo vazio', L.resumoMes(e, '2027-01').numeros.reserva, null);
    L.mudarContagemMes(e, '2027-02', 'livro', -1);
    igual('a contagem não fica negativa', L.contagemMes(e, '2027-02', 'livro'), 0);

    L.definirMetaDoMes(e, '2027-03', 'peso', 113);
    igual('meta de peso digitada vale no lugar da calculada', [L.metaDoMes(e, '2027-03').peso, L.metaDoMes(e, '2027-03').pesoDigitado], [113, true]);
    L.definirMetaDoMes(e, '2027-03', 'peso', null);
    igual('apagando a digitada, volta a calculada (120 − 7,5)', L.metaDoMes(e, '2027-03').peso, 112.5);
    igual('meta de peso de dezembro: 120 − 30', L.metaDoMes(e, '2027-12').peso, 90);

    const semPeso = estadoEm('2027-02-01');
    igual('sem peso inicial não existe meta de peso', L.metaDoMes(semPeso, '2027-02').peso, null);
  })();

  // ============================================================
  grupo('Ano: progresso e virada de ano');

  (function () {
    const e = estadoEm('2027-12-31', '2026-12-28');
    e.ajustes.pesoInicial = 120;
    e.ajustes.dividaInicial = 10000;
    L.mudarContagemMes(e, '2026-12', 'livro', 1); // aquecimento em dezembro de 2026: não entra em 2027
    L.definirNumeroMes(e, '2026-12', 'guardado', 999);
    L.registrar(e, 'santuario', '2026-12-30');
    ['2027-01', '2027-02', '2027-03'].forEach(function (mes) { L.mudarContagemMes(e, mes, 'livro', 1); });
    L.mudarContagemMes(e, '2027-03', 'livro', 1);
    L.definirNumeroMes(e, '2027-01', 'peso', 117);
    L.definirNumeroMes(e, '2027-11', 'peso', 95.5);
    L.definirNumeroMes(e, '2027-01', 'guardado', 500);
    L.definirNumeroMes(e, '2027-02', 'guardado', 700.5);
    L.definirMetaDoMes(e, '2027-01', 'guardar', 600);
    L.definirMetaDoMes(e, '2027-02', 'guardar', 600);
    L.definirNumeroMes(e, '2027-06', 'divida', 6000);
    L.definirNumeroMes(e, '2027-10', 'reserva', 5000);
    L.registrar(e, 'santuario', '2027-05-13');
    L.registrar(e, 'santuario', '2027-10-12');
    L.registrar(e, 'golfe', '2027-03-01');
    L.registrar(e, 'golfe', '2027-03-08');

    const a = L.resumoAno(e, 2027);
    const de = function (resumo, id) { return resumo.linhas.filter(function (l) { return l.meta.id === id; })[0]; };
    igual('livros de 2027: 4 de 12 (dezembro de 2026 fica fora)', [de(a, 'livros-ano').feito, de(a, 'livros-ano').alvo], [4, 12]);
    igual('peso: perdeu 24,5 de 30 kg, pelo registro de novembro', [de(a, 'perder-peso').perdido, de(a, 'perder-peso').alvo, de(a, 'perder-peso').atual.mes], [24.5, 30, '2027-11']);
    igual('ritmo de 2,5 kg por mês; plano até novembro: 27,5 kg', [de(a, 'perder-peso').porMes, de(a, 'perder-peso').esperado], [2.5, 27.5]);
    igual('Santuário: 2 de 3 (a visita de 2026 fica fora)', [de(a, 'santuario').feito, de(a, 'santuario').alvo, de(a, 'santuario').datas], [2, 3, ['2027-05-13', '2027-10-12']]);
    igual('golfe: conta as aulas, sem alvo', [de(a, 'golfe').feito, de(a, 'golfe').alvo, de(a, 'golfe').noAlvo], [2, 0, false]);
    igual('guardado no ano: soma só 2027', [a.financeiro.guardado, a.financeiro.metaGuardar], [1200.5, 1200]);
    igual('reserva e dívida: último registro do ano', [a.financeiro.reserva, a.financeiro.divida], [{ mes: '2027-10', valor: 5000 }, { mes: '2027-06', valor: 6000 }]);

    L.definirHoje('2028-01-01');
    const novo = L.resumoAno(e, 2028);
    igual('em 1º de janeiro de 2028 o ano novo começa zerado', [de(novo, 'livros-ano').feito, de(novo, 'santuario').feito, de(novo, 'golfe').feito, novo.financeiro.guardado, novo.financeiro.reserva, novo.financeiro.divida], [0, 0, 0, 0, null, null]);
    igual('2027 continua guardado depois da virada', [de(L.resumoAno(e, 2027), 'livros-ano').feito, de(L.resumoAno(e, 2027), 'santuario').feito], [4, 2]);
    igual('2026 fica separado', [de(L.resumoAno(e, 2026), 'livros-ano').feito, L.resumoAno(e, 2026).financeiro.guardado, de(L.resumoAno(e, 2026), 'santuario').feito], [1, 999, 1]);
    igual('em janeiro de 2028, o registro anterior de peso é o de novembro de 2027', L.resumoMes(e, '2028-01').anterior.peso, { mes: '2027-11', valor: 95.5 });

    L.desfazerRegistro(e, 'santuario', 2027);
    igual('desfazer tira o último registro daquele ano', [L.registrosDoAno(e, 'santuario', 2027), L.registrosDoAno(e, 'santuario', 2026)], [['2027-05-13'], ['2026-12-30']]);
  })();

  // ============================================================
  grupo('Ajustes: alvos, pausar, criar e apagar');

  (function () {
    const e = estadoEm('2027-03-10', '2026-12-28'); // quarta; a semana começa em 8/3
    const ev = L.metaPorId(e, 'evangelho');
    L.mudarAlvo(ev, 5);
    igual('alvo novo vale a partir desta semana; a passada segue com o antigo', [L.alvoNaSemana(ev, '2027-03-08'), L.alvoNaSemana(ev, '2027-03-01')], [5, 7]);
    L.mudarAlvo(ev, 99);
    igual('alvo diário não passa de 7', ev.alvo, 7);
    L.mudarAlvo(ev, 0);
    igual('alvo não fica abaixo de 1', ev.alvo, 1);

    const treino = L.metaPorId(e, 'treino-1130');
    L.alternarDiaDaMeta(treino, 6);
    igual('ligar o sábado no treino das 11h30: 6 dias e alvo 6', [treino.dias, treino.alvo], [[1, 2, 3, 4, 5, 6], 6]);
    L.alternarDiaDaMeta(treino, 6);
    igual('desligar o sábado: volta a 5 dias e alvo 5', [treino.dias, treino.alvo], [[1, 2, 3, 4, 5], 5]);

    const banho = L.metaPorId(e, 'banho-gelado');
    L.pausar(banho);
    igual('meta pausada some da semana atual e da tela Hoje', [L.ativaNaSemana(banho, '2027-03-08'), L.metasDoDia(e, '2027-03-10').diarias.some(function (m) { return m.id === 'banho-gelado'; })], [false, false]);
    igual('as semanas anteriores à pausa continuam com a meta', L.ativaNaSemana(banho, '2027-03-01'), true);
    L.definirHoje('2027-03-24');
    L.retomar(banho);
    igual('ao retomar, as semanas da pausa não contam e a atual volta a contar', [L.ativaNaSemana(banho, '2027-03-08'), L.ativaNaSemana(banho, '2027-03-15'), L.ativaNaSemana(banho, '2027-03-22')], [false, false, true]);

    L.definirHoje('2027-03-10');
    const nova = L.criarMeta(e, { tipo: 'semanal', nome: '  Caminhada  ', saude: 'fisica' });
    igual('meta criada: nome sem espaços sobrando, alvo 1', [nova.nome, nova.alvo, nova.tipo, nova.saude], ['Caminhada', 1, 'semanal', 'fisica']);
    igual('meta nova só conta da semana em que foi criada em diante', [L.ativaNaSemana(nova, '2027-03-08'), L.ativaNaSemana(nova, '2027-03-01')], [true, false]);
    L.alternar(e, '2027-03-09', nova.id);
    L.alternar(e, '2027-03-09', 'evangelho');
    L.apagarMeta(e, nova.id);
    igual('apagar tira a meta e as marcações dela, sem mexer nas outras', [L.metaPorId(e, nova.id), e.marcas['2027-03-09']], [null, { evangelho: 1 }]);

    const antiga = { versao: 1, inicio: '2026-12-30', metas: L.metasPadrao().slice(0, 11), marcas: { '2026-12-30': { evangelho: 1 } } };
    const atualizada = L.completar(copia(antiga));
    igual('dados de uma versão antiga ganham as metas mensais e anuais sem perder nada', [atualizada.metas.length, atualizada.marcas, atualizada.versao], [19, { '2026-12-30': { evangelho: 1 } }, 2]);
  })();

  // ============================================================
  grupo('Sugestão de diminuir o alvo');

  (function () {
    // hoje = segunda 18/1/2027; semanas completas: 4/1 e 11/1
    const e = estadoEm('2027-01-18', '2026-12-28');
    IDS_DA_SEMANA.forEach(function (id) {
      ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'].forEach(function (inicio) { marcarSemana(e, inicio, id, 7); });
    });
    const deixar = function (inicio, id, n) {
      L.diasDaSemana(inicio).slice(n).forEach(function (dia) { if (L.marcada(e, dia, id)) L.alternar(e, dia, id); });
    };
    const ids = function () { return L.sugestoes(e).map(function (s) { return s.meta.id; }); };

    igual('tudo no alvo: nenhuma sugestão', ids(), []);
    deixar('2027-01-11', 'leitura15', 5);
    igual('uma semana abaixo do alvo não gera sugestão', ids(), []);
    deixar('2027-01-04', 'leitura15', 4);
    igual('duas semanas seguidas abaixo: sugere o melhor resultado das duas', L.sugestoes(e).map(function (s) { return [s.meta.id, s.feitos, s.alvo, s.sugerido]; }), [['leitura15', [4, 5], 7, 5]]);

    const base = copia(e);
    L.manterAlvo(e, 'leitura15');
    igual('"Manter": a sugestão some', ids(), []);
    deixar('2027-01-18', 'leitura15', 2);
    L.definirHoje('2027-01-25');
    igual('uma semana depois de manter: ainda não sugere de novo', ids(), []);
    deixar('2027-01-25', 'leitura15', 3);
    L.definirHoje('2027-02-01');
    igual('duas semanas depois de manter, ainda abaixo: sugere de novo', L.sugestoes(e).map(function (s) { return [s.meta.id, s.feitos, s.sugerido]; }), [['leitura15', [2, 3], 3]]);

    L.definirHoje('2027-01-18');
    const aceita = copia(base);
    L.aceitarSugestao(aceita, 'leitura15', 5);
    igual('"Mudar": o alvo passa a 5 e a sugestão some', [L.metaPorId(aceita, 'leitura15').alvo, L.sugestoes(aceita).length], [5, 0]);
    igual('as semanas passadas seguem julgadas pelo alvo antigo', [L.alvoNaSemana(L.metaPorId(aceita, 'leitura15'), '2027-01-11'), L.alvoNaSemana(L.metaPorId(aceita, 'leitura15'), '2027-01-18')], [7, 5]);

    const zerada = copia(base);
    L.diasDaSemana('2027-01-04').concat(L.diasDaSemana('2027-01-11')).forEach(function (dia) {
      if (L.marcada(zerada, dia, 'noite-casal')) L.alternar(zerada, dia, 'noite-casal');
    });
    igual('meta com alvo 1 não recebe sugestão (não há como diminuir)', L.sugestoes(zerada).some(function (s) { return s.meta.id === 'noite-casal'; }), false);

    const pausada = copia(base);
    L.pausar(L.metaPorId(pausada, 'leitura15'));
    igual('meta pausada não recebe sugestão', L.sugestoes(pausada).length, 0);

    const meioDaSemana = copia(base);
    meioDaSemana.inicio = '2027-01-06';
    igual('primeira semana de uso incompleta não conta', L.sugestoes(meioDaSemana).length, 0);

    const ferias = copia(base);
    L.diasDaSemana('2027-01-11').forEach(function (dia) { delete ferias.marcas[dia]; });
    igual('semana sem nenhuma marcação (férias) não gera sugestão', L.sugestoes(ferias).length, 0);

    L.definirHoje('2027-01-17'); // domingo: a semana de 11/1 ainda não terminou
    igual('a semana em andamento não entra na conta', L.sugestoes(copia(base)).length, 0);
  })();

  // ============================================================
  grupo('Resumo de domingo');

  (function () {
    const e = estadoEm('2027-01-17', '2026-12-28'); // domingo
    marcarSemana(e, '2027-01-11', 'noites-casa', 2);
    marcarSemana(e, '2027-01-11', 'evangelho', 6);
    igual('no domingo o resumo aparece', L.deveMostrarResumo(e), true);
    igual('a 1 do alvo e ainda dá para marcar hoje', L.aoAlcanceHoje(e).map(function (l) { return l.meta.id; }), ['evangelho', 'noites-casa', 'noite-casal', 'jogos-filmes', 'esporte']);
    L.alternar(e, '2027-01-17', 'evangelho');
    igual('depois de marcar hoje, sai da lista', L.aoAlcanceHoje(e).some(function (l) { return l.meta.id === 'evangelho'; }), false);
    e.avisos.resumoVisto = L.inicioSemana(L.hoje());
    igual('depois de visto, não repete no mesmo domingo', L.deveMostrarResumo(e), false);
    ['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22', '2027-01-23'].forEach(function (dia) {
      L.definirHoje(dia);
      igual('de segunda a sábado não aparece (' + dia + ')', L.deveMostrarResumo(e), false);
    });
    L.definirHoje('2027-01-24');
    igual('no domingo seguinte aparece de novo', L.deveMostrarResumo(e), true);
    const primeiroDia = estadoEm('2027-01-24');
    igual('no primeiro dia de uso não aparece', L.deveMostrarResumo(primeiroDia), false);
  })();

  // ============================================================
  grupo('Lembrete mensal de backup');

  (function () {
    const e = estadoEm('2027-01-26', '2026-12-28');
    L.alternar(e, '2027-01-04', 'evangelho');
    igual('com 29 dias de uso ainda não lembra', L.lembreteDeBackup(e), null);
    L.definirHoje('2027-01-27');
    igual('com 30 dias sem backup, lembra', L.lembreteDeBackup(e), { ultimo: null, dias: null });
    e.avisos.lembreteAdiado = '2027-01-27';
    igual('"Agora não": some', L.lembreteDeBackup(e), null);
    L.definirHoje('2027-02-25');
    igual('29 dias depois do "Agora não": ainda quieto', L.lembreteDeBackup(e), null);
    L.definirHoje('2027-02-26');
    igual('30 dias depois do "Agora não": lembra de novo', L.lembreteDeBackup(e) !== null, true);
    e.avisos.ultimoBackup = '2027-02-26';
    e.avisos.lembreteAdiado = null;
    igual('backup feito: some', L.lembreteDeBackup(e), null);
    L.definirHoje('2027-03-28');
    igual('30 dias depois do backup: lembra, dizendo há quantos dias', L.lembreteDeBackup(e), { ultimo: '2027-02-26', dias: 30 });
    const vazio = estadoEm('2027-06-01', '2026-12-28');
    igual('sem nada registrado, não lembra', L.lembreteDeBackup(vazio), null);
  })();

  // ============================================================
  grupo('Exportar e importar o backup');

  (function () {
    const e = estadoEm('2027-03-28', '2026-12-28');
    IDS_DA_SEMANA.forEach(function (id) { marcarSemana(e, '2027-03-15', id, 4); });
    L.alternar(e, '2026-12-31', 'evangelho');
    e.ajustes.pesoInicial = 111.1;
    e.ajustes.dividaInicial = 9876.54;
    L.definirMetaDoMes(e, '2027-03', 'guardar', 600);
    L.definirNumeroMes(e, '2027-03', 'guardado', 321.09);
    L.definirNumeroMes(e, '2027-03', 'peso', 104.3);
    L.mudarContagemMes(e, '2027-03', 'livro', 2);
    L.registrar(e, 'santuario', '2027-01-10');
    L.registrar(e, 'golfe', '2027-02-02');
    L.mudarAlvo(L.metaPorId(e, 'leitura15'), 5);
    L.pausar(L.metaPorId(e, 'esporte'));
    const criada = L.criarMeta(e, { tipo: 'mensal', nome: 'Meta "criada" <teste> & cia', saude: 'social' });
    L.manterAlvo(e, 'banho-gelado');
    e.avisos.ultimoBackup = '2027-02-01';

    const texto = JSON.stringify(L.montarBackup(e, '2027-03-28T10:00:00.000Z'));
    const lido = L.lerBackup(texto);
    igual('o arquivo é aceito', lido.ok, true);
    igual('ida e volta: os dados voltam idênticos', JSON.stringify(lido.dados) === JSON.stringify(e), true);
    igual('o resumo do arquivo bate com os dados', [lido.exportadoEm, lido.resumo.diasMarcados, lido.resumo.ultimoDia, lido.resumo.metas], ['2027-03-28', 5, '2027-03-18', 20]);
    igual('depois de importar, as contas são as mesmas', [JSON.stringify(L.resumoSemana(lido.dados, '2027-03-15')), JSON.stringify(L.resumoMes(lido.dados, '2027-03')), JSON.stringify(L.resumoAno(lido.dados, 2027))],
      [JSON.stringify(L.resumoSemana(e, '2027-03-15')), JSON.stringify(L.resumoMes(e, '2027-03')), JSON.stringify(L.resumoAno(e, 2027))]);
    igual('meta criada, alvo mudado e pausa voltam do backup', [!!L.metaPorId(lido.dados, criada.id), L.metaPorId(lido.dados, criada.id).nome, L.metaPorId(lido.dados, 'leitura15').alvo, L.metaPorId(lido.dados, 'esporte').pausada], [true, 'Meta "criada" <teste> & cia', 5, true]);
    igual('importar duas vezes seguidas dá o mesmo resultado', JSON.stringify(L.lerBackup(JSON.stringify(L.montarBackup(lido.dados, 'x'))).dados) === JSON.stringify(e), true);

    igual('texto que não é backup é recusado', L.lerBackup('olá').ok, false);
    igual('arquivo vazio é recusado', L.lerBackup('').ok, false);
    igual('arquivo de outro programa é recusado', L.lerBackup('{"a":1}').ok, false);
    igual('lista no lugar de backup é recusada', L.lerBackup('[1,2,3]').ok, false);
    igual('backup de versão mais nova é recusado', L.lerBackup(JSON.stringify({ app: 'metas2027', dados: { versao: 9, metas: [], marcas: {} } })).ok, false);
    igual('backup sem metas é recusado', L.lerBackup(JSON.stringify({ app: 'metas2027', dados: { versao: 2, metas: [], marcas: {} } })).ok, false);
    igual('toda recusa vem com uma explicação', ['olá', '{"a":1}'].map(function (t) { return typeof L.lerBackup(t).erro; }), ['string', 'string']);

    const mexido = L.lerBackup(JSON.stringify({ app: 'metas2027', dados: {
      versao: 2, inicio: 123,
      metas: [
        { id: 'a', nome: 'Boa', tipo: 'diaria', saude: 'fisica', alvo: 3, dias: [1, 2, 'x', 9], alvos: 'errado', pausas: [['2027-01-04', null], 'lixo'] },
        { id: 'a', nome: 'Repetida', tipo: 'diaria', saude: 'fisica', alvo: 3 },
        { id: 'b', nome: 'Tipo errado', tipo: 'x', saude: 'fisica', alvo: 1 },
        { id: 'c', nome: 'Saúde errada', tipo: 'mensal', saude: 'outra', alvo: 1 },
        null,
      ],
      marcas: { '2027-01-01': { a: 1 }, 'lixo': { a: 1 }, '2027-01-02': 5 },
      meses: { '2027-01': { feitos: { a: '2', b: 3 }, peso: 99 }, 'errado': { peso: 1 }, '2027-02': 'texto' },
      registros: { a: ['2027-01-01', 5, 'ontem'], b: 'texto' },
      ajustes: { metasMes: { '2027-01': 7 } },
    } }));
    igual('arquivo mexido à mão: aproveita o que serve e descarta o resto', [
      mexido.ok, mexido.dados.metas.map(function (m) { return m.id; }), mexido.dados.metas[0].dias, mexido.dados.metas[0].alvos, mexido.dados.metas[0].pausas,
      Object.keys(mexido.dados.marcas), mexido.dados.meses, mexido.dados.registros, mexido.dados.ajustes.metasMes,
    ], [true, ['a'], [1, 2], undefined, [['2027-01-04', null]], ['2027-01-01'], { '2027-01': { feitos: { b: 3 }, peso: 99 } }, { a: ['2027-01-01'] }, {}]);
    L.definirHoje('2027-03-28');
    const calcula = function () {
      const d = mexido.dados;
      return [L.resumoSemana(d, '2027-01-01').linhas.length, L.resumoMes(d, '2027-01').numeros.peso, L.resumoAno(d, 2027).linhas.length, L.sugestoes(d).length];
    };
    // A meta "a" só foi pausada em 4/1, então ainda conta na semana de 28/12 a 3/1.
    igual('depois de limpar, o app faz as contas sem travar', calcula(), [1, 99, 0, 0]);
  })();

  // ============================================================
  grupo('Números digitados');

  igual('"1.500,00" vira 1500', L.interpretarNumero('1.500,00'), 1500);
  igual('"R$ 1.500" vira 1500', L.interpretarNumero('R$ 1.500'), 1500);
  igual('"1500" vira 1500', L.interpretarNumero('1500'), 1500);
  igual('"12.345.678,9" vira 12345678,9', L.interpretarNumero('12.345.678,9'), 12345678.9);
  igual('"98,5" vira 98,5', L.interpretarNumero('98,5'), 98.5);
  igual('"98.5" vira 98,5', L.interpretarNumero('98.5'), 98.5);
  igual('"98,5 kg" vira 98,5', L.interpretarNumero('98,5 kg'), 98.5);
  igual('"0,5" vira 0,5', L.interpretarNumero('0,5'), 0.5);
  igual('mais de duas casas arredonda para duas', L.interpretarNumero('10,999'), 11);
  igual('campo vazio vira "sem valor"', [L.interpretarNumero(''), L.interpretarNumero('   '), L.interpretarNumero(null)], [null, null, null]);
  igual('texto sem número vira "sem valor"', L.interpretarNumero('abc'), null);

  // ---------- Mostrar o resultado ----------

  L.definirHoje(null);

  const falhas = resultados.filter(function (r) { return !r.ok; });
  window.resultadoDosTestes = {
    total: resultados.length,
    falhas: falhas.map(function (r) { return r.grupo + ': ' + r.nome + ' => ' + r.obtido + ' (esperado ' + r.esperado + ')'; }),
  };

  function esc(texto) {
    return String(texto).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  const placar = document.getElementById('placar');
  const lista = document.getElementById('lista');
  if (!placar || !lista) return;

  placar.innerHTML = falhas.length
    ? '<b>' + falhas.length + '</b> de ' + resultados.length + ' verificações falharam'
    : '<b>' + resultados.length + '</b> de ' + resultados.length + ' verificações passaram';

  let html = '';
  let ultimoGrupo = null;
  resultados.forEach(function (r) {
    if (r.grupo !== ultimoGrupo) {
      if (ultimoGrupo !== null) html += '</div>';
      html += '<h2 class="t-grupo">' + esc(r.grupo) + '</h2><div class="cartao">';
      ultimoGrupo = r.grupo;
    }
    html += '<div class="t-linha' + (r.ok ? '' : ' t-falhou') + '"><span class="t-sinal">' + (r.ok ? '✓' : '✗') + '</span>' +
      '<span class="t-nome">' + esc(r.nome) +
      (r.ok ? '' : '<span class="t-detalhe">Deu ' + esc(r.obtido) + ', mas o esperado era ' + esc(r.esperado) + '.</span>') +
      '</span></div>';
  });
  lista.innerHTML = html + '</div>';
})();
