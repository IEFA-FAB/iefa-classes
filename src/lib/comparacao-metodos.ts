export type Serie = (number | null)[]
export type Forca = "leve" | "media" | "forte"

const BASE = 100
const SALTO = 60
const RUIDO = 12
const TAMANHO = 200
export const SORTEIOS = 40

interface Medida {
	id: string
	rotulo: string
	/** O que a medida responde, em uma linha */
	ajuda: string
	/** `casas` vale para as médias dos sorteios; em um sorteio, semanas são inteiras */
	formato: (v: number, casas?: number) => string
	/** Distância do ideal: o menor valor vence */
	custo: (v: number) => number
}

interface Metodo {
	id: string
	nome: string
	resumo: string
	parametro: (f: Forca) => string
	calcular: (y: number[], f: Forca) => Serie
	/** Linha de base: aparece na tabela, mas não disputa a estrela */
	referencia?: boolean
}

interface Marco {
	inicio: number
	fim: number
	rotulo: string
}

export interface Comparacao {
	sinal: number[]
	anomalia: { t: number; valor: number }
	/** Faixa vertical do gráfico; valor acima dela vira marca no topo */
	dominio: [number, number]
	marcos: Marco[]
	medidas: Medida[]
	metodos: Metodo[]
	medir: (y: number[], semAnomalia: number[], metodo: Metodo, f: Forca) => number[]
}

// Gerador com semente (mulberry32): o mesmo número de sorteio dá sempre a mesma série
export function gerador(semente: number) {
	let a = semente >>> 0
	return () => {
		a = (a + 0x6d2b79f5) >>> 0
		let t = a
		t = Math.imul(t ^ (t >>> 15), t | 1)
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

export function ruidoNormal(semente: number, n = TAMANHO) {
	const u = gerador(semente * 7919)
	return Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()))
}

export function sortear(c: Comparacao, sorteio: number) {
	const semAnomalia = ruidoNormal(sorteio).map((z, t) => Math.round(c.sinal[t] + RUIDO * z))
	const y = semAnomalia.map((v, t) => (t === c.anomalia.t ? v + c.anomalia.valor : v))
	return { y, semAnomalia }
}

const soma = (v: number[]) => v.reduce((a, b) => a + b, 0)
const media = (v: number[]) => soma(v) / v.length
function mediana(v: number[]) {
	const o = [...v].sort((a, b) => a - b)
	const m = o.length >> 1
	return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

function janelaCentrada(y: number[], n: number, resumir: (v: number[]) => number): Serie {
	const m = (n - 1) / 2
	return y.map((_, t) => (t < m || t + m >= y.length ? null : resumir(y.slice(t - m, t + m + 1))))
}

function exponencial(y: number[], alfa: number) {
	let s = y[0]
	return y.map((v) => {
		s = alfa * v + (1 - alfa) * s
		return s
	})
}

function savitzkyGolay(y: number[], n: number): Serie {
	const m = (n - 1) / 2
	const d = (2 * m + 3) * (2 * m + 1) * (2 * m - 1)
	const pesos = Array.from({ length: n }, (_, k) => (3 * (3 * m * m + 3 * m - 1 - 5 * (k - m) ** 2)) / d)
	return janelaCentrada(y, n, (v) => soma(v.map((x, k) => x * pesos[k])))
}

function lowess(y: number[], q: number, iteracoes = 3): number[] {
	const n = y.length
	let robustez = y.map(() => 1)
	let ajuste = y
	for (let volta = 0; volta <= iteracoes; volta++) {
		ajuste = y.map((_, t) => {
			const ini = Math.max(0, Math.min(n - q, t - (q >> 1)))
			const alcance = Math.max(t - ini, ini + q - 1 - t) + 1
			let [w, wx, wy, wxx, wxy] = [0, 0, 0, 0, 0]
			for (let i = ini; i < ini + q; i++) {
				const x = i - t
				const p = (1 - (Math.abs(x) / alcance) ** 3) ** 3 * robustez[i]
				w += p
				wx += p * x
				wy += p * y[i]
				wxx += p * x * x
				wxy += p * x * y[i]
			}
			return (wxx * wy - wx * wxy) / (w * wxx - wx * wx)
		})
		const desvios = y.map((v, i) => Math.abs(v - ajuste[i]))
		const escala = 6 * mediana(desvios)
		robustez = desvios.map((d) => (d < escala ? (1 - (d / escala) ** 2) ** 2 : 0))
	}
	return ajuste
}

// Previsão um passo à frente: a posição t só usa dados até t-1
function prever(y: number[], n: number, resumir: (v: number[]) => number): Serie {
	return y.map((_, t) => (t < n ? null : resumir(y.slice(t - n, t))))
}

function holt(y: number[], alfa: number, beta: number): Serie {
	let nivel = y[0]
	let tendencia = 0
	return y.map((v, t) => {
		if (t === 0) return null
		const previsao = nivel + tendencia
		const novo = alfa * v + (1 - alfa) * previsao
		tendencia = beta * (novo - nivel) + (1 - beta) * tendencia
		nivel = novo
		return previsao
	})
}

function retaProximoPasso(v: number[]) {
	const n = v.length
	const xm = (n - 1) / 2
	const b = soma(v.map((y, x) => (x - xm) * y)) / soma(v.map((_, x) => (x - xm) ** 2))
	return media(v) + b * (n - xm)
}

const ponderadaLinear = (v: number[]) => soma(v.map((y, i) => y * (i + 1))) / ((v.length * (v.length + 1)) / 2)

const br = (v: number, casas = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })
const comSinal = (v: number) => `${Math.round(v) > 0 ? "+" : ""}${br(Math.round(v) || 0)}`

