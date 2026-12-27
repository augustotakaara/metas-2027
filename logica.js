/*
  logica.js: as regras do app, sem nada de tela.
  Aqui ficam as datas, a lista de metas e as contas da semana, do mês e do ano.
  Nenhum valor de dinheiro e nenhum peso seu aparece neste arquivo:
  esses números são digitados no app e ficam guardados só no aparelho.
*/
(function (global) {
  'use strict';

  const L = {};

  // As 5 saúdes, na ordem em que aparecem nas telas.
  L.SAUDES = [
    { id: 'espiritual', nome: 'Espiritual' },
    { id: 'social', nome: 'Social' },
    { id: 'familiar', nome: 'Familiar' },
    { id: 'financeira', nome: 'Financeira' },
    { id: 'fisica', nome: 'Física' },
  ];

  L.TIPOS = [
    { id: 'diaria', nome: 'Diárias', singular: 'Diária' },
    { id: 'semanal', nome: 'Semanais', singular: 'Semanal' },
    { id: 'mensal', nome: 'Mensais', singular: 'Mensal' },
    { id: 'anual', nome: 'Anuais', singular: 'Anual' },
  ];

  L.PRIMEIRO_ANO = 2027;

  const TODOS_OS_DIAS = [1, 2, 3, 4, 5, 6, 7]; // 1 = segunda ... 7 = domingo

  function doisDigitos(n) {
    return String(n).padStart(2, '0');
  }

  // ---------- Datas ----------
  // Cada dia é guardado como texto "AAAA-MM-DD" (ex.: "2027-01-04").
  // Cada mês é guardado como "AAAA-MM" (ex.: "2027-01").

  let hojeFixo = null; // usado só nos testes, para fingir outra data

  L.definirHoje = function (chave) {
    hojeFixo = /^\d{4}-\d{2}-\d{2}$/.test(chave || '') ? chave : null;
  };
  L.hojeEhFixo = function () {
    return hojeFixo !== null;
  };
  L.hoje = function () {
    return hojeFixo || L.chave(new Date());
  };

  L.chave = function (data) {
    return data.getFullYear() + '-' + doisDigitos(data.getMonth() + 1) + '-' + doisDigitos(data.getDate());
  };

  // Meio-dia evita qualquer surpresa com fuso ou horário de verão.
  L.data = function (chave) {
    const p = chave.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12);
  };

  L.somaDias = function (chave, n) {
    const d = L.data(chave);
    d.setDate(d.getDate() + n);
    return L.chave(d);
  };

  // 1 = segunda ... 7 = domingo
  L.diaSemana = function (chave) {
    const n = L.data(chave).getDay();
    return n === 0 ? 7 : n;
  };

  // A semana vai de segunda a domingo.
  L.inicioSemana = function (chave) {
    return L.somaDias(chave, 1 - L.diaSemana(chave));
  };

  L.diasDaSemana = function (chave) {
    const inicio = L.inicioSemana(chave);
    return [0, 1, 2, 3, 4, 5, 6].map(function (n) {
      return L.somaDias(inicio, n);
    });
  };

  L.mesDe = function (chave) {
    return chave.slice(0, 7);
  };

  L.anoDe = function (chave) {
    return Number(chave.slice(0, 4));
  };

  L.somaMeses = function (mes, n) {
    const p = mes.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1 + n, 1, 12);
    return d.getFullYear() + '-' + doisDigitos(d.getMonth() + 1);
  };

  L.mesesDoAno = function (ano) {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) {
      return ano + '-' + doisDigitos(m);
    });
  };

  // ---------- Metas ----------

  L.metasPadrao = function () {
    return [
      // Diárias
      { id: 'evangelho', nome: 'Leitura do Evangelho', saude: 'espiritual', tipo: 'diaria', alvo: 7, dias: TODOS_OS_DIAS.slice() },
      { id: 'leitura15', nome: 'Leitura de 15 minutos', saude: 'social', tipo: 'diaria', alvo: 7, dias: TODOS_OS_DIAS.slice() },
      {
        id: 'treino-manha', nome: 'Treino da manhã', saude: 'fisica', tipo: 'diaria', alvo: 7, dias: TODOS_OS_DIAS.slice(),
        treino: true,
        horario: { 1: '4h', 2: '4h', 3: '4h', 4: '4h', 5: '4h', 6: '4h', 7: '5h' },
      },
      {
        id: 'treino-1130', nome: 'Treino das 11h30', saude: 'fisica', tipo: 'diaria', alvo: 5, dias: [1, 2, 3, 4, 5],
        treino: true,
      },
      { id: 'banho-gelado', nome: 'Banho gelado', saude: 'fisica', tipo: 'diaria', alvo: 7, dias: TODOS_OS_DIAS.slice() },
      { id: 'alongamento', nome: 'Alongamento', saude: 'fisica', tipo: 'diaria', alvo: 7, dias: TODOS_OS_DIAS.slice() },

      // Semanais (marcadas na tela Hoje, no dia em que aconteceram)
      { id: 'noites-casa', nome: 'Noites em casa', saude: 'familiar', tipo: 'semanal', alvo: 3, dias: TODOS_OS_DIAS.slice() },
      { id: 'noite-casal', nome: 'Noite do casal', saude: 'familiar', tipo: 'semanal', alvo: 1, dias: TODOS_OS_DIAS.slice() },
      { id: 'jogos-filmes', nome: 'Noite de jogos ou filmes', saude: 'familiar', tipo: 'semanal', alvo: 1, dias: TODOS_OS_DIAS.slice() },
      { id: 'ler-meninas', nome: 'Ler com as meninas', saude: 'familiar', tipo: 'semanal', alvo: 3, dias: TODOS_OS_DIAS.slice() },
      { id: 'esporte', nome: 'Praticar esporte', saude: 'fisica', tipo: 'semanal', alvo: 1, dias: TODOS_OS_DIAS.slice() },

      // Mensais (contadas na tela Mês)
      { id: 'livro', nome: 'Livro terminado', saude: 'social', tipo: 'mensal', alvo: 1 },
      { id: 'dia-casal', nome: 'Dia do casal', saude: 'familiar', tipo: 'mensal', alvo: 1 },
      { id: 'dia-familia', nome: 'Dia da família', saude: 'familiar', tipo: 'mensal', alvo: 1 },
      { id: 'amigos-empresarios', nome: 'Encontro com amigos empresários', saude: 'social', tipo: 'mensal', alvo: 1 },

      // Anuais (tela Ano)
      // "especial: peso" = calculada pelos pesos registrados; o alvo é em kg.
      { id: 'perder-peso', nome: 'Perder peso', saude: 'fisica', tipo: 'anual', alvo: 30, especial: 'peso' },
      // "somaDe" = soma o que foi marcado em uma meta mensal.
      { id: 'livros-ano', nome: 'Livros no ano', saude: 'social', tipo: 'anual', alvo: 12, somaDe: 'livro' },
      { id: 'santuario', nome: 'Visitas ao Santuário de Nossa Senhora', saude: 'espiritual', tipo: 'anual', alvo: 3 },
      // Alvo 0 = sem alvo, só contar.
      { id: 'golfe', nome: 'Aulas de golfe', saude: 'fisica', tipo: 'anual', alvo: 0 },
    ];
  };

  L.estadoNovo = function () {
    return {
      versao: 2,
      inicio: L.hoje(), // primeiro dia de uso, para saber se existe "semana anterior"
      metas: L.metasPadrao(),
      marcas: {}, // { "2027-01-04": { "evangelho": 1, ... } }
      meses: {}, // { "2027-01": { feitos: { livro: 1 }, peso: .., guardado: .., reserva: .., divida: .. } }
      registros: {}, // { santuario: ["2027-03-14", ...] }
      ajustes: {
        pesoInicial: null,
        dividaInicial: null,
        metasMes: {}, // { "2027-01": { guardar: .., peso: .. } }
      },
      avisos: avisosNovos(),
    };
  };

  // Lembretes do app: quando foi o último backup, o que já foi visto ou adiado.
  function avisosNovos() {
    return {
      ultimoBackup: null, // dia do último backup exportado
      lembreteAdiado: null, // dia em que você tocou em "Agora não"
      resumoVisto: null, // semana cujo resumo de domingo já foi visto
      sugestoes: {}, // { idDaMeta: semana em que você escolheu manter o alvo }
    };
  }

  // Garante que dados antigos ou incompletos tenham todos os campos.
  L.completar = function (estado) {
    const novo = L.estadoNovo();
    if (!estado || typeof estado !== 'object') return novo;
    if (!Array.isArray(estado.metas)) estado.metas = novo.metas;
    ['marcas', 'meses', 'registros', 'ajustes', 'avisos'].forEach(function (campo) {
      if (!estado[campo] || typeof estado[campo] !== 'object' || Array.isArray(estado[campo])) estado[campo] = novo[campo];
    });
    const avisosPadrao = avisosNovos();
    Object.keys(avisosPadrao).forEach(function (campo) {
      if (estado.avisos[campo] === undefined) estado.avisos[campo] = avisosPadrao[campo];
    });
    if (!estado.avisos.sugestoes || typeof estado.avisos.sugestoes !== 'object') estado.avisos.sugestoes = {};
    if (!estado.ajustes.metasMes || typeof estado.ajustes.metasMes !== 'object') estado.ajustes.metasMes = {};
    if (typeof estado.ajustes.pesoInicial !== 'number') estado.ajustes.pesoInicial = null;
    if (typeof estado.ajustes.dividaInicial !== 'number') estado.ajustes.dividaInicial = null;
    if (!estado.inicio) estado.inicio = novo.inicio;

    // Dados da primeira versão não tinham as metas mensais e anuais.
    if (!estado.versao || estado.versao < 2) {
      novo.metas.forEach(function (meta) {
        const ehNova = meta.tipo === 'mensal' || meta.tipo === 'anual';
        if (ehNova && !L.metaPorId(estado, meta.id)) estado.metas.push(meta);
      });
      estado.versao = 2;
    }
    return estado;
  };

  L.metaPorId = function (estado, id) {
    return estado.metas.filter(function (m) { return m.id === id; })[0] || null;
  };

  L.metasDoTipo = function (estado, tipo) {
    return estado.metas.filter(function (m) { return m.tipo === tipo; });
  };

  L.valeNoDia = function (meta, chave) {
    return !meta.dias || meta.dias.indexOf(L.diaSemana(chave)) !== -1;
  };

  // Uma meta diária ou semanal conta numa semana se já existia e não estava pausada.
  // As pausas ficam guardadas como [semana em que pausou, semana em que voltou].
  L.ativaNaSemana = function (meta, inicio) {
    if (meta.criadaEm && L.inicioSemana(meta.criadaEm) > inicio) return false;
    return !(meta.pausas || []).some(function (p) {
      return p[0] <= inicio && (p[1] === null || inicio < p[1]);
    });
  };

  // O alvo que valia num certo período (semana "AAAA-MM-DD" ou mês "AAAA-MM").
  // Assim, mudar o alvo hoje não muda o julgamento das semanas que já passaram.
  L.alvoEm = function (meta, periodo) {
    if (!meta.alvos || !meta.alvos.length) return meta.alvo;
    let valor = meta.alvos[0].alvo;
    meta.alvos.forEach(function (a) {
      if (a.desde <= periodo) valor = a.alvo;
    });
    return valor;
  };

  L.alvoNaSemana = function (meta, inicio) {
    return L.alvoEm(meta, inicio);
  };

  L.limitesDoAlvo = function (meta) {
    if (meta.tipo === 'diaria') return { min: 1, max: (meta.dias || TODOS_OS_DIAS).length };
    if (meta.tipo === 'semanal') return { min: 1, max: 7 };
    if (meta.tipo === 'mensal') return { min: 1, max: 31 };
    if (meta.especial === 'peso') return { min: 1, max: 200 };
    return { min: 0, max: 999 };
  };

  L.mudarAlvo = function (meta, novo) {
    const lim = L.limitesDoAlvo(meta);
    novo = Math.max(lim.min, Math.min(lim.max, novo));
    if (novo === meta.alvo) return novo;
    if (meta.tipo !== 'anual') {
      const hoje = L.hoje();
      const desde = meta.tipo === 'mensal' ? L.mesDe(hoje) : L.inicioSemana(hoje);
      if (!meta.alvos || !meta.alvos.length) meta.alvos = [{ desde: '', alvo: meta.alvo }];
      const ultimo = meta.alvos[meta.alvos.length - 1];
      if (ultimo.desde === desde) ultimo.alvo = novo;
      else meta.alvos.push({ desde: desde, alvo: novo });
    }
    meta.alvo = novo;
    return novo;
  };

  // Liga ou desliga um dia da semana numa meta diária (sempre sobra pelo menos um dia).
  L.alternarDiaDaMeta = function (meta, numero) {
    const dias = (meta.dias || TODOS_OS_DIAS).slice();
    const posicao = dias.indexOf(numero);
    if (posicao === -1) dias.push(numero);
    else if (dias.length > 1) dias.splice(posicao, 1);
    dias.sort();
    const antes = (meta.dias || TODOS_OS_DIAS).length;
    meta.dias = dias;
    // Se o alvo era "todos os dias", continua sendo; senão só reduz se passou do limite.
    if (meta.alvo === antes || meta.alvo > dias.length) L.mudarAlvo(meta, dias.length);
  };

  L.pausar = function (meta) {
    if (meta.pausada) return;
    meta.pausada = true;
    if (!meta.pausas) meta.pausas = [];
    meta.pausas.push([L.inicioSemana(L.hoje()), null]);
  };

  L.retomar = function (meta) {
    if (!meta.pausada) return;
    meta.pausada = false;
    const ultima = (meta.pausas || [])[meta.pausas ? meta.pausas.length - 1 : 0];
    if (ultima && ultima[1] === null) ultima[1] = L.inicioSemana(L.hoje());
  };

  L.criarMeta = function (estado, dados) {
    const tipo = L.TIPOS.some(function (t) { return t.id === dados.tipo; }) ? dados.tipo : 'diaria';
    const saude = L.SAUDES.some(function (s) { return s.id === dados.saude; }) ? dados.saude : 'espiritual';
    const meta = {
      id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
      nome: String(dados.nome || '').trim() || 'Nova meta',
      saude: saude,
      tipo: tipo,
      alvo: tipo === 'diaria' ? 7 : 1,
      criadaEm: L.hoje(),
    };
    if (tipo === 'diaria' || tipo === 'semanal') meta.dias = TODOS_OS_DIAS.slice();
    estado.metas.push(meta);
    return meta;
  };

  // Apaga a meta e tudo o que foi marcado nela.
  L.apagarMeta = function (estado, id) {
    estado.metas = estado.metas.filter(function (m) { return m.id !== id; });
    Object.keys(estado.marcas).forEach(function (dia) {
      delete estado.marcas[dia][id];
      if (!Object.keys(estado.marcas[dia]).length) delete estado.marcas[dia];
    });
    Object.keys(estado.meses).forEach(function (mes) {
      const m = estado.meses[mes];
      if (m.feitos) {
        delete m.feitos[id];
        if (!Object.keys(m.feitos).length) delete m.feitos;
      }
      if (!Object.keys(m).length) delete estado.meses[mes];
    });
    delete estado.registros[id];
  };

  // O que aparece na tela Hoje para um certo dia.
  L.metasDoDia = function (estado, chave) {
    const inicio = L.inicioSemana(chave);
    const ativas = estado.metas.filter(function (m) { return L.ativaNaSemana(m, inicio); });
    return {
      diarias: ativas.filter(function (m) { return m.tipo === 'diaria' && L.valeNoDia(m, chave); }),
      semanais: ativas.filter(function (m) { return m.tipo === 'semanal'; }),
    };
  };

  // ---------- Marcações do dia ----------

  L.marcada = function (estado, chave, id) {
    return !!(estado.marcas[chave] && estado.marcas[chave][id]);
  };

  // Marca se estava desmarcada e desmarca se estava marcada.
  L.alternar = function (estado, chave, id) {
    const dia = estado.marcas[chave] || (estado.marcas[chave] = {});
    if (dia[id]) {
      delete dia[id];
      if (Object.keys(dia).length === 0) delete estado.marcas[chave];
      return false;
    }
    dia[id] = 1;
    return true;
  };

  L.progressoDia = function (estado, chave) {
    const diarias = L.metasDoDia(estado, chave).diarias;
    const feito = diarias.filter(function (m) {
      return L.marcada(estado, chave, m.id);
    }).length;
    return { feito: feito, total: diarias.length };
  };

  // ---------- Semana ----------

  L.feitosNaSemana = function (estado, id, inicio) {
    return L.diasDaSemana(inicio).filter(function (c) {
      return L.marcada(estado, c, id);
    }).length;
  };

  // Tudo o que a tela Semana precisa, já calculado.
  // Se a semana ainda está em andamento, a comparação com a semana anterior
  // vai só até o mesmo dia da semana, para ser uma comparação justa.
  L.resumoSemana = function (estado, chave) {
    const hoje = L.hoje();
    const inicio = L.inicioSemana(chave);
    const dias = L.diasDaSemana(inicio);
    const inicioAnterior = L.somaDias(inicio, -7);
    const emAndamento = L.inicioSemana(hoje) === inicio;
    const diasComparados = emAndamento ? L.diaSemana(hoje) : 7;
    // Só existe comparação se o app já era usado em algum dia da semana anterior.
    const temAnterior = estado.inicio <= L.somaDias(inicio, -1);

    const feitosAnterior = function (id) {
      return L.diasDaSemana(inicioAnterior).slice(0, diasComparados).filter(function (c) {
        return L.marcada(estado, c, id);
      }).length;
    };

    const metas = estado.metas.filter(function (m) {
      return m.tipo === 'diaria' && L.ativaNaSemana(m, inicio);
    }).concat(estado.metas.filter(function (m) {
      return m.tipo === 'semanal' && L.ativaNaSemana(m, inicio);
    }));

    const linhas = metas.map(function (meta) {
      const feito = L.feitosNaSemana(estado, meta.id, inicio);
      const alvo = L.alvoNaSemana(meta, inicio);
      return {
        meta: meta,
        feito: feito,
        alvo: alvo,
        noAlvo: feito >= alvo,
        dias: dias.map(function (c) {
          return {
            chave: c,
            vale: L.valeNoDia(meta, c),
            feito: L.marcada(estado, c, meta.id),
            futuro: c > hoje,
          };
        }),
        anterior: temAnterior ? feitosAnterior(meta.id) : null,
      };
    });

    // Os dois treinos somados (manhã + 11h30).
    const linhasTreino = linhas.filter(function (l) {
      return l.meta.treino;
    });
    const soma = function (campo) {
      return linhasTreino.reduce(function (t, l) {
        return t + l[campo];
      }, 0);
    };
    const treinos = linhasTreino.length < 2 ? null : {
      feito: soma('feito'),
      alvo: soma('alvo'),
      anterior: temAnterior ? soma('anterior') : null,
    };

    return {
      inicio: inicio,
      fim: dias[6],
      dias: dias,
      linhas: linhas,
      treinos: treinos,
      temAnterior: temAnterior,
      emAndamento: emAndamento,
      diasComparados: diasComparados,
      diasRestantes: emAndamento ? 7 - L.diaSemana(hoje) : 0,
      noAlvo: linhas.filter(function (l) { return l.noAlvo; }).length,
    };
  };

  // ---------- Mês ----------

  L.CAMPOS_MES = ['peso', 'guardado', 'reserva', 'divida'];

  function mesParaGravar(estado, mes) {
    return estado.meses[mes] || (estado.meses[mes] = {});
  }

  function limparMesVazio(estado, mes) {
    const m = estado.meses[mes];
    if (m && !Object.keys(m).length) delete estado.meses[mes];
  }

  L.contagemMes = function (estado, mes, id) {
    const m = estado.meses[mes];
    return (m && m.feitos && m.feitos[id]) || 0;
  };

  L.mudarContagemMes = function (estado, mes, id, delta) {
    const m = mesParaGravar(estado, mes);
    const feitos = m.feitos || (m.feitos = {});
    const novo = Math.max(0, (feitos[id] || 0) + delta);
    if (novo) feitos[id] = novo;
    else delete feitos[id];
    if (!Object.keys(feitos).length) delete m.feitos;
    limparMesVazio(estado, mes);
    return novo;
  };

  L.numeroMes = function (estado, mes, campo) {
    const m = estado.meses[mes];
    return m && typeof m[campo] === 'number' ? m[campo] : null;
  };

  L.definirNumeroMes = function (estado, mes, campo, valor) {
    if (L.CAMPOS_MES.indexOf(campo) === -1) return;
    const m = mesParaGravar(estado, mes);
    if (valor === null) delete m[campo];
    else m[campo] = valor;
    limparMesVazio(estado, mes);
  };

  // O registro mais recente de um número antes de um certo mês.
  L.ultimoNumero = function (estado, campo, antesDe) {
    const meses = Object.keys(estado.meses).filter(function (k) {
      return k < antesDe && typeof estado.meses[k][campo] === 'number';
    }).sort();
    if (!meses.length) return null;
    const mes = meses[meses.length - 1];
    return { mes: mes, valor: estado.meses[mes][campo] };
  };

  function arredonda(n, casas) {
    const f = Math.pow(10, casas);
    return Math.round(n * f) / f;
  }

  L.metaDePeso = function (estado) {
    return estado.metas.filter(function (m) { return m.especial === 'peso'; })[0] || null;
  };

  // As metas de um mês: quanto guardar e que peso alcançar.
  // O peso sai sozinho do peso inicial e do ritmo do ano, a não ser que você digite outro.
  L.metaDoMes = function (estado, mes) {
    const digitado = estado.ajustes.metasMes[mes] || {};
    const metaPeso = L.metaDePeso(estado);
    const inicial = estado.ajustes.pesoInicial;
    let automatico = null;
    if (metaPeso && !metaPeso.pausada && typeof inicial === 'number') {
      automatico = arredonda(inicial - (metaPeso.alvo / 12) * Number(mes.slice(5, 7)), 1);
    }
    return {
      guardar: typeof digitado.guardar === 'number' ? digitado.guardar : null,
      peso: typeof digitado.peso === 'number' ? digitado.peso : automatico,
      pesoAutomatico: automatico,
      pesoDigitado: typeof digitado.peso === 'number',
    };
  };

  L.definirMetaDoMes = function (estado, mes, qual, valor) {
    if (qual !== 'guardar' && qual !== 'peso') return;
    const m = estado.ajustes.metasMes[mes] || (estado.ajustes.metasMes[mes] = {});
    if (valor === null) delete m[qual];
    else m[qual] = valor;
    if (!Object.keys(m).length) delete estado.ajustes.metasMes[mes];
  };

  L.resumoMes = function (estado, mes) {
    const contagens = estado.metas.filter(function (m) {
      return m.tipo === 'mensal' && !m.pausada;
    }).map(function (meta) {
      const feito = L.contagemMes(estado, mes, meta.id);
      const alvo = L.alvoEm(meta, mes);
      return { meta: meta, feito: feito, alvo: alvo, noAlvo: feito >= alvo };
    });
    const numeros = {};
    const anterior = {};
    L.CAMPOS_MES.forEach(function (campo) {
      numeros[campo] = L.numeroMes(estado, mes, campo);
      anterior[campo] = L.ultimoNumero(estado, campo, mes);
    });
    return {
      mes: mes,
      contagens: contagens,
      numeros: numeros,
      anterior: anterior,
      metas: L.metaDoMes(estado, mes),
    };
  };

  // ---------- Ano ----------

  L.registrosDoAno = function (estado, id, ano) {
    return (estado.registros[id] || []).filter(function (c) {
      return c.slice(0, 4) === String(ano);
    }).sort();
  };

  L.registrar = function (estado, id, chave) {
    (estado.registros[id] || (estado.registros[id] = [])).push(chave);
  };

  // Tira o registro mais recente daquele ano.
  L.desfazerRegistro = function (estado, id, ano) {
    const doAno = L.registrosDoAno(estado, id, ano);
    if (!doAno.length) return;
    const lista = estado.registros[id];
    lista.splice(lista.lastIndexOf(doAno[doAno.length - 1]), 1);
    if (!lista.length) delete estado.registros[id];
  };

  L.resumoAno = function (estado, ano) {
    const meses = L.mesesDoAno(ano);

    const ultimoDoAno = function (campo) {
      const achado = L.ultimoNumero(estado, campo, L.somaMeses(meses[11], 1));
      return achado && achado.mes >= meses[0] ? achado : null;
    };

    const linhas = estado.metas.filter(function (m) {
      return m.tipo === 'anual' && !m.pausada;
    }).map(function (meta) {
      if (meta.especial === 'peso') {
        const inicial = estado.ajustes.pesoInicial;
        const atual = ultimoDoAno('peso');
        const perdido = typeof inicial === 'number' && atual ? arredonda(inicial - atual.valor, 2) : null;
        const porMes = arredonda(meta.alvo / 12, 2);
        return {
          meta: meta,
          tipo: 'peso',
          alvo: meta.alvo,
          inicial: typeof inicial === 'number' ? inicial : null,
          atual: atual,
          feito: perdido === null ? 0 : perdido,
          perdido: perdido,
          porMes: porMes,
          esperado: atual ? arredonda(porMes * Number(atual.mes.slice(5, 7)), 1) : null,
          noAlvo: perdido !== null && perdido >= meta.alvo,
        };
      }
      const origem = meta.somaDe ? L.metaPorId(estado, meta.somaDe) : null;
      if (origem) {
        const feito = meses.reduce(function (t, mes) {
          return t + L.contagemMes(estado, mes, origem.id);
        }, 0);
        return { meta: meta, tipo: 'soma', origem: origem, feito: feito, alvo: meta.alvo, noAlvo: meta.alvo > 0 && feito >= meta.alvo };
      }
      const datas = L.registrosDoAno(estado, meta.id, ano);
      return { meta: meta, tipo: 'contador', datas: datas, feito: datas.length, alvo: meta.alvo, noAlvo: meta.alvo > 0 && datas.length >= meta.alvo };
    });

    let guardado = 0;
    let mesesGuardados = 0;
    let metaGuardar = 0;
    let mesesComMeta = 0;
    meses.forEach(function (mes) {
      const valor = L.numeroMes(estado, mes, 'guardado');
      if (valor !== null) { guardado += valor; mesesGuardados += 1; }
      const meta = (estado.ajustes.metasMes[mes] || {}).guardar;
      if (typeof meta === 'number') { metaGuardar += meta; mesesComMeta += 1; }
    });

    return {
      ano: ano,
      linhas: linhas,
      financeiro: {
        guardado: arredonda(guardado, 2),
        mesesGuardados: mesesGuardados,
        metaGuardar: mesesComMeta ? arredonda(metaGuardar, 2) : null,
        mesesComMeta: mesesComMeta,
        reserva: ultimoDoAno('reserva'),
        divida: ultimoDoAno('divida'),
        dividaInicial: estado.ajustes.dividaInicial,
      },
    };
  };

  // ---------- Sugestões de alvo ----------
  // Se uma meta ficou abaixo do alvo nas duas últimas semanas completas,
  // o app sugere um alvo menor. É só uma sugestão: você aceita ou mantém.
  L.sugestoes = function (estado) {
    const atual = L.inicioSemana(L.hoje());
    const passada = L.somaDias(atual, -7);
    const retrasada = L.somaDias(atual, -14);

    // Semana sem nenhuma marcação (férias, app parado) não conta como meta não alcançada.
    const semanaUsada = function (inicio) {
      return L.diasDaSemana(inicio).some(function (dia) { return !!estado.marcas[dia]; });
    };
    if (!semanaUsada(passada) || !semanaUsada(retrasada)) return [];

    return estado.metas.map(function (meta) {
      if ((meta.tipo !== 'diaria' && meta.tipo !== 'semanal') || meta.pausada) return null;
      const lim = L.limitesDoAlvo(meta);
      if (meta.alvo <= lim.min) return null; // não dá para diminuir mais

      // As duas semanas só contam se foram inteiras com o alvo atual:
      // depois do primeiro uso, da criação da meta, da última mudança de alvo
      // e da última vez em que você preferiu manter o alvo.
      let desde = estado.inicio;
      const ultimaMudanca = meta.alvos && meta.alvos.length ? meta.alvos[meta.alvos.length - 1].desde : '';
      [meta.criadaEm, ultimaMudanca, estado.avisos.sugestoes[meta.id]].forEach(function (d) {
        if (d && d > desde) desde = d;
      });
      if (retrasada < desde) return null;
      if (!L.ativaNaSemana(meta, passada) || !L.ativaNaSemana(meta, retrasada)) return null;

      const feitoPassada = L.feitosNaSemana(estado, meta.id, passada);
      const feitoRetrasada = L.feitosNaSemana(estado, meta.id, retrasada);
      if (feitoPassada >= meta.alvo || feitoRetrasada >= meta.alvo) return null;

      // Sugere o melhor resultado das duas semanas (sempre menor que o alvo atual).
      const sugerido = Math.max(lim.min, Math.min(meta.alvo - 1, Math.max(feitoPassada, feitoRetrasada)));
      return { meta: meta, alvo: meta.alvo, feitos: [feitoRetrasada, feitoPassada], sugerido: sugerido };
    }).filter(Boolean);
  };

  L.aceitarSugestao = function (estado, id, novoAlvo) {
    const meta = L.metaPorId(estado, id);
    if (meta) L.mudarAlvo(meta, novoAlvo);
    delete estado.avisos.sugestoes[id];
  };

  L.manterAlvo = function (estado, id) {
    estado.avisos.sugestoes[id] = L.inicioSemana(L.hoje());
  };

  // ---------- Resumo de domingo ----------

  L.deveMostrarResumo = function (estado) {
    const hoje = L.hoje();
    if (L.diaSemana(hoje) !== 7) return false;
    if (estado.inicio === hoje) return false; // primeiro dia de uso: ainda não há semana para resumir
    return estado.avisos.resumoVisto !== L.inicioSemana(hoje);
  };

  // Metas a um passo do alvo que ainda podem ser marcadas hoje.
  L.aoAlcanceHoje = function (estado) {
    const hoje = L.hoje();
    return L.resumoSemana(estado, hoje).linhas.filter(function (l) {
      return l.alvo - l.feito === 1 && L.valeNoDia(l.meta, hoje) && !L.marcada(estado, hoje, l.meta.id);
    });
  };

  // ---------- Backup ----------

  L.diasEntre = function (de, ate) {
    return Math.round((L.data(ate) - L.data(de)) / 86400000);
  };

  L.resumoDosDados = function (estado) {
    const dias = Object.keys(estado.marcas).sort();
    return {
      diasMarcados: dias.length,
      ultimoDia: dias.length ? dias[dias.length - 1] : null,
      mesesComRegistro: Object.keys(estado.meses).length,
      metas: estado.metas.length,
    };
  };

  L.temDados = function (estado) {
    return Object.keys(estado.marcas).length > 0 || Object.keys(estado.meses).length > 0 || Object.keys(estado.registros).length > 0;
  };

  // Lembra do backup uma vez a cada 30 dias. "Agora não" adia por mais 30 dias.
  L.DIAS_ENTRE_LEMBRETES = 30;

  L.lembreteDeBackup = function (estado) {
    const hoje = L.hoje();
    const a = estado.avisos;
    let referencia = a.ultimoBackup || estado.inicio;
    if (a.lembreteAdiado && a.lembreteAdiado > referencia) referencia = a.lembreteAdiado;
    if (L.diasEntre(referencia, hoje) < L.DIAS_ENTRE_LEMBRETES) return null;
    if (!L.temDados(estado)) return null;
    return {
      ultimo: a.ultimoBackup,
      dias: a.ultimoBackup ? L.diasEntre(a.ultimoBackup, hoje) : null,
    };
  };

  L.montarBackup = function (estado, quando) {
    return {
      app: 'metas2027',
      formato: 1,
      exportadoEm: quando || L.hoje(),
      dados: estado,
    };
  };

  // Confere se um arquivo é mesmo um backup deste app antes de aceitar.
  L.lerBackup = function (texto) {
    const erro = function (mensagem) { return { ok: false, erro: mensagem }; };
    let arquivo;
    try {
      arquivo = JSON.parse(texto);
    } catch (e) {
      return erro('Não consegui ler este arquivo. Ele não parece ser um backup do Metas 2027.');
    }
    if (!arquivo || arquivo.app !== 'metas2027' || !arquivo.dados || typeof arquivo.dados !== 'object') {
      return erro('Este arquivo não parece ser um backup do Metas 2027.');
    }
    const d = arquivo.dados;
    if (Number(d.versao) > 2) {
      return erro('Este backup foi feito por uma versão mais nova do app. Atualize o app e tente de novo.');
    }
    if (!Array.isArray(d.metas) || !d.marcas || typeof d.marcas !== 'object') {
      return erro('Este backup está incompleto e não pode ser importado.');
    }

    const tipoValido = function (t) { return L.TIPOS.some(function (x) { return x.id === t; }); };
    const saudeValida = function (s) { return L.SAUDES.some(function (x) { return x.id === s; }); };
    d.metas = d.metas.filter(function (m) {
      return m && typeof m.id === 'string' && typeof m.nome === 'string' && typeof m.alvo === 'number' &&
        tipoValido(m.tipo) && saudeValida(m.saude);
    });
    if (!d.metas.length) return erro('Este backup não tem nenhuma meta e não pode ser importado.');

    // Daqui para baixo: joga fora qualquer pedaço com formato estranho,
    // para um arquivo mexido à mão não travar o app.
    const ehObjeto = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
    const ehDia = function (v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v); };

    const idsVistos = {};
    d.metas = d.metas.filter(function (m) {
      if (idsVistos[m.id]) return false;
      idsVistos[m.id] = true;
      return true;
    });
    d.metas.forEach(function (m) {
      const precisaDeDias = m.tipo === 'diaria' || m.tipo === 'semanal';
      if (Array.isArray(m.dias)) {
        m.dias = m.dias.filter(function (n) { return TODOS_OS_DIAS.indexOf(n) !== -1; });
      }
      if (precisaDeDias && (!Array.isArray(m.dias) || !m.dias.length)) m.dias = TODOS_OS_DIAS.slice();
      if (m.alvos !== undefined) {
        m.alvos = Array.isArray(m.alvos) ? m.alvos.filter(function (a) {
          return ehObjeto(a) && typeof a.desde === 'string' && typeof a.alvo === 'number';
        }) : [];
        if (!m.alvos.length) delete m.alvos;
      }
      if (m.pausas !== undefined) {
        m.pausas = Array.isArray(m.pausas) ? m.pausas.filter(function (p) {
          return Array.isArray(p) && ehDia(p[0]) && (p[1] === null || ehDia(p[1]));
        }) : [];
      }
      if (m.horario !== undefined && !ehObjeto(m.horario)) delete m.horario;
      if (m.criadaEm !== undefined && !ehDia(m.criadaEm)) delete m.criadaEm;
    });

    const marcas = {};
    Object.keys(d.marcas).forEach(function (dia) {
      if (ehDia(dia) && ehObjeto(d.marcas[dia])) marcas[dia] = d.marcas[dia];
    });
    d.marcas = marcas;

    if (ehObjeto(d.meses)) {
      Object.keys(d.meses).forEach(function (mes) {
        const m = d.meses[mes];
        if (!/^\d{4}-\d{2}$/.test(mes) || !ehObjeto(m)) { delete d.meses[mes]; return; }
        if (m.feitos !== undefined) {
          const feitos = {};
          if (ehObjeto(m.feitos)) {
            Object.keys(m.feitos).forEach(function (id) {
              if (typeof m.feitos[id] === 'number' && m.feitos[id] > 0) feitos[id] = Math.floor(m.feitos[id]);
            });
          }
          if (Object.keys(feitos).length) m.feitos = feitos;
          else delete m.feitos;
        }
        // Os outros campos do mês (peso, guardado, dívida) só valem se forem números.
        Object.keys(m).forEach(function (campo) {
          if (campo !== 'feitos' && !(typeof m[campo] === 'number' && isFinite(m[campo]))) delete m[campo];
        });
      });
    }

    if (ehObjeto(d.registros)) {
      Object.keys(d.registros).forEach(function (id) {
        if (!Array.isArray(d.registros[id])) { delete d.registros[id]; return; }
        d.registros[id] = d.registros[id].filter(ehDia);
      });
    }

    if (ehObjeto(d.ajustes) && ehObjeto(d.ajustes.metasMes)) {
      Object.keys(d.ajustes.metasMes).forEach(function (mes) {
        const m = d.ajustes.metasMes[mes];
        if (!/^\d{4}-\d{2}$/.test(mes) || !ehObjeto(m)) { delete d.ajustes.metasMes[mes]; return; }
        // As metas do mês (guardar, peso...) só valem se forem números.
        Object.keys(m).forEach(function (campo) {
          if (!(typeof m[campo] === 'number' && isFinite(m[campo]))) delete m[campo];
        });
        if (!Object.keys(m).length) delete d.ajustes.metasMes[mes];
      });
    }

    if (!ehDia(d.inicio)) delete d.inicio;

    const dados = L.completar(d);
    return {
      ok: true,
      dados: dados,
      exportadoEm: typeof arquivo.exportadoEm === 'string' && ehDia(arquivo.exportadoEm.slice(0, 10)) ? arquivo.exportadoEm.slice(0, 10) : null,
      resumo: L.resumoDosDados(dados),
    };
  };

  // ---------- Números digitados ----------
  // Aceita "1.500,00", "1500", "98,5" e "98.5". Devolve null se estiver vazio.
  L.interpretarNumero = function (texto) {
    let t = String(texto === null || texto === undefined ? '' : texto).replace(/[^\d.,]/g, '');
    if (!/\d/.test(t)) return null;
    if (t.indexOf(',') !== -1) t = t.replace(/\./g, '').replace(',', '.').replace(/,/g, '');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = parseFloat(t);
    return isFinite(n) ? arredonda(n, 2) : null;
  };

  global.Logica = L;
})(typeof window !== 'undefined' ? window : globalThis);
