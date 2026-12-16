import { Shuffle, Star } from "lucide-react"
import { type PointerEvent, useMemo, useState } from "react"
import { comparacoes, type Forca, melhores, repetir, type Serie, SORTEIOS, sortear } from "@/lib/comparacao-metodos"

const FORCAS: { valor: Forca; rotulo: string }[] = [
	{ valor: "leve", rotulo: "Leve" },
	{ valor: "media", rotulo: "Média" },
	{ valor: "forte", rotulo: "Forte" },
]

const LARGURA = 800
const ALTURA = 120

interface ComparadorMetodosProps {
	/** "suavizacao" compara filtros sobre o histórico; "previsao", modelos um passo à frente */
	comparacao: keyof typeof comparacoes
}

/** Todos os métodos sobre a mesma série, com o mesmo ruído restante e as mesmas medidas. */
export function ComparadorMetodos({ comparacao }: ComparadorMetodosProps) {
	const c = comparacoes[comparacao]
	const [forca, setForca] = useState<Forca>("media")
	const [sorteio, setSorteio] = useState(1)
	const [foco, setFoco] = useState<number | null>(null)

	const { y, linhas, vencedores } = useMemo(() => {
		const serie = sortear(c, sorteio)
		const valores = c.metodos.map((m) => c.medir(serie.y, serie.semAnomalia, m, forca))
		return {
			y: serie.y,
			linhas: c.metodos.map((metodo, i) => ({ metodo, valores: valores[i], curva: metodo.calcular(serie.y, forca) })),
			vencedores: melhores(c, valores),
		}
	}, [c, sorteio, forca])
	const resumo = useMemo(() => repetir(c, forca), [c, forca])

	const [min, max] = c.dominio
	const px = (t: number) => ((t + 0.5) / y.length) * LARGURA
	const py = (v: number) => ALTURA - ((Math.min(v, max) - min) / (max - min)) * ALTURA
	const pct = (t: number) => `${((t + 0.5) / y.length) * 100}%`
	const linha = (s: Serie) => {
		let d = ""
		s.forEach((v, t) => {
			if (v !== null) d += `${d ? "L" : "M"}${px(t).toFixed(1)} ${py(v).toFixed(1)}`
		})
		return d
	}
	// Traço de comprimento zero com ponta redonda: o ponto continua circular quando o SVG estica
	const pontos = y.map((v, t) => (v > max ? "" : `M${px(t).toFixed(1)} ${py(v).toFixed(1)}h0`)).join("")
	const sinal = linha(c.sinal)
	const picoVisivel = y[c.anomalia.t] <= max

	const mover = (e: PointerEvent<HTMLDivElement>) => {
		const r = e.currentTarget.getBoundingClientRect()
		setFoco(Math.max(0, Math.min(y.length - 1, Math.floor(((e.clientX - r.left) / r.width) * y.length))))
	}

	return (
		<section className="not-prose my-6" aria-label={comparacao === "previsao" ? "Comparação de modelos de previsão" : "Comparação de métodos de suavização"}>
			<div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
				<fieldset className="flex items-center gap-2">
					<legend className="float-left mr-2 text-fd-muted-foreground">Suavização</legend>
					<span className="inline-flex overflow-hidden rounded-lg border">
						{FORCAS.map((f) => (
							<button
								key={f.valor}
								type="button"
								aria-pressed={forca === f.valor}
								onClick={() => setForca(f.valor)}
								className="px-3 py-1.5 hover:bg-fd-accent aria-pressed:bg-fd-primary aria-pressed:text-fd-primary-foreground"
							>
								{f.rotulo}
							</button>
						))}
					</span>
				</fieldset>
				<button
					type="button"
					onClick={() => setSorteio((s) => (s % SORTEIOS) + 1)}
					className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 hover:bg-fd-accent"
				>
					<Shuffle className="size-3.5" aria-hidden />
					Novo sorteio do ruído
				</button>
				<span className="text-fd-muted-foreground tabular-nums">
					Sorteio {sorteio} de {SORTEIOS}
				</span>
			</div>

			<div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fd-muted-foreground">
				<span className="inline-flex items-center gap-1.5">
					<span className="size-1.5 rounded-full bg-fd-muted-foreground/60" /> demanda registrada (simulada)
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span className="w-4 border-t border-dashed border-fd-foreground" /> demanda verdadeira, sem ruído
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span className="w-4 border-t-2 border-blue-600 dark:border-blue-400" />{" "}
					{comparacao === "previsao" ? "previsão feita na semana anterior" : "curva suavizada"}
				</span>
			</div>

			<ol className="flex flex-col gap-3">
				{linhas.map(({ metodo, valores, curva }, i) => (
					<li key={metodo.id} className="rounded-xl border bg-fd-card p-3">
						<div className="flex flex-wrap items-baseline justify-between gap-x-4">
							<h4 className="font-semibold">{metodo.nome}</h4>
							<code className="text-xs text-fd-muted-foreground">{metodo.parametro(forca)}</code>
						</div>
						<p className="text-sm text-fd-muted-foreground">{metodo.resumo}</p>

						<div className="relative mt-2 touch-pan-y" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setFoco(null)}>
							<svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} preserveAspectRatio="none" className="block h-28 w-full" aria-hidden>
								{c.marcos.map((m) => (
									<rect key={m.rotulo} x={px(m.inicio)} width={px(m.fim) - px(m.inicio)} y={0} height={ALTURA} className="fill-fd-muted" />
								))}
								<g fill="none" strokeLinecap="round" strokeLinejoin="round">
									<path d={pontos} vectorEffect="non-scaling-stroke" strokeWidth={3} className="stroke-fd-muted-foreground/50" />
									<path d={sinal} vectorEffect="non-scaling-stroke" strokeWidth={1} strokeDasharray="4 4" className="stroke-fd-foreground/70" />
									<path d={linha(curva)} vectorEffect="non-scaling-stroke" strokeWidth={2} className="stroke-blue-600 dark:stroke-blue-400" />
								</g>
							</svg>
							{!picoVisivel && (
								<span
									className="pointer-events-none absolute top-0 -translate-x-1/2 text-[10px] leading-none text-fd-muted-foreground tabular-nums"
									style={{ left: pct(c.anomalia.t) }}
								>
									▲ {y[c.anomalia.t]}
								</span>
							)}
							{foco !== null && <span className="pointer-events-none absolute inset-y-0 w-px bg-fd-foreground/50" style={{ left: pct(foco) }} />}
						</div>
						<div className="relative h-4 text-[10px] leading-4 text-fd-muted-foreground">
							{foco === null ? (
								c.marcos.map((m) => (
									<span key={m.rotulo} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pct((m.inicio + m.fim) / 2) }}>
										{m.rotulo}
									</span>
								))
							) : (
								<span className="tabular-nums">
									Semana {foco + 1}: registrada {y[foco]}, {comparacao === "previsao" ? "prevista" : "suavizada"}{" "}
									{curva[foco] === null ? "indisponível" : Math.round(curva[foco])}
								</span>
							)}
						</div>

						<dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-8">
							{c.medidas.map((m, j) => (
								<div key={m.id}>
									<dt className="text-xs text-fd-muted-foreground">{m.rotulo}</dt>
									<dd className="flex items-center gap-1 font-semibold tabular-nums">
										{m.formato(valores[j])}
										{vencedores[j].includes(i) && <Star className="size-3.5 fill-amber-400 text-amber-500" aria-label="melhor neste sorteio" />}
									</dd>
								</div>
							))}
						</dl>
					</li>
				))}
			</ol>

			<div className="mt-4 overflow-x-auto rounded-xl border bg-fd-card">
				<table className="w-full text-sm">
					<caption className="p-3 text-left text-fd-muted-foreground">
						Média dos {SORTEIOS} sorteios. Entre parênteses, em quantos deles o método foi o melhor (empate conta para todos).
					</caption>
					<thead>
						<tr className="border-y text-left">
							<th className="px-3 py-2 font-medium">Método</th>
							<th className="px-3 py-2 font-medium">Ruído que sobra</th>
							{c.medidas.map((m) => (
								<th key={m.id} className="px-3 py-2 font-medium" title={m.ajuda}>
									{m.rotulo}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{c.metodos.map((m, i) => (
							<tr key={m.id} className="border-b last:border-0">
								<th className="px-3 py-2 text-left font-medium">{m.nome}</th>
								<td className="px-3 py-2 tabular-nums">{Math.round(resumo[i].ruido * 100)}%</td>
								{c.medidas.map((medida, j) => (
									<td key={medida.id} className="px-3 py-2 whitespace-nowrap tabular-nums">
										{medida.formato(resumo[i].medias[j], 1)}{" "}
										<span className="text-fd-muted-foreground">{m.referencia ? "(base)" : `(${resumo[i].vitorias[j]})`}</span>
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	)
}
