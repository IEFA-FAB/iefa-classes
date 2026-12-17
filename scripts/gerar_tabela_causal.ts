// Exporta a rodada 1 do simulador causal (a OM escolhe, o método reduz rupturas): os valores em Excel devem bater com os da página.
// Uso: bun scripts/gerar_tabela_causal.ts > public/inferencia_causal_oms.csv
import { atribuir, medir, populacao } from "../src/lib/inferencia-causal"

const oms = populacao("reduz")
const adota = atribuir(oms, "escolha", 1)
const { observado } = medir(oms, adota)
console.log(
	[
		"om,equipe_experiente,adotou_metodo,rupturas_semestre",
		...oms.map((om, i) => `OM ${String(om.id).padStart(2, "0")},${om.experiente ? "sim" : "não"},${adota[i] ? "sim" : "não"},${observado[i]}`),
	].join("\n")
)