function efeitoAnomalia(com: Serie, sem: Serie) {
	return Math.max(...com.map((v, t) => Math.abs((v ?? 0) - (sem[t] ?? 0))))
}

const N_CENTRADA = { leve: 5, media: 9, forte: 15 }
const N_MEDIANA = { leve: 7, media: 13, forte: 23 }
const N_SAVGOL = { leve: 11, media: 21, forte: 35 }
const Q_LOWESS = { leve: 7, media: 11, forte: 21 }

const PICO = 45
const DEGRAU = 105

export const suavizacao: Comparacao = {
	sinal: Array.from({ length: TAMANHO }, (_, t) => BASE + SALTO * Math.exp(-0.5 * ((t - PICO) / 8) ** 2) + (t >= DEGRAU ? SALTO : 0)),
	anomalia: { t: 160, valor: 150 },
	dominio: [60, 220],
	marcos: [
		{ inicio: PICO - 16, fim: PICO + 16, rotulo: "pico" },
		{ inicio: DEGRAU - 10, fim: DEGRAU + 10, rotulo: "degrau" },
		{ inicio: 150, fim: 170, rotulo: "anomalia" },
	],
	medidas: [
		{ id: "pico", rotulo: "Altura do pico", ajuda: "quanto do pico verdadeiro sobrou", formato: (v) => `${br(v * 100)}%`, custo: (v) => Math.abs(1 - v) },
		{
			id: "degrau",
			rotulo: "Largura do degrau",
			ajuda: "semanas para ir de 10% a 90% do salto",
			formato: (v, casas) => `${br(v, casas)} sem.`,
			custo: (v) => v,
		},
		{ id: "anomalia", rotulo: "Efeito da anomalia", ajuda: "quanto um único valor atípico desloca a curva", formato: comSinal, custo: (v) => v },
	],
	metodos: [
		{
			id: "mms",
			nome: "Média móvel centrada",
			resumo: "Pesos iguais: borra o degrau e divide a anomalia pela janela.",
			parametro: (f) => `n = ${N_CENTRADA[f]}`,
			calcular: (y, f) => janelaCentrada(y, N_CENTRADA[f], media),
		},
		{
			id: "ses",
			nome: "Suavização exponencial",
			resumo: "Só usa o passado: serve em tempo real, mas chega atrasada.",
			parametro: (f) => `α = ${br(2 / (N_CENTRADA[f] + 1), 3)}`,
			calcular: (y, f) => exponencial(y, 2 / (N_CENTRADA[f] + 1)),
		},
		{
			id: "mediana",
			nome: "Mediana móvel",
			resumo: "Pega o valor do meio: ignora a anomalia, mas apara o pico.",
			parametro: (f) => `n = ${N_MEDIANA[f]}`,
			calcular: (y, f) => janelaCentrada(y, N_MEDIANA[f], mediana),
		},
		{
			id: "savgol",
			nome: "Savitzky-Golay",
			resumo: "Ajusta uma curva em cada janela: preserva a altura do pico.",
			parametro: (f) => `n = ${N_SAVGOL[f]}, grau 3`,
			calcular: (y, f) => savitzkyGolay(y, N_SAVGOL[f]),
		},
		{
			id: "lowess",
			nome: "LOWESS",
			resumo: "Ajusta retas locais e reduz o peso de quem destoa.",
			parametro: (f) => `${Q_LOWESS[f]} vizinhos`,
			calcular: (y, f) => lowess(y, Q_LOWESS[f]),
		},
	],
	medir(y, semAnomalia, metodo, f) {
		const s = metodo.calcular(y, f)
		const altura = ((s[PICO] ?? BASE) - BASE) / SALTO
		let t = DEGRAU + 30
		while (t > DEGRAU - 30 && (s[t] ?? BASE) > BASE + 0.1 * SALTO) t--
		const inicio = t
		while (t < DEGRAU + 30 && (s[t] ?? BASE) < BASE + 0.9 * SALTO) t++
		return [altura, t - inicio, efeitoAnomalia(s, metodo.calcular(semAnomalia, f))]
	},
}

