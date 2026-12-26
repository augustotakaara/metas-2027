/*
  app.js: desenha as telas e reage aos toques.
  As regras (datas, contas da semana, do mês e do ano) ficam em logica.js.
*/
(function () {
  'use strict';

  const L = window.Logica;

  // Modo de teste: abrir com ?hoje=2027-01-03 finge que hoje é esse dia
  // e usa uma gaveta de dados separada, para não misturar com os dados de verdade.
  const parametros = new URLSearchParams(location.search);
  L.definirHoje(parametros.get('hoje'));
  const GAVETA = L.hojeEhFixo() ? 'metas2027.teste' : 'metas2027';

  // ---------- Guardar e ler os dados no aparelho ----------

  let erroAoSalvar = false;

  let dadosIlegiveis = false; // vira true se o que estava guardado não pôde ser lido

  function carregar() {
    let texto = null;
    try {
      texto = localStorage.getItem(GAVETA);
      return L.completar(texto ? JSON.parse(texto) : null);
    } catch (e) {
      // Se os dados estiverem ilegíveis, guarda uma cópia antes de começar do zero.
      try { if (texto) localStorage.setItem(GAVETA + '.ilegivel', texto); } catch (e2) { /* sem espaço */ }
      dadosIlegiveis = !!texto;
      return L.estadoNovo();
    }
  }

  function salvar() {
    try {
      localStorage.setItem(GAVETA, JSON.stringify(estado));
      erroAoSalvar = false;
    } catch (e) {
      erroAoSalvar = true;
    }
  }

  let estado = carregar();

  function anoPadrao() {
    return Math.max(L.PRIMEIRO_ANO, L.anoDe(L.hoje()));
  }

  // O que está aberto na tela agora.
  const ui = {
    tela: 'hoje',
    dia: L.hoje(),
    semana: L.inicioSemana(L.hoje()),
    mes: L.mesDe(L.hoje()),
    ano: anoPadrao(),
    editando: null, // id da meta aberta em Ajustes
    apagando: null, // id da meta esperando o segundo toque para apagar
    criando: false,
    nova: { tipo: 'diaria', nome: '', saude: 'espiritual' },
    resumoAberto: false, // resumo de domingo por cima da tela
    importando: null, // backup escolhido, esperando confirmação
    recado: null, // mensagem da área de backup: { texto, erro }
    hojeVisto: L.hoje(),
  };

  const GAVETA_DESFAZER = GAVETA + '.antes-de-importar';

  // ---------- Pequenas ajudas de texto ----------

  const LETRAS = ['', 'S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const DIAS_CURTOS = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const formatoLongo = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const formatoDinheiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function diaLongo(chave) {
    return formatoLongo.format(L.data(chave)); // "sábado, 26 de dezembro"
  }

  function diaCurto(chave) {
    const d = L.data(chave);
    return d.getDate() + ' ' + MESES[d.getMonth()];
  }

  function diaComAno(chave) {
    const d = L.data(chave);
    return d.getDate() + ' de ' + MESES_LONGOS[d.getMonth()] + ' de ' + d.getFullYear();
  }

  function haQuantosDias(n) {
    return n === 0 ? 'hoje' : n === 1 ? 'ontem' : 'há ' + n + ' dias';
  }

  function nomeDoMes(mes) {
    return MESES_LONGOS[Number(mes.slice(5, 7)) - 1];
  }

  function mesLongo(mes) {
    return nomeDoMes(mes) + ' de ' + mes.slice(0, 4);
  }

  function dinheiro(n) {
    return formatoDinheiro.format(n).replace(/\u00a0/g, ' '); // "R$ 1.500,00"
  }

  function numero(n, casasMinimas) {
    return n.toLocaleString('pt-BR', { minimumFractionDigits: casasMinimas || 0, maximumFractionDigits: 2 });
  }

  function kg(n) {
    return numero(n) + ' kg';
  }

  function esc(texto) {
    return String(texto).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function porcento(feito, alvo) {
    if (!alvo || feito <= 0) return 0;
    return Math.min(100, Math.round((feito / alvo) * 100));
  }

  function nomeDaSaude(id) {
    const s = L.SAUDES.filter(function (x) { return x.id === id; })[0];
    return s ? s.nome : '';
  }

  // Junta itens por saúde, na ordem das 5 saúdes.
  function porSaude(lista, pegaSaude) {
    return L.SAUDES.map(function (saude) {
      return {
        saude: saude,
        itens: lista.filter(function (x) {
          return (pegaSaude ? pegaSaude(x) : x.saude) === saude.id;
        }),
      };
    }).filter(function (grupo) {
      return grupo.itens.length > 0;
    });
  }

  function tituloSaude(saude) {
    return '<h3 class="saude s-' + saude.id + '">' + esc(saude.nome) + '</h3>';
  }

  const SETA_ESQ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
  const SETA_DIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>';
  const SETA_BAIXO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>';

  function cabecalho(sobre, titulo, setas) {
    return '<header class="topo">' +
      '<div class="topo-texto"><p class="sobre">' + esc(sobre) + '</p><h1>' + esc(titulo) + '</h1></div>' +
      (setas ? '' +
        '<button type="button" class="seta" ' + setas.atributo + '="-1" aria-label="' + setas.antes + '">' + SETA_ESQ + '</button>' +
        '<button type="button" class="seta" ' + setas.atributo + '="1" aria-label="' + setas.depois + '"' + (setas.fim ? ' disabled' : '') + '>' + SETA_DIR + '</button>'
        : '') +
      '</header>' + avisos();
  }

  function avisos() {
    let html = '';
    if (L.hojeEhFixo()) {
      html += '<p class="teste">Modo de teste: fingindo que hoje é ' + esc(diaLongo(L.hoje())) + ' de ' + L.hoje().slice(0, 4) + '.</p>';
    }
    if (erroAoSalvar) {
      html += '<div class="cartao aviso"><p>Não consegui guardar a última alteração neste aparelho. Verifique se há espaço livre.</p></div>';
    }
    return html;
  }

  // Um campo para digitar número (dinheiro ou peso).
  function campoNumero(c) {
    const emReais = c.unidade === 'R$' || c.emReais;
    const valor = c.valor === null || c.valor === undefined ? '' : (emReais ? numero(c.valor, 2) : numero(c.valor));
    return '<label class="' + (c.classe || 'cartao campo') + '">' +
      (c.rotulo ? '<span class="nome">' + esc(c.rotulo) + '</span>' : '') +
      '<span class="entrada">' +
        (c.unidade === 'R$' ? '<span class="un">R$</span>' : '') +
        '<input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" ' + c.atributos +
        ' value="' + esc(valor) + '" placeholder="' + esc(c.exemplo || (c.unidade === 'R$' ? '0,00' : '0,0')) + '"' +
        (c.descricao ? ' aria-label="' + esc(c.descricao) + '"' : '') + '>' +
        (c.unidade === 'kg' ? '<span class="un">kg</span>' : '') +
      '</span>' +
      (c.dica ? '<span class="dica">' + c.dica + '</span>' : '') +
      '</label>';
  }

  // ---------- Tela Hoje ----------

  function itemMeta(meta, dia, extra) {
    const marcada = L.marcada(estado, dia, meta.id);
    return '<button type="button" class="item s-' + esc(meta.saude) + '" data-marcar="' + esc(meta.id) + '" aria-pressed="' + marcada + '">' +
      '<span class="caixa">' + CHECK + '</span>' +
      '<span class="rotulo"><span class="nome">' + esc(meta.nome) + '</span>' +
      (extra ? '<span class="extra">' + esc(extra) + '</span>' : '') +
      '</span></button>';
  }

  function gruposDeMetas(lista, dia, extraDe) {
    return porSaude(lista).map(function (grupo) {
      return tituloSaude(grupo.saude) +
        grupo.itens.map(function (meta) {
          return itemMeta(meta, dia, extraDe(meta));
        }).join('');
    }).join('');
  }

  // Lembrete mensal de backup e aviso de sugestões. Só aparecem no dia de hoje.
  function lembretesDeHoje() {
    let html = '';
    if (dadosIlegiveis) {
      html += '<div class="cartao lembrete"><p><strong>Não consegui ler os registros deste aparelho</strong>' +
        'Por isso o app abriu vazio. O que havia ficou guardado à parte, sem ser apagado. ' +
        'Se você tem um arquivo de backup, importe em Ajustes.</p>' +
        '<div class="botoes"><button type="button" class="botao sec" data-entendi-ilegivel>Entendi</button></div></div>';
    }
    const lembrete = L.lembreteDeBackup(estado);
    if (lembrete) {
      html += '<div class="cartao lembrete"><p><strong>Backup do mês</strong>' +
        (lembrete.ultimo
          ? 'O último backup foi ' + haQuantosDias(lembrete.dias) + '.'
          : 'Você ainda não fez nenhum backup.') +
        ' Leva alguns segundos e protege seus registros.</p>' +
        '<div class="botoes">' +
          '<button type="button" class="botao" data-exportar>Fazer backup agora</button>' +
          '<button type="button" class="botao sec" data-adiar-backup>Agora não</button>' +
        '</div></div>';
    }
    const sugestoes = L.sugestoes(estado).length;
    if (sugestoes) {
      html += '<div class="cartao aviso"><p>' +
        (sugestoes === 1 ? 'Há 1 sugestão de ajuste de alvo.' : 'Há ' + sugestoes + ' sugestões de ajuste de alvo.') +
        '</p><button type="button" class="botao sec" data-ver-sugestoes>Ver</button></div>';
    }
    return html;
  }

  function telaHoje() {
    const hoje = L.hoje();
    const dia = ui.dia;
    const ehHoje = dia === hoje;
    const semanaDoDia = L.inicioSemana(dia);
    const naSemanaAtual = semanaDoDia === L.inicioSemana(hoje);
    const metas = L.metasDoDia(estado, dia);
    const progresso = L.progressoDia(estado, dia);
    const numeroDia = L.diaSemana(dia);

    const tira = L.diasDaSemana(dia).map(function (c) {
      const p = L.progressoDia(estado, c);
      const futuro = c > hoje;
      return '<button type="button" class="dia' + (c === hoje ? ' eh-hoje' : '') + '" data-dia="' + c + '"' +
        ' aria-pressed="' + (c === dia) + '"' + (futuro ? ' disabled' : '') +
        ' aria-label="' + esc(diaLongo(c)) + '">' +
        '<span class="letra">' + LETRAS[L.diaSemana(c)] + '</span>' +
        '<span class="numero">' + L.data(c).getDate() + '</span>' +
        '<span class="mini"><i style="width:' + (futuro ? 0 : porcento(p.feito, p.total)) + '%"></i></span>' +
        '</button>';
    }).join('');

    const diarias = gruposDeMetas(metas.diarias, dia, function (meta) {
      return meta.horario && meta.horario[numeroDia] ? 'às ' + meta.horario[numeroDia] : '';
    });

    const semanais = gruposDeMetas(metas.semanais, dia, function (meta) {
      const feito = L.feitosNaSemana(estado, meta.id, semanaDoDia);
      const alvo = L.alvoNaSemana(meta, semanaDoDia);
      return feito + ' de ' + alvo + ' nesta semana' + (feito >= alvo ? ' · alvo alcançado' : '');
    });

    return cabecalho(ehHoje ? 'Hoje' : 'Corrigindo outro dia', diaLongo(dia), {
      atributo: 'data-mover-dia', antes: 'Semana anterior', depois: 'Semana seguinte', fim: naSemanaAtual,
    }) +
      '<div class="tira">' + tira + '</div>' +
      (ehHoje ? lembretesDeHoje() :
        '<div class="cartao aviso"><p>O que você marcar aqui vale para ' + esc(diaLongo(dia)) + '.</p>' +
        '<button type="button" class="botao" data-voltar-hoje>Voltar para hoje</button></div>') +
      '<div class="cartao placar">' +
        '<span class="conta"><b>' + progresso.feito + '</b> de ' + progresso.total + ' do dia</span>' +
        '<div class="barra"><i style="width:' + porcento(progresso.feito, progresso.total) + '%"></i></div>' +
      '</div>' +
      (diarias ? '<h2>Metas do dia</h2>' + diarias : '') +
      (semanais ? '<h2>Metas da semana</h2><p class="dica">Toque no dia em que aconteceu.</p>' + semanais : '');
  }

  // ---------- Tela Semana ----------

  // Ex.: "anterior 3 · ▼ −1". A explicação fica uma vez só, no alto da tela.
  function textoComparacao(feito, anterior) {
    if (anterior === null) return '';
    const diferenca = feito - anterior;
    let sinal = '= igual';
    if (diferenca > 0) sinal = '▲ +' + diferenca;
    if (diferenca < 0) sinal = '▼ −' + Math.abs(diferenca);
    return 'anterior ' + anterior + ' · <b>' + sinal + '</b>';
  }

  function linhaSemana(linha) {
    const bolinhas = linha.dias.map(function (d) {
      let classe = 'bolinha';
      if (d.feito) classe += ' feito';
      else if (!d.vale) classe += ' fora';
      else if (d.futuro) classe += ' futuro';
      return '<span class="' + classe + '">' + (d.vale || d.feito ? LETRAS[L.diaSemana(d.chave)] : '·') + '</span>';
    }).join('');

    const feitosTexto = linha.dias.filter(function (d) { return d.feito; }).map(function (d) {
      return DIAS_CURTOS[L.diaSemana(d.chave)];
    }).join(', ');

    return '<div class="cartao s-' + esc(linha.meta.saude) + '">' +
      '<div class="linha-topo"><span class="nome">' + esc(linha.meta.nome) + '</span>' +
      '<span class="conta"><b>' + linha.feito + '</b> de ' + linha.alvo + (linha.noAlvo ? ' <span class="ok">✓</span>' : '') + '</span></div>' +
      '<div class="barra"><i style="width:' + porcento(linha.feito, linha.alvo) + '%"></i></div>' +
      '<div class="linha-base">' +
        '<span class="bolinhas" role="img" aria-label="Dias feitos: ' + (feitosTexto || 'nenhum') + '">' + bolinhas + '</span>' +
        '<span class="comp">' + textoComparacao(linha.feito, linha.anterior) + '</span>' +
      '</div></div>';
  }

  function telaSemana() {
    const resumo = L.resumoSemana(estado, ui.semana);
    const semanaAtual = L.inicioSemana(L.hoje());
    let sobre = 'Semana';
    if (resumo.inicio === semanaAtual) sobre = 'Esta semana';
    else if (resumo.inicio === L.somaDias(semanaAtual, -7)) sobre = 'Semana passada';

    let situacao = '';
    if (resumo.emAndamento) {
      situacao = resumo.diasRestantes === 0 ? 'Hoje é o último dia desta semana.'
        : resumo.diasRestantes === 1 ? 'Ainda falta 1 dia nesta semana.'
        : 'Ainda faltam ' + resumo.diasRestantes + ' dias nesta semana.';
    }

    let comparando = 'Ainda não há semana anterior para comparar.';
    if (resumo.temAnterior) {
      comparando = resumo.emAndamento && resumo.diasComparados < 7
        ? 'As setas comparam com a semana anterior até ' + DIAS_CURTOS[resumo.diasComparados] + '.'
        : 'As setas comparam com a semana anterior inteira.';
    }

    const treinos = resumo.treinos ? '' +
      '<div class="cartao s-fisica">' +
        '<div class="linha-topo"><span class="nome">Treinos somados<span class="sub">manhã + 11h30</span></span>' +
        '<span class="conta"><b>' + resumo.treinos.feito + '</b> de ' + resumo.treinos.alvo +
        (resumo.treinos.feito >= resumo.treinos.alvo ? ' <span class="ok">✓</span>' : '') + '</span></div>' +
        '<div class="barra"><i style="width:' + porcento(resumo.treinos.feito, resumo.treinos.alvo) + '%"></i></div>' +
        '<div class="linha-base"><span></span><span class="comp">' + textoComparacao(resumo.treinos.feito, resumo.treinos.anterior) + '</span></div>' +
      '</div>' : '';

    // O cartão "Treinos somados" entra logo depois do último treino da lista.
    const idsTreino = resumo.linhas.filter(function (l) { return l.meta.treino; }).map(function (l) { return l.meta.id; });
    const ultimoTreino = idsTreino[idsTreino.length - 1];

    const lista = porSaude(resumo.linhas, function (linha) { return linha.meta.saude; }).map(function (grupo) {
      return tituloSaude(grupo.saude) +
        grupo.itens.map(function (linha) {
          return linhaSemana(linha) + (linha.meta.id === ultimoTreino ? treinos : '');
        }).join('');
    }).join('');

    return cabecalho(sobre, diaCurto(resumo.inicio) + ' – ' + diaCurto(resumo.fim), {
      atributo: 'data-mover-semana', antes: 'Semana anterior', depois: 'Semana seguinte', fim: resumo.inicio >= semanaAtual,
    }) +
      '<div class="cartao resumo">' +
        '<p class="grande"><b>' + resumo.noAlvo + '</b> de ' + resumo.linhas.length + ' metas no alvo</p>' +
        (situacao ? '<p class="pequeno">' + situacao + '</p>' : '') +
        '<p class="pequeno">' + comparando + '</p>' +
      '</div>' +
      (resumo.emAndamento ? cartoesDeSugestao() : '') +
      lista;
  }

  // Sugestões de alvo menor, depois de duas semanas seguidas abaixo do alvo.
  function cartoesDeSugestao() {
    const sugestoes = L.sugestoes(estado);
    if (!sugestoes.length) return '';
    return '<h2 id="sugestoes">Sugestões</h2>' +
      '<p class="dica">São só ideias. O alvo pode subir de novo quando você quiser.</p>' +
      sugestoes.map(function (s) {
        return '<div class="cartao sugestao s-' + esc(s.meta.saude) + '">' +
          '<p><strong>' + esc(s.meta.nome) + '</strong>' +
          'Nas duas últimas semanas ficou em ' + s.feitos[0] + ' e ' + s.feitos[1] + ' de ' + s.alvo + '. ' +
          'Se o alvo estiver alto para este momento, pode ser ' + s.sugerido + ' por semana por enquanto.</p>' +
          '<div class="botoes">' +
            '<button type="button" class="botao" data-aceitar-sugestao="' + esc(s.meta.id) + '" data-novo="' + s.sugerido + '">Mudar para ' + s.sugerido + '</button>' +
            '<button type="button" class="botao sec" data-manter-alvo="' + esc(s.meta.id) + '">Manter ' + s.alvo + '</button>' +
          '</div></div>';
      }).join('');
  }

  // ---------- Resumo de domingo ----------

  function telaResumoDeDomingo() {
    const resumo = L.resumoSemana(estado, L.hoje());
    const alcance = L.aoAlcanceHoje(estado);
    const sugestoes = L.sugestoes(estado).length;

    const grupos = porSaude(resumo.linhas, function (l) { return l.meta.saude; }).map(function (grupo) {
      let linhas = grupo.itens.map(function (l) {
        return '<div class="resumo-linha"><span class="nome">' + esc(l.meta.nome) + '</span>' +
          '<span class="conta"><b>' + l.feito + '</b> de ' + l.alvo + (l.noAlvo ? ' <span class="ok">✓</span>' : '') + '</span></div>';
      }).join('');
      if (grupo.saude.id === 'fisica' && resumo.treinos) {
        linhas += '<div class="resumo-linha"><span class="nome">Treinos somados</span>' +
          '<span class="conta"><b>' + resumo.treinos.feito + '</b> de ' + resumo.treinos.alvo +
          (resumo.treinos.feito >= resumo.treinos.alvo ? ' <span class="ok">✓</span>' : '') + '</span></div>';
      }
      return tituloSaude(grupo.saude) + '<div class="cartao s-' + grupo.saude.id + '">' + linhas + '</div>';
    }).join('');

    return '<div class="folha" role="dialog" aria-modal="true" aria-labelledby="titulo-resumo">' +
      '<header class="topo"><div class="topo-texto"><p class="sobre">Resumo da semana</p>' +
      '<h1 id="titulo-resumo" tabindex="-1">' + diaCurto(resumo.inicio) + ' – ' + diaCurto(resumo.fim) + '</h1></div></header>' +
      '<div class="cartao resumo">' +
        '<p class="grande"><b>' + resumo.noAlvo + '</b> de ' + resumo.linhas.length + ' metas no alvo</p>' +
        '<p class="pequeno">Hoje ainda conta: o que você marcar entra nesta semana.</p>' +
        (alcance.length ? '<p class="pequeno">Falta só 1 para o alvo em: ' +
          esc(alcance.map(function (l) { return l.meta.nome; }).join(', ')) + '.</p>' : '') +
        (sugestoes ? '<p class="pequeno">' + (sugestoes === 1 ? 'Há 1 sugestão' : 'Há ' + sugestoes + ' sugestões') +
          ' de ajuste de alvo na tela Semana.</p>' : '') +
      '</div>' +
      grupos +
      '<div class="folha-botoes">' +
        '<button type="button" class="botao" data-fechar-resumo="hoje">Marcar o dia de hoje</button>' +
        '<button type="button" class="botao sec" data-fechar-resumo="semana">Ver a semana completa</button>' +
      '</div></div>';
  }

  // ---------- Tela Mês ----------

  function telaMes() {
    const r = L.resumoMes(estado, ui.mes);
    const mesAtual = L.mesDe(L.hoje());
    const n = r.numeros;
    const itens = [];

    // Metas contadas (livro, dia do casal...): botões de menos e mais.
    r.contagens.forEach(function (c) {
      itens.push({
        saude: c.meta.saude,
        html: '<div class="cartao linha-conta s-' + esc(c.meta.saude) + '">' +
          '<div class="rotulo"><span class="nome">' + esc(c.meta.nome) + '</span>' +
          '<span class="extra">' + c.feito + ' de ' + c.alvo + ' neste mês' + (c.noAlvo ? ' <span class="ok">✓</span>' : '') + '</span></div>' +
          '<div class="passo">' +
            '<button type="button" data-contar="' + esc(c.meta.id) + '" data-delta="-1" aria-label="Tirar um de ' + esc(c.meta.nome) + '"' + (c.feito ? '' : ' disabled') + '>−</button>' +
            '<b>' + c.feito + '</b>' +
            '<button type="button" data-contar="' + esc(c.meta.id) + '" data-delta="1" aria-label="Somar um em ' + esc(c.meta.nome) + '">+</button>' +
          '</div></div>',
      });
    });

    // Valor guardado no mês
    let dicaGuardado = 'Sem meta para este mês. Você define em Ajustes.';
    if (r.metas.guardar !== null) {
      dicaGuardado = 'Meta do mês: ' + dinheiro(r.metas.guardar);
      if (n.guardado !== null) {
        dicaGuardado += n.guardado >= r.metas.guardar ? ' · alcançada ✓' : ' · faltam ' + dinheiro(r.metas.guardar - n.guardado);
      }
    }
    itens.push({ saude: 'financeira', html: campoNumero({
      classe: 'cartao campo s-financeira', rotulo: 'Valor guardado no mês', unidade: 'R$',
      atributos: 'data-numero-mes="guardado"', valor: n.guardado, dica: esc(dicaGuardado),
    }) });

    // Saldo da reserva
    let dicaReserva = '';
    if (r.anterior.reserva) {
      dicaReserva = 'Registro anterior: ' + dinheiro(r.anterior.reserva.valor) + ' (' + nomeDoMes(r.anterior.reserva.mes) + ')';
      if (n.reserva !== null) {
        const d = n.reserva - r.anterior.reserva.valor;
        dicaReserva += d > 0 ? ' · subiu ' + dinheiro(d) : d < 0 ? ' · baixou ' + dinheiro(-d) : ' · igual';
      }
    }
    itens.push({ saude: 'financeira', html: campoNumero({
      classe: 'cartao campo s-financeira', rotulo: 'Saldo da reserva', unidade: 'R$',
      atributos: 'data-numero-mes="reserva"', valor: n.reserva, dica: esc(dicaReserva),
    }) });

    // Dívida do cartão
    let dicaDivida = '';
    let referencia = null;
    if (r.anterior.divida) {
      referencia = r.anterior.divida.valor;
      dicaDivida = 'Registro anterior: ' + dinheiro(referencia) + ' (' + nomeDoMes(r.anterior.divida.mes) + ')';
    } else if (estado.ajustes.dividaInicial !== null) {
      referencia = estado.ajustes.dividaInicial;
      dicaDivida = 'No início: ' + dinheiro(referencia);
    }
    if (referencia !== null && n.divida !== null) {
      const d = referencia - n.divida;
      dicaDivida += d > 0 ? ' · baixou ' + dinheiro(d) : d < 0 ? ' · subiu ' + dinheiro(-d) : ' · igual';
    }
    itens.push({ saude: 'financeira', html: campoNumero({
      classe: 'cartao campo s-financeira', rotulo: 'Dívida do cartão: quanto falta pagar', unidade: 'R$',
      atributos: 'data-numero-mes="divida"', valor: n.divida, dica: esc(dicaDivida),
    }) });

    // Peso do mês
    const partes = [];
    if (r.metas.peso !== null) {
      let textoMeta = 'Meta do mês: ' + kg(r.metas.peso);
      if (n.peso !== null) {
        textoMeta += n.peso <= r.metas.peso ? ' (alcançada ✓)' : ' (faltam ' + kg(Math.round((n.peso - r.metas.peso) * 100) / 100) + ')';
      }
      partes.push(textoMeta);
    }
    let pesoAnterior = null;
    if (r.anterior.peso) {
      pesoAnterior = r.anterior.peso.valor;
      partes.push('Registro anterior: ' + kg(pesoAnterior) + ' (' + nomeDoMes(r.anterior.peso.mes) + ')');
    } else if (estado.ajustes.pesoInicial !== null) {
      pesoAnterior = estado.ajustes.pesoInicial;
      partes.push('Peso inicial: ' + kg(pesoAnterior));
    } else {
      partes.push('Informe o peso inicial em Ajustes para ver a meta do mês.');
    }
    if (pesoAnterior !== null && n.peso !== null) {
      const d = Math.round((pesoAnterior - n.peso) * 100) / 100;
      partes.push(d > 0 ? kg(d) + ' a menos' : d < 0 ? kg(-d) + ' a mais' : 'igual ao anterior');
    }
    itens.push({ saude: 'fisica', html: campoNumero({
      classe: 'cartao campo s-fisica', rotulo: 'Peso do mês', unidade: 'kg',
      atributos: 'data-numero-mes="peso"', valor: n.peso, dica: esc(partes.join(' · ')),
    }) });

    const lista = porSaude(itens).map(function (grupo) {
      return tituloSaude(grupo.saude) + grupo.itens.map(function (i) { return i.html; }).join('');
    }).join('');

    return cabecalho(ui.mes === mesAtual ? 'Este mês' : 'Mês', mesLongo(ui.mes), {
      atributo: 'data-mover-mes', antes: 'Mês anterior', depois: 'Mês seguinte', fim: ui.mes >= mesAtual,
    }) +
      (ui.mes === mesAtual ? '' :
        '<div class="cartao aviso"><p>O que você registrar aqui vale para ' + esc(mesLongo(ui.mes)) + '.</p>' +
        '<button type="button" class="botao" data-voltar-mes>Voltar para este mês</button></div>') +
      lista;
  }

  // ---------- Tela Ano ----------

  function contaAnual(feitoTexto, alvoTexto, noAlvo) {
    return '<span class="conta"><b>' + feitoTexto + '</b>' + (alvoTexto ? ' de ' + alvoTexto : '') +
      (noAlvo ? ' <span class="ok">✓</span>' : '') + '</span>';
  }

  function linhaAno(l, anoAberto) {
    const classe = 'cartao s-' + esc(l.meta.saude);
    const nome = '<span class="nome">' + esc(l.meta.nome) + '</span>';

    if (l.tipo === 'peso') {
      const textos = [];
      if (l.inicial === null) textos.push('Informe o peso inicial em Ajustes.');
      else if (!l.atual) textos.push('Peso inicial: ' + kg(l.inicial) + '. Ainda sem peso registrado neste ano.');
      else {
        textos.push('Peso inicial: ' + kg(l.inicial) + ' · último registro: ' + kg(l.atual.valor) + ' (' + nomeDoMes(l.atual.mes) + ')');
        textos.push('No ritmo de ' + kg(l.porMes) + ' por mês, o plano até ' + nomeDoMes(l.atual.mes) + ' é perder ' + kg(l.esperado) + '.');
      }
      return '<div class="' + classe + '">' +
        '<div class="linha-topo">' + nome + contaAnual(numero(l.perdido === null ? 0 : l.perdido), kg(l.alvo), l.noAlvo) + '</div>' +
        '<div class="barra"><i style="width:' + porcento(l.feito, l.alvo) + '%"></i></div>' +
        textos.map(function (t) { return '<p class="pequeno">' + esc(t) + '</p>'; }).join('') +
        '</div>';
    }

    const topo = '<div class="linha-topo">' + nome + contaAnual(l.feito, l.alvo > 0 ? l.alvo : '', l.noAlvo) + '</div>' +
      (l.alvo > 0 ? '<div class="barra"><i style="width:' + porcento(l.feito, l.alvo) + '%"></i></div>' : '');

    if (l.tipo === 'soma') {
      return '<div class="' + classe + '">' + topo +
        '<p class="pequeno">Soma o que você marca em “' + esc(l.origem.nome) + '” na tela Mês.</p></div>';
    }

    // Contador: cada toque registra a data de hoje.
    const datas = l.datas.length ? 'Registros: ' + l.datas.map(diaCurto).join(', ') + '.' : 'Nenhum registro neste ano.';
    return '<div class="' + classe + '">' + topo +
      '<p class="pequeno">' + esc(datas) + '</p>' +
      '<div class="botoes">' +
        '<button type="button" class="botao" data-registrar="' + esc(l.meta.id) + '"' + (anoAberto ? '' : ' disabled') + '>+ Registrar hoje</button>' +
        '<button type="button" class="botao sec" data-desfazer="' + esc(l.meta.id) + '"' + (l.datas.length ? '' : ' disabled') + '>Desfazer o último</button>' +
      '</div></div>';
  }

  function cartoesFinanceiros(f) {
    let guardado = '<div class="cartao s-financeira"><div class="linha-topo"><span class="nome">Guardado no ano</span>' +
      '<span class="conta"><b>' + dinheiro(f.guardado) + '</b></span></div>';
    if (f.metaGuardar !== null) {
      guardado += '<div class="barra"><i style="width:' + porcento(f.guardado, f.metaGuardar) + '%"></i></div>' +
        '<p class="pequeno">Soma das metas dos meses: ' + dinheiro(f.metaGuardar) + '.</p>';
    } else {
      guardado += '<p class="pequeno">Você pode definir a meta de cada mês em Ajustes.</p>';
    }
    guardado += '</div>';

    const reserva = '<div class="cartao s-financeira"><div class="linha-topo"><span class="nome">Saldo da reserva</span>' +
      '<span class="conta"><b>' + (f.reserva ? dinheiro(f.reserva.valor) : '—') + '</b></span></div>' +
      '<p class="pequeno">' + (f.reserva ? 'Último registro: ' + nomeDoMes(f.reserva.mes) + '.' : 'Ainda sem registro neste ano.') + '</p></div>';

    let divida = '<div class="cartao s-financeira"><div class="linha-topo"><span class="nome">Dívida do cartão<span class="sub">quanto falta pagar</span></span>' +
      '<span class="conta"><b>' + (f.divida ? dinheiro(f.divida.valor) : '—') + '</b></span></div>';
    if (f.divida && f.dividaInicial !== null && f.dividaInicial > 0) {
      const pago = f.dividaInicial - f.divida.valor;
      divida += '<div class="barra"><i style="width:' + porcento(pago, f.dividaInicial) + '%"></i></div>' +
        '<p class="pequeno">No início: ' + dinheiro(f.dividaInicial) +
        (pago > 0 ? ' · já baixou ' + dinheiro(pago) : pago < 0 ? ' · subiu ' + dinheiro(-pago) : '') +
        ' (registro de ' + nomeDoMes(f.divida.mes) + ').</p>';
    } else {
      divida += '<p class="pequeno">' + (f.divida ? 'Último registro: ' + nomeDoMes(f.divida.mes) + '.' : 'Ainda sem registro neste ano.') + '</p>';
    }
    divida += '</div>';

    return [guardado, reserva, divida];
  }

  function telaAno() {
    const r = L.resumoAno(estado, ui.ano);
    const anoDeHoje = L.anoDe(L.hoje());
    const anoAberto = ui.ano === anoDeHoje;

    const itens = r.linhas.map(function (l) {
      return { saude: l.meta.saude, html: linhaAno(l, anoAberto) };
    });
    cartoesFinanceiros(r.financeiro).forEach(function (html) {
      itens.push({ saude: 'financeira', html: html });
    });

    const lista = porSaude(itens).map(function (grupo) {
      return tituloSaude(grupo.saude) + grupo.itens.map(function (i) { return i.html; }).join('');
    }).join('');

    let aviso = '';
    if (anoDeHoje < ui.ano) {
      aviso = '<div class="cartao aviso"><p>' + ui.ano + ' começa em 1º de janeiro. Os registros do ano abrem nesse dia.</p></div>';
    } else if (!anoAberto) {
      aviso = '<div class="cartao aviso"><p>Este ano já terminou. Dá para consultar e desfazer registros, mas não criar novos.</p></div>';
    }

    return cabecalho('Ano', String(ui.ano), {
      atributo: 'data-mover-ano', antes: 'Ano anterior', depois: 'Ano seguinte', fim: ui.ano >= anoPadrao(),
    }) + aviso + lista;
  }

  // ---------- Tela Ajustes ----------

  function textoDoAlvo(meta) {
    if (meta.especial === 'peso') return meta.alvo + ' kg no ano';
    if (meta.tipo === 'diaria' || meta.tipo === 'semanal') return meta.alvo + ' por semana';
    if (meta.tipo === 'mensal') return meta.alvo + ' por mês';
    return meta.alvo > 0 ? meta.alvo + ' no ano' : 'sem alvo, só contar';
  }

  function editorDaMeta(meta) {
    const lim = L.limitesDoAlvo(meta);
    let html = '<div class="cartao editor s-' + esc(meta.saude) + '">';

    html += '<label class="campo"><span class="rotulo-campo">Nome</span>' +
      '<span class="entrada"><input type="text" class="texto" data-meta-nome="' + esc(meta.id) + '" value="' + esc(meta.nome) + '" maxlength="60" autocomplete="off" enterkeyhint="done"></span></label>';

    html += '<label class="campo"><span class="rotulo-campo">Saúde</span>' +
      '<span class="entrada"><select data-meta-saude="' + esc(meta.id) + '">' +
      L.SAUDES.map(function (s) {
        return '<option value="' + s.id + '"' + (s.id === meta.saude ? ' selected' : '') + '>' + esc(s.nome) + '</option>';
      }).join('') + '</select></span></label>';

    html += '<div class="campo"><span class="rotulo-campo">Alvo</span>' +
      '<div class="linha-alvo"><span class="alvo-texto">' + esc(textoDoAlvo(meta)) + '</span>' +
      '<div class="passo">' +
        '<button type="button" data-alvo="' + esc(meta.id) + '" data-delta="-1" aria-label="Diminuir o alvo"' + (meta.alvo <= lim.min ? ' disabled' : '') + '>−</button>' +
        '<b>' + meta.alvo + '</b>' +
        '<button type="button" data-alvo="' + esc(meta.id) + '" data-delta="1" aria-label="Aumentar o alvo"' + (meta.alvo >= lim.max ? ' disabled' : '') + '>+</button>' +
      '</div></div>' +
      (meta.tipo === 'anual' || meta.tipo === 'mensal' ? '' : '<span class="dica">A mudança vale a partir desta semana.</span>') +
      '</div>';

    if (meta.tipo === 'diaria') {
      html += '<div class="campo"><span class="rotulo-campo">Dias em que aparece</span><div class="chips">' +
        [1, 2, 3, 4, 5, 6, 7].map(function (n) {
          const ligado = meta.dias.indexOf(n) !== -1;
          return '<button type="button" class="chip" data-meta-dia="' + esc(meta.id) + '" data-numero="' + n + '" aria-pressed="' + ligado + '" aria-label="' + DIAS_CURTOS[n] + '">' + LETRAS[n] + '</button>';
        }).join('') + '</div></div>';
    }

    html += '<div class="botoes">' +
      '<button type="button" class="botao sec" data-pausar="' + esc(meta.id) + '">' + (meta.pausada ? 'Retomar meta' : 'Pausar meta') + '</button>' +
      '<button type="button" class="botao perigo" data-apagar="' + esc(meta.id) + '">' +
        (ui.apagando === meta.id ? 'Toque de novo para apagar' : 'Apagar meta') + '</button>' +
      '</div>' +
      '<p class="dica">' + (meta.pausada
        ? 'Pausada: não aparece nas telas nem conta. O que já foi marcado fica guardado.'
        : 'Pausar esconde a meta sem perder o que já foi marcado. Apagar remove a meta e as marcações dela.') + '</p>';

    return html + '</div>';
  }

  function formularioNovaMeta() {
    if (!ui.criando) {
      return '<button type="button" class="botao largo" data-abrir-criar>+ Criar meta</button>';
    }
    return '<div class="cartao editor">' +
      '<label class="campo"><span class="rotulo-campo">Nome da nova meta</span>' +
      '<span class="entrada"><input type="text" class="texto" data-nova="nome" value="' + esc(ui.nova.nome) + '" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Ex.: Caminhar com a família"></span></label>' +
      '<label class="campo"><span class="rotulo-campo">Frequência</span><span class="entrada"><select data-nova="tipo">' +
      L.TIPOS.map(function (t) {
        return '<option value="' + t.id + '"' + (t.id === ui.nova.tipo ? ' selected' : '') + '>' + t.singular + '</option>';
      }).join('') + '</select></span></label>' +
      '<label class="campo"><span class="rotulo-campo">Saúde</span><span class="entrada"><select data-nova="saude">' +
      L.SAUDES.map(function (s) {
        return '<option value="' + s.id + '"' + (s.id === ui.nova.saude ? ' selected' : '') + '>' + esc(s.nome) + '</option>';
      }).join('') + '</select></span></label>' +
      '<div class="botoes">' +
        '<button type="button" class="botao" data-criar>Criar</button>' +
        '<button type="button" class="botao sec" data-cancelar-criar>Cancelar</button>' +
      '</div></div>';
  }

  function telaAjustes() {
    let html = cabecalho('Metas 2027', 'Ajustes');

    // Metas, por frequência
    html += '<h2>Metas</h2><p class="dica">Toque numa meta para mudar o alvo, pausar ou apagar.</p>';
    L.TIPOS.forEach(function (tipo) {
      const metas = L.metasDoTipo(estado, tipo.id);
      if (!metas.length) return;
      html += '<h3 class="grupo">' + tipo.nome + '</h3>';
      metas.forEach(function (meta) {
        const aberta = ui.editando === meta.id;
        html += '<button type="button" class="meta-linha s-' + esc(meta.saude) + (meta.pausada ? ' pausada' : '') + '" data-editar="' + esc(meta.id) + '" aria-expanded="' + aberta + '">' +
          '<span class="ponto"></span>' +
          '<span class="rotulo"><span class="nome">' + esc(meta.nome) + '</span>' +
          '<span class="extra">' + esc(nomeDaSaude(meta.saude)) + ' · ' + esc(textoDoAlvo(meta)) + (meta.pausada ? ' · pausada' : '') + '</span></span>' +
          '<span class="abre">' + SETA_BAIXO + '</span></button>';
        if (aberta) html += editorDaMeta(meta);
      });
    });
    html += formularioNovaMeta();

    // Peso
    const metaPeso = L.metaDePeso(estado);
    html += '<h2>Peso</h2>';
    html += campoNumero({
      rotulo: 'Peso inicial', unidade: 'kg', atributos: 'data-ajuste="pesoInicial"', valor: estado.ajustes.pesoInicial,
      dica: 'É o ponto de partida do ano. O peso de cada mês você registra na tela Mês.',
    });
    if (metaPeso) {
      html += campoNumero({
        rotulo: 'Quanto quero perder no ano', unidade: 'kg', atributos: 'data-perda', valor: metaPeso.alvo,
        dica: 'Dá uma média de ' + kg(Math.round((metaPeso.alvo / 12) * 100) / 100) + ' por mês.',
      });
    }

    // Dinheiro
    html += '<h2>Dinheiro</h2>';
    html += campoNumero({
      rotulo: 'Dívida do cartão no início', unidade: 'R$', atributos: 'data-ajuste="dividaInicial"', valor: estado.ajustes.dividaInicial,
      dica: 'Serve para mostrar quanto já baixou. O que falta pagar você registra todo mês na tela Mês.',
    });

    // Metas de cada mês
    const ano = anoPadrao();
    html += '<h2>Metas de cada mês de ' + ano + '</h2>' +
      '<p class="dica">Quanto guardar em cada mês e o peso a alcançar. O peso é calculado sozinho pelo ritmo do ano; digite só se quiser outro valor.</p>' +
      '<div class="cartao tabela">' +
      '<div class="tabela-linha titulo"><span></span><span>Guardar (R$)</span><span>Peso (kg)</span></div>';
    L.mesesDoAno(ano).forEach(function (mes, i) {
      const m = L.metaDoMes(estado, mes);
      html += '<div class="tabela-linha"><span class="tabela-mes">' + MESES[i] + '</span>' +
        campoNumero({
          classe: 'campo-mini', unidade: '', emReais: true, atributos: 'data-meta-mes="' + mes + '" data-qual="guardar"', valor: m.guardar,
          exemplo: '0,00', descricao: 'Guardar em ' + MESES_LONGOS[i],
        }) +
        campoNumero({
          classe: 'campo-mini', unidade: '', atributos: 'data-meta-mes="' + mes + '" data-qual="peso"', valor: m.pesoDigitado ? m.peso : null,
          exemplo: m.pesoAutomatico !== null ? numero(m.pesoAutomatico) : '—', descricao: 'Peso em ' + MESES_LONGOS[i],
        }) +
        '</div>';
    });
    html += '</div>' +
      '<button type="button" class="botao sec largo" data-repetir-janeiro>Repetir o valor de janeiro nos outros meses</button>';

    return html + areaDeBackup() + areaDoApp();
  }

  // ---------- Este app: instalação e uso sem internet ----------

  const VERSAO_DO_APP = '3'; // ao publicar uma versão nova, troque aqui e em sw.js

  function instalado() {
    return navigator.standalone === true ||
      !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  function areaDoApp() {
    let semInternet;
    if (!('serviceWorker' in navigator)) semInternet = 'Este navegador não permite abrir o app sem internet.';
    else if (navigator.serviceWorker.controller) semInternet = 'Pronto para abrir sem internet.';
    else semInternet = 'O modo sem internet ainda está sendo preparado. Abra o app mais uma vez com internet.';

    return '<h2>Este app</h2><div class="cartao">' +
      (instalado()
        ? '<p class="linha-backup">Instalado na Tela de Início.</p>'
        : '<p class="linha-backup"><b>Para instalar no iPhone:</b> abra este endereço no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”. ' +
          'Depois use sempre pelo ícone: o que você registra pelo ícone fica separado do que registra no Safari.</p>') +
      '<p class="linha-backup">' + semInternet + '</p>' +
      '<p class="dica">Versão ' + VERSAO_DO_APP + '</p></div>';
  }

  function areaDeBackup() {
    const ultimo = estado.avisos.ultimoBackup;
    let html = '<h2 id="backup">Backup</h2>' +
      '<p class="dica">Seus dados ficam só neste aparelho. O backup é um arquivo com tudo o que você registrou, para guardar em Arquivos ou no iCloud Drive.</p>' +
      '<div class="cartao">' +
      '<p class="linha-backup">' + (ultimo
        ? 'Último backup: <b>' + esc(diaComAno(ultimo)) + '</b> (' + haQuantosDias(L.diasEntre(ultimo, L.hoje())) + ').'
        : 'Você ainda não fez nenhum backup.') + '</p>' +
      '<div class="botoes">' +
        '<button type="button" class="botao" data-exportar>Exportar backup</button>' +
        '<label class="botao sec"><input type="file" class="so-leitor" accept="application/json,.json" data-importar>Importar backup</label>' +
      '</div>';

    if (ui.recado) {
      html += '<p class="recado' + (ui.recado.erro ? ' erro' : '') + '" role="status">' + esc(ui.recado.texto) + '</p>';
    }
    html += '</div>';

    // Depois de escolher o arquivo, o app mostra o que tem nele e pede confirmação.
    if (ui.importando) {
      const b = ui.importando;
      const aqui = L.resumoDosDados(estado);
      const descreve = function (r) {
        return r.diasMarcados + (r.diasMarcados === 1 ? ' dia marcado' : ' dias marcados') +
          (r.ultimoDia ? ', o último em ' + diaComAno(r.ultimoDia) : '');
      };
      html += '<div class="cartao confirmar">' +
        '<p><strong>Importar este backup?</strong>' +
        'Arquivo' + (b.exportadoEm ? ' de ' + esc(diaComAno(b.exportadoEm)) : '') + ': ' + esc(descreve(b.resumo)) + '.</p>' +
        '<p>Neste aparelho agora: ' + esc(descreve(aqui)) + '.</p>' +
        '<p>Importar troca tudo o que está neste aparelho pelo conteúdo do arquivo.</p>' +
        '<div class="botoes">' +
          '<button type="button" class="botao" data-confirmar-importar>Trocar pelos dados do arquivo</button>' +
          '<button type="button" class="botao sec" data-cancelar-importar>Cancelar</button>' +
        '</div></div>';
    }

    // No mesmo dia da importação dá para voltar atrás.
    if (copiaAntesDeImportar()) {
      html += '<button type="button" class="botao sec largo" data-desfazer-importar>Desfazer a importação de hoje</button>';
    }
    return html;
  }

  // ---------- Backup: exportar, importar e desfazer ----------

  function copiaAntesDeImportar() {
    try {
      const copia = JSON.parse(localStorage.getItem(GAVETA_DESFAZER) || 'null');
      if (copia && copia.em === L.hoje() && copia.dados) return copia;
      if (copia) localStorage.removeItem(GAVETA_DESFAZER); // cópia de outro dia: não serve mais
    } catch (e) { /* sem cópia */ }
    return null;
  }

  function backupFeito(texto) {
    estado.avisos.ultimoBackup = L.hoje();
    estado.avisos.lembreteAdiado = null;
    salvar();
    ui.recado = { texto: texto };
    desenhar();
  }

  function exportarBackup() {
    const nome = 'metas-2027-backup-' + L.hoje() + '.json';
    const quando = L.hojeEhFixo() ? L.hoje() : new Date().toISOString();
    const texto = JSON.stringify(L.montarBackup(estado, quando), null, 2);

    const baixar = function () {
      const endereco = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = endereco;
      link.download = nome;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(endereco); }, 30000);
      backupFeito('Backup criado: ' + nome + '. Guarde o arquivo em um lugar seguro.');
    };

    // No iPhone, abre a folha de compartilhar ("Salvar em Arquivos").
    // No computador, baixa o arquivo direto.
    let arquivo = null;
    try { arquivo = new File([texto], nome, { type: 'application/json' }); } catch (e) { /* navegador antigo */ }
    const telaDeToque = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (arquivo && telaDeToque && navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      navigator.share({ files: [arquivo], title: 'Backup Metas 2027' }).then(function () {
        backupFeito('Backup criado: ' + nome + '.');
      }).catch(function (erro) {
        if (erro && erro.name === 'AbortError') {
          ui.recado = { texto: 'Backup cancelado. Nada foi salvo.' };
          desenhar();
        } else {
          baixar();
        }
      });
    } else {
      baixar();
    }
  }

  function arquivoEscolhido(arquivo) {
    const leitor = new FileReader();
    leitor.onload = function () {
      const lido = L.lerBackup(String(leitor.result || ''));
      if (lido.ok) {
        ui.importando = lido;
        ui.recado = null;
      } else {
        ui.importando = null;
        ui.recado = { texto: lido.erro, erro: true };
      }
      desenhar();
    };
    leitor.onerror = function () {
      ui.importando = null;
      ui.recado = { texto: 'Não consegui abrir este arquivo.', erro: true };
      desenhar();
    };
    leitor.readAsText(arquivo);
  }

  function voltarParaHojeEmTudo() {
    const hoje = L.hoje();
    ui.dia = hoje;
    ui.semana = L.inicioSemana(hoje);
    ui.mes = L.mesDe(hoje);
    ui.ano = anoPadrao();
    ui.editando = null;
    ui.apagando = null;
  }

  function confirmarImportacao() {
    if (!ui.importando) return;
    try {
      localStorage.setItem(GAVETA_DESFAZER, JSON.stringify({ em: L.hoje(), dados: estado }));
    } catch (e) { /* sem espaço para a cópia: segue sem o "desfazer" */ }
    estado = ui.importando.dados;
    estado.avisos.ultimoBackup = L.hoje(); // o que está no aparelho agora é igual ao arquivo
    estado.avisos.lembreteAdiado = null;
    ui.importando = null;
    ui.recado = { texto: 'Backup importado. Os dados deste aparelho agora são os do arquivo.' };
    voltarParaHojeEmTudo();
  }

  function desfazerImportacao() {
    const copia = copiaAntesDeImportar();
    if (!copia) return;
    estado = L.completar(copia.dados);
    try { localStorage.removeItem(GAVETA_DESFAZER); } catch (e) { /* tudo bem */ }
    ui.recado = { texto: 'Importação desfeita. Voltaram os dados que estavam neste aparelho.' };
    voltarParaHojeEmTudo();
  }

  const TELAS = {
    hoje: telaHoje,
    semana: telaSemana,
    mes: telaMes,
    ano: telaAno,
    ajustes: telaAjustes,
  };

  // ---------- Desenhar ----------

  const areaTela = document.getElementById('tela');
  const areaSobreposta = document.getElementById('sobreposto');
  let precisaDesenhar = false; // algo foi digitado e a tela ainda mostra textos antigos
  let dedoNaTela = false;
  let relogio = null;

  function desenhar() {
    precisaDesenhar = false;
    clearTimeout(relogio);
    areaTela.innerHTML = TELAS[ui.tela]();
    document.querySelectorAll('.abas button').forEach(function (botao) {
      if (botao.dataset.aba === ui.tela) botao.setAttribute('aria-current', 'page');
      else botao.removeAttribute('aria-current');
    });

    // Resumo de domingo, por cima de tudo.
    areaSobreposta.innerHTML = ui.resumoAberto ? telaResumoDeDomingo() : '';
    areaSobreposta.hidden = !ui.resumoAberto;
    document.body.classList.toggle('com-folha', ui.resumoAberto);
  }

  // No domingo, o resumo da semana abre sozinho uma vez.
  function conferirResumoDeDomingo() {
    if (ui.resumoAberto || digitando() || !L.deveMostrarResumo(estado)) return;
    ui.resumoAberto = true;
    desenhar();
    const titulo = document.getElementById('titulo-resumo');
    if (titulo) titulo.focus({ preventScroll: true });
    areaSobreposta.scrollTop = 0;
  }

  function digitando() {
    const el = document.activeElement;
    return !!el && areaTela.contains(el) && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
  }

  // Depois de digitar um número, a tela só é redesenhada quando você sai do campo,
  // para o teclado não fechar no meio.
  function desenharQuandoDer() {
    clearTimeout(relogio);
    relogio = setTimeout(function () {
      if (!precisaDesenhar) return;
      if (dedoNaTela) { desenharQuandoDer(); return; }
      if (digitando()) return;
      desenhar();
    }, 120);
  }

  function irPara(tela) {
    if (tela !== ui.tela) {
      ui.recado = null;
      ui.importando = null;
    }
    ui.tela = tela;
    ui.apagando = null;
    desenhar();
    window.scrollTo(0, 0);
  }

  // ---------- Toques ----------

  document.addEventListener('pointerdown', function () { dedoNaTela = true; });
  ['pointerup', 'pointercancel'].forEach(function (nome) {
    document.addEventListener(nome, function () { dedoNaTela = false; });
  });

  document.addEventListener('click', function (evento) {
    dedoNaTela = false;
    const alvo = evento.target.closest('button');
    if (!alvo || alvo.disabled) return;
    const d = alvo.dataset;
    const hoje = L.hoje();

    // Se o dia virou com o app aberto, primeiro mostra o novo dia.
    // O toque não é aplicado, para nada ser marcado no dia errado.
    if (hoje !== ui.hojeVisto) {
      conferirViradaDoDia();
      if (!d.aba) return;
    }

    if (!('apagar' in d)) ui.apagando = null;

    if (d.aba) {
      // Tocar de novo na aba em que já se está volta para hoje / este mês / este ano.
      if (d.aba === ui.tela) {
        ui.dia = hoje;
        ui.semana = L.inicioSemana(hoje);
        ui.mes = L.mesDe(hoje);
        ui.ano = anoPadrao();
      }
      irPara(d.aba);
      return;
    }

    if ('exportar' in d) {
      exportarBackup(); // desenha a tela sozinho quando termina
      return;
    }

    if (d.fecharResumo) {
      estado.avisos.resumoVisto = L.inicioSemana(hoje);
      ui.resumoAberto = false;
      ui.dia = hoje;
      ui.semana = L.inicioSemana(hoje);
      salvar();
      irPara(d.fecharResumo === 'semana' ? 'semana' : 'hoje');
      return;
    }

    if ('verSugestoes' in d) {
      ui.semana = L.inicioSemana(hoje);
      irPara('semana');
      const titulo = document.getElementById('sugestoes');
      if (titulo) titulo.scrollIntoView();
      return;
    }

    if ('adiarBackup' in d) {
      estado.avisos.lembreteAdiado = hoje;
    } else if (d.aceitarSugestao) {
      L.aceitarSugestao(estado, d.aceitarSugestao, Number(d.novo));
    } else if (d.manterAlvo) {
      L.manterAlvo(estado, d.manterAlvo);
    } else if ('confirmarImportar' in d) {
      confirmarImportacao();
    } else if ('cancelarImportar' in d) {
      ui.importando = null;
    } else if ('desfazerImportar' in d) {
      desfazerImportacao();
    } else if (d.marcar) {
      L.alternar(estado, ui.dia, d.marcar);
    } else if (d.dia) {
      ui.dia = d.dia;
    } else if (d.moverDia) {
      const novoDia = L.somaDias(ui.dia, 7 * Number(d.moverDia));
      ui.dia = novoDia > hoje ? hoje : novoDia;
    } else if ('voltarHoje' in d) {
      ui.dia = hoje;
    } else if ('entendiIlegivel' in d) {
      dadosIlegiveis = false;
    } else if ('voltarMes' in d) {
      ui.mes = L.mesDe(hoje);
    } else if (d.moverSemana) {
      const novaSemana = L.somaDias(ui.semana, 7 * Number(d.moverSemana));
      const atual = L.inicioSemana(hoje);
      ui.semana = novaSemana > atual ? atual : novaSemana;
    } else if (d.moverMes) {
      const novoMes = L.somaMeses(ui.mes, Number(d.moverMes));
      ui.mes = novoMes > L.mesDe(hoje) ? L.mesDe(hoje) : novoMes;
    } else if (d.contar) {
      L.mudarContagemMes(estado, ui.mes, d.contar, Number(d.delta));
    } else if (d.moverAno) {
      ui.ano = Math.min(anoPadrao(), Math.max(L.PRIMEIRO_ANO, ui.ano + Number(d.moverAno)));
    } else if (d.registrar) {
      if (L.anoDe(hoje) === ui.ano) L.registrar(estado, d.registrar, hoje);
    } else if (d.desfazer) {
      L.desfazerRegistro(estado, d.desfazer, ui.ano);
    } else if (d.editar) {
      ui.editando = ui.editando === d.editar ? null : d.editar;
    } else if (d.alvo) {
      const meta = L.metaPorId(estado, d.alvo);
      if (meta) L.mudarAlvo(meta, meta.alvo + Number(d.delta));
    } else if (d.metaDia) {
      const meta = L.metaPorId(estado, d.metaDia);
      if (meta) L.alternarDiaDaMeta(meta, Number(d.numero));
    } else if (d.pausar) {
      const meta = L.metaPorId(estado, d.pausar);
      if (meta) { if (meta.pausada) L.retomar(meta); else L.pausar(meta); }
    } else if (d.apagar) {
      if (ui.apagando === d.apagar) {
        L.apagarMeta(estado, d.apagar);
        ui.apagando = null;
        ui.editando = null;
      } else {
        ui.apagando = d.apagar;
      }
    } else if ('abrirCriar' in d) {
      ui.criando = true;
    } else if ('cancelarCriar' in d) {
      ui.criando = false;
      ui.nova.nome = '';
    } else if ('criar' in d) {
      if (!ui.nova.nome.trim()) {
        const campo = areaTela.querySelector('[data-nova="nome"]');
        if (campo) campo.focus();
        return;
      }
      const meta = L.criarMeta(estado, ui.nova);
      ui.criando = false;
      ui.nova.nome = '';
      ui.editando = meta.id;
    } else if ('repetirJaneiro' in d) {
      const meses = L.mesesDoAno(anoPadrao());
      const janeiro = L.metaDoMes(estado, meses[0]).guardar;
      if (janeiro !== null) {
        meses.slice(1).forEach(function (mes) { L.definirMetaDoMes(estado, mes, 'guardar', janeiro); });
      }
    } else {
      return;
    }

    salvar();
    desenhar();

    // Devolve o foco ao botão tocado (ajuda quem usa leitor de tela ou teclado).
    const chave = ['marcar', 'editar'].filter(function (k) { return d[k]; })[0];
    if (chave) {
      const seletor = '[data-' + chave + '="' + String(d[chave]).replace(/["\\]/g, '\\$&') + '"]';
      const novo = areaTela.querySelector(seletor);
      if (novo) novo.focus({ preventScroll: true });
    }
  });

  // ---------- Campos digitados ----------

  // O formulário de nova meta guarda o que foi digitado enquanto você escreve.
  document.addEventListener('input', function (evento) {
    const d = evento.target.dataset || {};
    if (d.nova) ui.nova[d.nova] = evento.target.value;
  });

  document.addEventListener('change', function (evento) {
    const campo = evento.target;
    const d = campo.dataset || {};

    if (d.nova) {
      ui.nova[d.nova] = campo.value;
      return;
    }

    if ('importar' in d) {
      if (campo.files && campo.files[0]) arquivoEscolhido(campo.files[0]);
      return;
    }

    if (d.numeroMes) {
      L.definirNumeroMes(estado, ui.mes, d.numeroMes, L.interpretarNumero(campo.value));
    } else if (d.ajuste === 'pesoInicial' || d.ajuste === 'dividaInicial') {
      estado.ajustes[d.ajuste] = L.interpretarNumero(campo.value);
    } else if ('perda' in d) {
      const meta = L.metaDePeso(estado);
      const valor = L.interpretarNumero(campo.value);
      if (meta && valor !== null) L.mudarAlvo(meta, Math.round(valor));
    } else if (d.metaMes) {
      L.definirMetaDoMes(estado, d.metaMes, d.qual, L.interpretarNumero(campo.value));
    } else if (d.metaNome) {
      const meta = L.metaPorId(estado, d.metaNome);
      const nome = campo.value.trim();
      if (meta && nome) meta.nome = nome;
    } else if (d.metaSaude) {
      const meta = L.metaPorId(estado, d.metaSaude);
      if (meta) meta.saude = campo.value;
    } else {
      return;
    }

    salvar();
    precisaDesenhar = true;
    if (campo.tagName === 'SELECT') desenhar();
    else desenharQuandoDer();
  });

  document.addEventListener('focusout', function () {
    if (precisaDesenhar) desenharQuandoDer();
  });

  // A tecla "OK" do teclado fecha o campo.
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Enter' && evento.target.tagName === 'INPUT') evento.target.blur();
  });

  // ---------- Virada do dia ----------

  // Se o app ficou aberto e o dia virou, mostra o novo dia ao voltar para ele.
  function conferirViradaDoDia() {
    const hoje = L.hoje();
    if (hoje !== ui.hojeVisto) {
      ui.hojeVisto = hoje;
      ui.dia = hoje;
      ui.semana = L.inicioSemana(hoje);
      ui.mes = L.mesDe(hoje);
      ui.ano = anoPadrao();
      if (!digitando()) desenhar();
    }
    conferirResumoDeDomingo();
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) conferirViradaDoDia();
  });
  window.addEventListener('focus', conferirViradaDoDia);
  window.addEventListener('pageshow', conferirViradaDoDia);

  desenhar();
  conferirResumoDeDomingo();

  // ---------- Funcionar sem internet ----------
  // O arquivo sw.js guarda uma cópia do app no aparelho (veja a explicação lá).
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sem https não funciona; o app segue normal */ });
    });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (ui.tela !== 'ajustes') return;
      precisaDesenhar = true;
      desenharQuandoDer();
    });
  }

  // Pede ao aparelho para não apagar os registros por conta própria quando faltar espaço.
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () { /* se não der, segue como antes */ });
  }
})();
