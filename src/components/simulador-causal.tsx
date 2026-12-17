import { Eye, EyeOff, GraduationCap, Shuffle } from "lucide-react"
import { useMemo, useState } from "react"
import { type Atribuicao, atribuir, formato, medir, type Om, populacao, REPETICOES, repetir, type Verdade } from "@/lib/inferencia-causal"

const MODOS: { valor: Atribuicao; rotulo: string }[] = [
	{ valor: "escolha", rotulo: "A OM escolhe" },
	{ valor: "sorteio", rotulo: "Sorteio" },
]

const VERDADES: { valor: Verdade; rotulo: string }[] = [
	{ valor: "reduz", rotulo: "Reduz rupturas" },
	{ valor: "nada", rotulo: "Não faz nada" },
]

function Alternador<T extends string>({
	legenda,
	opcoes,
	valor,
	mudar,
}: {
	legenda: string
	opcoes: { valor: T; rotulo: string }[]
	valor: T
	mudar: (v: T) => void
}) {
	return (
		<fieldset className="flex items-center gap-2">
			<legend className="float-left mr-2 text-fd-muted-foreground">{legenda}</legend>
			<span className="inline-flex overflow-hidden rounded-lg border">
				{opcoes.map((o) => (
					<button
						key={o.valor}
						type="button"
						aria-pressed={valor === o.valor}
						onClick={() => mudar(o.valor)}
						className="px-3 py-1.5 hover:bg-fd-accent aria-pressed:bg-fd-primary aria-pressed:text-fd-primary-foreground"
					>
						{o.rotulo}
					</button>
				))}
			</span>
		</fieldset>
	)
}

function Caixa({ rotulo, valor, visto, revelar }: { rotulo: string; valor: number; visto: boolean; revelar: boolean }) {
	if (visto) return <span className="rounded border border-fd-foreground/40 bg-fd-background px-1 font-semibold">{`${rotulo} ${valor}`}</span>
	if (revelar) return <span className="rounded border border-dashed border-fd-muted-foreground/60 px-1 text-fd-muted-foreground">{`${rotulo} ${valor}`}</span>
	return (
		<span
			className="rounded border border-transparent bg-neutral-800 px-1 text-white dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400"
			title="Resultado que não aconteceu"
		>
			{rotulo} ?
		</span>
	)
}

function Grupo({
	titulo,
	oms,
	adotou,
	revelar,
	media,
	experientes,
}: {
	titulo: string
	oms: Om[]
	adotou: boolean
	revelar: boolean
	media: number
	experientes: number
}) {
	return (
		<div className="flex-1 rounded-xl border bg-fd-card p-3">
			<div className="flex flex-wrap items-baseline justify-between gap-x-4">
				<h4 className="font-semibold">{titulo}</h4>
				<span className="text-xs text-fd-muted-foreground tabular-nums">{oms.length} OMs</span>
			</div>
			<ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-1.5">
				{oms.map((om) => (
					<li key={om.id} className="rounded-lg border p-1.5 text-[11px] leading-tight tabular-nums">
						<div className="mb-1 flex items-center justify-between text-fd-muted-foreground">
							<span>OM {String(om.id).padStart(2, "0")}</span>
							{om.experiente && <GraduationCap className="size-3.5 text-fd-foreground" aria-label="equipe experiente" />}
						</div>
						<div className="flex gap-1">
							<Caixa rotulo="com" valor={om.com} visto={adotou} revelar={revelar} />
							<Caixa rotulo="sem" valor={om.sem} visto={!adotou} revelar={revelar} />
						</div>
					</li>
				))}
			</ul>
			<dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
				<div>
					<dt className="text-xs text-fd-muted-foreground">Rupturas por OM no semestre</dt>
					<dd className="font-semibold tabular-nums">{formato(media)}</dd>
				</div>
				<div>
					<dt className="text-xs text-fd-muted-foreground">Equipes experientes</dt>
					<dd className="font-semibold tabular-nums">{Number.isFinite(experientes) ? `${Math.round(experientes * 100)}%` : "sem OMs"}</dd>
				</div>
			</dl>
		</div>
	)
}