const N_PREVISAO = { leve: 3, media: 5, forte: 9 }
const N_PONDERADA = { leve: 4, media: 6, forte: 12 }
const N_RETA = { leve: 13, media: 22, forte: 38 }
const HOLT = { leve: [0.4, 0.1], media: [0.24, 0.1], forte: [0.11, 0.1] }

const MUDANCA = 100
const RAMPA = 150
const AQUECIMENTO = 40

export const previsao: Comparacao = {
	sinal: Array.from({ length: TAMANHO }, (_, t) => BASE + (t >= MUDANCA ? SALTO : 0) + Math.max(0, t - RAMPA) * 2),
	anomalia: { t: 60, valor: 150 },
	dominio: [60, 290],
	marcos: [
		{ inicio: 55, fim: 75, rotulo: "anomalia" },
		{ inicio: MUDANCA - 2, fim: MUDANCA + 22, rotulo: "novo patamar" },
		{ inicio: RAMPA, fim: TAMANHO - 1, rotulo: "tendência" },
	],
	medidas: [
		{ id: "anomalia", rotulo: "Efeito da anomalia", ajuda: "quanto um único valor atípico desloca a previsão", formato: comSinal, custo: (v) => v },
		{
			id: "reacao",
			rotulo: "Reação ao novo patamar",
			ajuda: "semanas até a previsão cobrir 90% do salto",
			formato: (v, casas) => `${br(v, casas)} sem.`,
			custo: (v) => v,
		},
		{ id: "vies", rotulo: "Viés na tendência", ajuda: "média de (real − previsto) nas últimas 20 semanas", formato: comSinal, custo: Math.abs },
		{ id: "mad", rotulo: "MAD", ajuda: "erro médio absoluto em toda a série", formato: (v) => br(v, 1), custo: (v) => v },
	],
	metodos: [
		{
			id: "ingenuo",
			nome: "Ingênuo",
			resumo: "Repete o último valor. É a linha de base a ser batida.",
			parametro: () => "sem ajuste",
			calcular: (y) => prever(y, 1, media),
			referencia: true,
		},
		{
			id: "mms",
			nome: "Média móvel simples",
			resumo: "Esquece a anomalia de uma vez, quando ela sai da janela.",
			parametro: (f) => `n = ${N_PREVISAO[f]}`,
			calcular: (y, f) => prever(y, N_PREVISAO[f], media),
		},
		{
			id: "mmp",
			nome: "Média móvel ponderada",
			resumo: "Mais peso no recente: sente mais a anomalia e a esquece aos poucos.",
			parametro: (f) => `n = ${N_PONDERADA[f]}, pesos lineares`,
			calcular: (y, f) => prever(y, N_PONDERADA[f], ponderadaLinear),
		},
		{
			id: "ses",
			nome: "Suavização exponencial (SES)",
			resumo: "Guarda toda a história: a anomalia some aos poucos.",
			parametro: (f) => `α = ${br(2 / (N_PREVISAO[f] + 1), 2)}`,
			calcular: (y, f) => [null, ...exponencial(y, 2 / (N_PREVISAO[f] + 1)).slice(0, -1)],
		},
		{
			id: "holt",
			nome: "Holt",
			resumo: "Estima nível e tendência: acompanha a subida.",
			parametro: (f) => `α = ${br(HOLT[f][0], 2)}, β = ${br(HOLT[f][1], 2)}`,
			calcular: (y, f) => holt(y, HOLT[f][0], HOLT[f][1]),
		},
		{
			id: "reta",
			nome: "Regressão linear móvel",
			resumo: "Projeta a reta da janela: acompanha a tendência, mas ultrapassa o novo patamar.",
			parametro: (f) => `n = ${N_RETA[f]}`,
			calcular: (y, f) => prever(y, N_RETA[f], retaProximoPasso),
		},
	],
	medir(y, semAnomalia, metodo, f) {
		const p = metodo.calcular(y, f)
		let t = MUDANCA
		while (t < RAMPA && (p[t] ?? 0) < BASE + 0.9 * SALTO) t++
		const erros = y.map((v, i) => v - (p[i] ?? v))
		return [efeitoAnomalia(p, metodo.calcular(semAnomalia, f)), t - MUDANCA, media(erros.slice(-20)), media(erros.slice(AQUECIMENTO).map(Math.abs))]
	},
}

