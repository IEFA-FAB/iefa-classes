// Exporta o sorteio 1 da comparação de previsão: os valores em Excel devem bater com os da página.
// Uso: bun scripts/gerar_serie_comparacao.ts > public/comparacao_metodos_previsao.csv
import { previsao, sortear } from "../src/lib/comparacao-metodos"

const { y } = sortear(previsao, 1)
console.log(["semana,demanda", ...y.map((v, t) => `${t + 1},${v}`)].join("\n"))
