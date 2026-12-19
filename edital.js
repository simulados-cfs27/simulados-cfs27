/* Dados do Edital DEC-22/24/26 (CFS/27 · PMESP). Atualize se o edital mudar. */
const EDITAL = {
  concurso: 'Processo Seletivo Interno – Curso de Formação de Sargentos CFS/27 (PMESP)',
  edital: 'DEC-22/24/26 (Anexo ao Bol G PM 228, de 07/12/2026)',
  banca: 'Fundação VUNESP',
  questoes: 60,
  alternativas: 4,
  duracaoMin: 210,
  disciplinas: [
    { id: 'PT', nome: 'Língua Portuguesa', qtd: 20, peso: 3, topicos: [
      'Interpretação de textos', 'Sinônimos e antônimos', 'Sentido próprio e figurado das palavras',
      'Pontuação', 'Classes de palavras (emprego e sentido)', 'Concordância verbal e nominal',
      'Regência verbal e nominal', 'Colocação pronominal', 'Regras de acentuação gráfica',
      'Novo acordo ortográfico', 'Crase'] },
    { id: 'MAT', nome: 'Matemática e Raciocínio Lógico', qtd: 20, peso: 2, topicos: [
      'Operações com números reais', 'MMC e MDC', 'Razão e proporção', 'Porcentagem',
      'Regra de três simples e composta', 'Média aritmética simples e ponderada', 'Juros simples',
      'Equações de 1º e 2º graus', 'Sistema de equações de 1º grau', 'Relação entre grandezas: tabelas e gráficos',
      'Sistemas de medidas usuais', 'Geometria (forma, perímetro, área, volume, ângulo, Pitágoras)',
      'Lógica sentencial (proposições, tabelas-verdade, equivalências, Morgan, diagramas)',
      'Lógica de argumentação, lógica de 1ª ordem, contagem e probabilidade, conjuntos'] },
    { id: 'CP', nome: 'Conhecimentos Profissionais', qtd: 20, peso: 5, topicos: [
      'Declaração Universal dos Direitos Humanos (1948)',
      'Convenção Americana de Direitos Humanos (Pacto de São José)',
      'Manual de Direitos Humanos e Cidadania',
      'Constituição Federal de 1988 (arts. 1º a 5º, 9º, 37, 142 e 144)',
      'Código Penal (arts. 2º, 4º, 6º, 14, 18, 23 a 28, 75, 100 a 106, 121 a 183, 213 a 234-B, 244 a 247, 286 a 359)',
      'Código de Processo Penal (arts. 158-A, 197 a 200, 202 a 225, 240 a 250, 301 a 316)',
      'Estatuto da Criança e do Adolescente (arts. 225 a 258-C)',
      'Código Penal Militar (arts. 9º, 149 a 166, 187 a 196, 202, 203, 298, 299, 324 a 326)',
      'CPPM – Decreto-lei 1.002/69 (arts. 243 e 244)',
      'RDPM – Lei Complementar 893/01',
      'Normas internas PMESP (I-21, I-30, I-31, diretrizes, NIs, despachos, ICC e processos)',
      'Informática: Windows, Word, Excel e PowerPoint'] }
  ],
  calendario: [
    ['17/01/2027', 'Prova objetiva'],
    ['18/01/2027', 'Divulgação do gabarito oficial'],
    ['21/01/2027', 'Fim do prazo de recurso contra o gabarito'],
    ['03/02/2027', 'Classificação preliminar'],
    ['08/03/2027 a 12/03/2027', 'Apresentação para o TAF-2 (EEF) e entrega da Ficha PM E-1'],
    ['22/04/2027', 'Resultado final (intranet ESSgt)']
  ]
};