export const comparacoes = { suavizacao, previsao }

/** Índice do melhor método em cada medida; a linha de base não concorre. Empate devolve todos. */
export function melhores(c: Comparacao, valores: number[][]) {
	return c.medidas.map((m, j) => {
		const custos = valores.map((v, i) => (c.metodos[i].referencia ? Number.POSITIVE_INFINITY : m.custo(v[j])))
		const minimo = Math.min(...custos)
		return custos.flatMap((v, i) => (v - minimo < 1e-9 ? [i] : []))
	})
}

/** Repete a comparação em 40 sorteios do ruído: média de cada medida, vitórias e ruído que sobra. */
export function repetir(c: Comparacao, f: Forca) {
	const rodadas = Array.from({ length: SORTEIOS }, (_, k) => {
		const { y, semAnomalia } = sortear(c, k + 1)
		const valores = c.metodos.map((m) => c.medir(y, semAnomalia, m, f))
		return { valores, vencedores: melhores(c, valores) }
	})
	const ruidos = Array.from({ length: SORTEIOS }, (_, k) => ruidoNormal(1000 + k))
	return c.metodos.map((m, i) => ({
		medias: c.medidas.map((_, j) => media(rodadas.map((r) => r.valores[i][j]))),
		vitorias: c.medidas.map((_, j) => rodadas.filter((r) => r.vencedores[j].includes(i)).length),
		// Em terreno plano, o desvio padrão da curva sobre o desvio padrão do ruído
		ruido: Math.sqrt(
			media(
				ruidos.flatMap((z) =>
					m
						.calcular(z, f)
						.slice(AQUECIMENTO, -20)
						.map((v) => (v ?? 0) ** 2)
				)
			)
		),
	}))
}
