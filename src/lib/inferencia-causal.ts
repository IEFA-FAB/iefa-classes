import { gerador } from "@/lib/comparacao-metodos"

export type Atribuicao = "escolha" | "sorteio"
export type Verdade = "reduz" | "nada"

export const TOTAL_OMS = 40
export const REPETICOES = 200

export interface Om {
	id: number
	/** Equipe de almoxarifado experiente: já rompe menos e adota o método novo mais cedo */
	experiente: boolean
	/** Rupturas no semestre sem o método novo */
	sem: number
	/** Rupturas no semestre com o método novo */
	com: number
}

function normal(u: () => number) {
	return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u())
}

/** As 40 OMs são sempre as mesmas: só a verdade escolhida no simulador muda o resultado "com". */
export function populacao(verdade: Verdade): Om[] {
	const u = gerador(2026)
	return Array.from({ length: TOTAL_OMS }, (_, i) => {
		const experiente = i % 2 === 0
		const sem = Math.max(0, Math.round(9 - 5 * (experiente ? 1 : 0) + 1.5 * normal(u)))
		const efeito = Math.round(-2 + normal(u))
		return { id: i + 1, experiente, sem, com: verdade === "reduz" ? Math.max(0, sem + efeito) : sem }
	})
}

/** Quem adota o método. Na escolha, 80% das equipes experientes e 20% das demais; no sorteio, metade exata. */
export function atribuir(oms: Om[], modo: Atribuicao, sorteio: number): boolean[] {
	const u = gerador(sorteio * 104729 + (modo === "escolha" ? 1 : 2))
	if (modo === "escolha") return oms.map((om) => u() < (om.experiente ? 0.8 : 0.2))
	const ordem = oms.map((_, i) => i)
	for (let i = ordem.length - 1; i > 0; i--) {
		const j = Math.floor(u() * (i + 1))
		;[ordem[i], ordem[j]] = [ordem[j], ordem[i]]
	}
	const adota = oms.map(() => false)
	for (const i of ordem.slice(0, oms.length / 2)) adota[i] = true
	return adota
}

const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : Number.NaN)

export function medir(oms: Om[], adota: boolean[]) {
	const observado = oms.map((om, i) => (adota[i] ? om.com : om.sem))
	const grupo = (lado: boolean, filtro: (om: Om) => boolean = () => true) => oms.flatMap((om, i) => (adota[i] === lado && filtro(om) ? [observado[i]] : []))
	const experientes = (lado: boolean) => {
		const n = adota.filter((a) => a === lado).length
		return n ? oms.filter((om, i) => adota[i] === lado && om.experiente).length / n : Number.NaN
	}
	// Comparação dentro de cada perfil de equipe, ponderada pelo tamanho do perfil
	const estratos = [true, false].map((exp) => {
		const filtro = (om: Om) => om.experiente === exp
		return { peso: oms.filter(filtro).length, diferenca: media(grupo(true, filtro)) - media(grupo(false, filtro)) }
	})
	const ajustada = estratos.reduce((s, e) => s + e.peso * e.diferenca, 0) / oms.length
	return {
		observado,
		mediaAdotou: media(grupo(true)),
		mediaNaoAdotou: media(grupo(false)),
		ingenua: media(grupo(true)) - media(grupo(false)),
		ajustada,
		experientesAdotou: experientes(true),
		experientesNaoAdotou: experientes(false),
		verdadeiro: media(oms.map((om) => om.com - om.sem)),
	}
}

/** Repete a atribuição e guarda a diferença observada em cada vez. */
export function repetir(oms: Om[], modo: Atribuicao) {
	return Array.from({ length: REPETICOES }, (_, k) => medir(oms, atribuir(oms, modo, k + 1)).ingenua).filter(Number.isFinite)
}

export function formato(v: number, casas = 1) {
	if (!Number.isFinite(v)) return "sem comparação"
	const s = Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })
	return v < -1e-9 && s !== (0).toLocaleString("pt-BR", { minimumFractionDigits: casas }) ? `−${s}` : s
}