const LARGURA = 800
const PASSO = 0.25

/** Diferença observada em cada uma das rodadas, por forma de atribuição, com o efeito verdadeiro como referência. */
function Distribuicao({ oms, verdadeiro, modo, rodada }: { oms: Om[]; verdadeiro: number; modo: Atribuicao; rodada: number }) {
	const [foco, setFoco] = useState<{ linha: number; bin: number } | null>(null)
	const linhas = useMemo(() => MODOS.map((m) => ({ ...m, valores: repetir(oms, m.valor) })), [oms])
	const atual = useMemo(() => medir(oms, atribuir(oms, modo, rodada)).ingenua, [oms, modo, rodada])
	const todos = linhas.flatMap((l) => l.valores)
	const [min, max] = [Math.floor(Math.min(...todos, verdadeiro) - PASSO), Math.ceil(Math.max(...todos, verdadeiro) + PASSO)]
	const px = (v: number) => ((v - min) / (max - min)) * LARGURA
	const binDe = (v: number) => Math.round(v / PASSO)
	const contagens = linhas.map((l) => {
		const bins = new Map<number, number>()
		for (const v of l.valores) bins.set(binDe(v), (bins.get(binDe(v)) ?? 0) + 1)
		return bins
	})
	const LINHA = Math.max(...contagens.flatMap((b) => [...b.values()])) * 4 + 10
	const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i)

	return (
		<figure className="mt-4 rounded-xl border bg-fd-card p-3">
			<figcaption className="text-sm text-fd-muted-foreground">
				Diferença observada em {REPETICOES} rodadas. Cada ponto é uma rodada; a linha tracejada é o efeito verdadeiro ({formato(verdadeiro)}).
			</figcaption>
			{linhas.map((l, li) => {
				const bins = contagens[li]
				const media = l.valores.reduce((a, b) => a + b, 0) / l.valores.length
				return (
					<div key={l.valor} className="mt-3">
						<div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
							<span className="font-medium">{l.rotulo}</span>
							<span className="text-xs text-fd-muted-foreground tabular-nums">média das rodadas: {formato(media)}</span>
						</div>
						<svg viewBox={`0 0 ${LARGURA} ${LINHA}`} className="block w-full" role="img" aria-label={`${l.rotulo}: média ${formato(media)}`}>
							{[...bins].map(([b, n]) => {
								const x = px(b * PASSO)
								return (
									<g key={b} onPointerEnter={() => setFoco({ linha: li, bin: b })} onPointerLeave={() => setFoco(null)}>
										<rect x={x - 9} y={0} width={18} height={LINHA} fill="transparent" />
										{Array.from({ length: n }, (_, k) => (
											// biome-ignore lint/suspicious/noArrayIndexKey: pontos idênticos empilhados
											<circle key={k} cx={x} cy={LINHA - 4 - k * 4} r={2} className="fill-blue-600 dark:fill-blue-400" />
										))}
									</g>
								)
							})}
							<line x1={px(verdadeiro)} x2={px(verdadeiro)} y1={0} y2={LINHA} strokeDasharray="4 4" className="stroke-fd-foreground" strokeWidth={1.5} />
							{l.valor === modo && (
								<path d={`M${px(atual)} ${LINHA}l-5 -8h10z`} className="fill-amber-500">
									<title>rodada {rodada}</title>
								</path>
							)}
						</svg>
					</div>
				)
			})}
			<div className="relative mt-1 h-4 text-[10px] text-fd-muted-foreground tabular-nums">
				{ticks.map((t) => (
					<span key={t} className="absolute -translate-x-1/2" style={{ left: `${(px(t) / LARGURA) * 100}%` }}>
						{formato(t, 0)}
					</span>
				))}
			</div>
			<p className="mt-1 h-4 text-xs text-fd-muted-foreground tabular-nums">
				{foco
					? `${linhas[foco.linha].rotulo}: ${linhas[foco.linha].valores.filter((v) => binDe(v) === foco.bin).length} rodadas com diferença perto de ${formato(foco.bin * PASSO, 2)}`
					: "▲ rodada atual. Passe o mouse sobre uma coluna para contar as rodadas."}
			</p>
		</figure>
	)
}

/** Cada OM tem dois resultados possíveis; só um deles acontece. */
export function SimuladorCausal() {
	const [modo, setModo] = useState<Atribuicao>("escolha")
	const [verdade, setVerdade] = useState<Verdade>("reduz")
	const [rodada, setRodada] = useState(1)
	const [revelar, setRevelar] = useState(false)

	const oms = useMemo(() => populacao(verdade), [verdade])
	const adota = useMemo(() => atribuir(oms, modo, rodada), [oms, modo, rodada])
	const m = useMemo(() => medir(oms, adota), [oms, adota])
	const separar = (lado: boolean) => oms.filter((_, i) => adota[i] === lado)

	return (
		<section className="not-prose my-6" aria-label="Simulador do problema fundamental da inferência causal">
			<div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
				<Alternador legenda="Quem adota" opcoes={MODOS} valor={modo} mudar={setModo} />
				<Alternador legenda="O método" opcoes={VERDADES} valor={verdade} mudar={setVerdade} />
				<button
					type="button"
					onClick={() => setRodada((r) => (r % REPETICOES) + 1)}
					className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 hover:bg-fd-accent"
				>
					<Shuffle className="size-3.5" aria-hidden />
					Nova rodada
				</button>
				<span className="text-fd-muted-foreground tabular-nums">
					Rodada {rodada} de {REPETICOES}
				</span>
				<button
					type="button"
					aria-pressed={revelar}
					onClick={() => setRevelar((r) => !r)}
					className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 hover:bg-fd-accent aria-pressed:bg-fd-primary aria-pressed:text-fd-primary-foreground"
				>
					{revelar ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
					{revelar ? "Esconder" : "Mostrar"} o mundo que não aconteceu
				</button>
			</div>

			<div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fd-muted-foreground">
				<span className="inline-flex items-center gap-1.5">
					<span className="rounded border border-fd-foreground/40 px-1 font-semibold text-fd-foreground">com 3</span> resultado observado
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span className="rounded border border-transparent bg-neutral-800 px-1 text-white dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400">
						sem ?
					</span>{" "}
					contrafactual: o que teria acontecido
				</span>
				<span className="inline-flex items-center gap-1.5">
					<GraduationCap className="size-3.5 text-fd-foreground" aria-hidden /> equipe experiente
				</span>
			</div>

			<div className="flex flex-col gap-3 md:flex-row">
				<Grupo titulo="Adotaram o método" oms={separar(true)} adotou revelar={revelar} media={m.mediaAdotou} experientes={m.experientesAdotou} />
				<Grupo titulo="Não adotaram" oms={separar(false)} adotou={false} revelar={revelar} media={m.mediaNaoAdotou} experientes={m.experientesNaoAdotou} />
			</div>

			<dl className="mt-3 grid gap-3 rounded-xl border bg-fd-card p-3 sm:grid-cols-3">
				<div>
					<dt className="text-xs text-fd-muted-foreground">Diferença observada (adotaram − não adotaram)</dt>
					<dd className="text-lg font-semibold tabular-nums">{formato(m.ingenua)}</dd>
				</div>
				<div>
					<dt className="text-xs text-fd-muted-foreground">Comparando só equipes do mesmo perfil</dt>
					<dd className="text-lg font-semibold tabular-nums">{formato(m.ajustada)}</dd>
				</div>
				<div>
					<dt className="text-xs text-fd-muted-foreground">Efeito verdadeiro (só o simulador vê)</dt>
					<dd className="text-lg font-semibold tabular-nums">{revelar ? formato(m.verdadeiro) : "?"}</dd>
				</div>
			</dl>

			{revelar && <Distribuicao oms={oms} verdadeiro={m.verdadeiro} modo={modo} rodada={rodada} />}
		</section>
	)
}
