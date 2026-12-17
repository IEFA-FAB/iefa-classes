import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react"
import { type KeyboardEvent, type ReactNode, useState } from "react"

/** 18 meses de um esquadrão: horas de voo, filtros consumidos e se o estoque rompeu. */
const MESES = [
	{ h: 110, c: 36, r: 0 },
	{ h: 140, c: 44, r: 0 },
	{ h: 170, c: 40, r: 0 },
	{ h: 190, c: 52, r: 0 },
	{ h: 210, c: 47, r: 0 },
	{ h: 230, c: 58, r: 1 },
	{ h: 250, c: 55, r: 0 },
	{ h: 270, c: 63, r: 1 },
	{ h: 280, c: 57, r: 0 },
	{ h: 300, c: 68, r: 1 },
	{ h: 320, c: 64, r: 1 },
	{ h: 340, c: 74, r: 0 },
	{ h: 360, c: 70, r: 1 },
	{ h: 380, c: 80, r: 1 },
	{ h: 400, c: 77, r: 1 },
	{ h: 420, c: 88, r: 1 },
	{ h: 450, c: 85, r: 1 },
	{ h: 480, c: 95, r: 1 },
]

function minimosQuadrados(y: (m: (typeof MESES)[number]) => number) {
	const n = MESES.length
	const mh = MESES.reduce((s, m) => s + m.h, 0) / n
	const my = MESES.reduce((s, m) => s + y(m), 0) / n
	const b = MESES.reduce((s, m) => s + (m.h - mh) * (y(m) - my), 0) / MESES.reduce((s, m) => s + (m.h - mh) ** 2, 0)
	return { a: my - b * mh, b }
}
const LIN = minimosQuadrados((m) => m.c)
const RETA01 = minimosQuadrados((m) => m.r)
/** Regressão logística ajustada por máxima verossimilhança aos mesmos 18 meses. */
const LOG = { a: -6.762, b: 0.024658 }
const consumo = (h: number) => LIN.a + LIN.b * h
const reta01 = (h: number) => RETA01.a + RETA01.b * h
const chance = (h: number) => 1 / (1 + Math.exp(-(LOG.a + LOG.b * h)))

const X = (h: number) => 60 + h * 0.7
const YC = (c: number) => 290 - c * 2
const YP = (p: number) => 250 - p * 160
const H_ALVO = 350
const H_FIM = 560

const pct = (p: number) => `${Math.round(p * 100).toLocaleString("pt-BR")}%`.replace("-", "−")
const sigmoide = Array.from({ length: 61 }, (_, i) => i * 10)
	.map((h, i) => `${i ? "L" : "M"}${X(h).toFixed(1)} ${YP(chance(h)).toFixed(1)}`)
	.join(" ")

const PASSOS: { titulo: string; texto: string }[] = [
	{
		titulo: "Reta ou curva em S?",
		texto:
			"Prever quanto um item vai consumir e prever se o estoque vai romper parecem a mesma tarefa. Não são: a escolha entre regressão linear e regressão logística depende de uma única pergunta, o que se quer prever.",
	},
	{
		titulo: "O desfecho",
		texto: "O desfecho é aquilo que se quer prever. Pode ser o consumo de filtros hidráulicos de um esquadrão num mês: 62 unidades.",
	},
	{
		titulo: "O preditor",
		texto: "Para prever, usa-se uma informação que se tem antes: quantas horas o esquadrão vai voar no mês. Cada ponto é um mês do histórico.",
	},
	{ titulo: "Desfecho contínuo", texto: "O consumo pode ser qualquer número: 47, 58, 74. É um desfecho contínuo." },
	{
		titulo: "Regressão linear",
		texto: "Para desfecho contínuo, a ferramenta é a regressão linear: a reta que passa o mais perto possível dos pontos, deduzida nas seções anteriores.",
	},
	{
		titulo: "Quanto?",
		texto: `Com a reta se responde quanto: num mês com ${H_ALVO} horas de voo, espera-se consumir cerca de ${Math.round(consumo(H_ALVO))} filtros.`,
	},
	{
		titulo: "Mude a pergunta",
		texto: "Agora muda só a pergunta: o estoque rompeu naquele mês? Só existem duas respostas, rompeu ou não rompeu. É um desfecho dicotômico.",
	},
	{
		titulo: "Chance tem limite",
		texto: "Com duas respostas, o que interessa é a chance de romper. E chance tem limite: nunca fica abaixo de 0% nem acima de 100%.",
	},
	{
		titulo: "A reta fura o limite",
		texto: `Uma reta ajustada a esses pontos não respeita o limite e continua subindo para sempre. Num mês sem voo ela daria ${pct(reta01(0))} de chance; com ${H_FIM} horas, ${pct(reta01(H_FIM))}.`,
	},
	{
		titulo: "Regressão logística",
		texto: "A regressão logística resolve isso dobrando a reta numa curva em S, a sigmoide, que fica sempre entre 0% e 100%.",
	},
	{
		titulo: "Pouco voo, muito voo",
		texto: `Com pouco voo, a chance de ruptura é baixa: ${pct(chance(150))} com 150 horas. Com muito voo, é alta: ${pct(chance(420))} com 420 horas.`,
	},
	{
		titulo: "Qual a chance?",
		texto: `E num mês com ${H_ALVO} horas de voo a chance de romper é de ${pct(chance(H_ALVO))}. A logística responde qual a chance.`,
	},
	{
		titulo: "O desfecho decide",
		texto: "Se o desfecho é um número, use a regressão linear, que responde quanto. Se é sim ou não, use a regressão logística, que responde qual a chance.",
	},
]

const MOVER = "transition-[transform,opacity] duration-700 ease-in-out motion-reduce:transition-none"
const SUMIR = "transition-opacity duration-500 motion-reduce:transition-none"
const LINEAR = { traco: "stroke-sky-600 dark:stroke-sky-400", texto: "fill-sky-700 dark:fill-sky-300" }
const LOGISTICA = { traco: "stroke-emerald-600 dark:stroke-emerald-400", texto: "fill-emerald-700 dark:fill-emerald-300" }
const ERRO = { traco: "stroke-rose-600 dark:stroke-rose-400", texto: "fill-rose-700 dark:fill-rose-300" }
const PONTO = "fill-amber-500 dark:fill-amber-400"
const DESTAQUE = "fill-amber-700 dark:fill-amber-300"

function Texto({
	x,
	y,
	visivel,
	children,
	classe = "fill-fd-muted-foreground",
	tamanho = 13,
	ancora = "middle",
	peso,
}: {
	x: number
	y: number
	visivel: boolean
	children: ReactNode
	classe?: string
	tamanho?: number
	ancora?: "start" | "middle" | "end"
	peso?: number
}) {
	return (
		<text x={x} y={y} textAnchor={ancora} fontSize={tamanho} fontWeight={peso} className={`${classe} ${SUMIR}`} opacity={visivel ? 1 : 0}>
			{children}
		</text>
	)
}

/** Linhas tracejadas de um ponto até os eixos, com o valor lido no eixo y. */
function Leitura({
	h,
	y,
	rotulo,
	visivel,
	classe,
	lado = "ne",
}: {
	h: number
	y: number
	rotulo: string
	visivel: boolean
	classe: string
	lado?: "ne" | "nw" | "se"
}) {
	const esquerda = lado === "nw"
	const dy = lado === "se" ? 28 : -14
	return (
		<g className={SUMIR} opacity={visivel ? 1 : 0}>
			<path d={`M${X(h)} 290 V${y} H60`} fill="none" strokeDasharray="4 4" strokeWidth={1.2} className="stroke-fd-muted-foreground" />
			<circle cx={X(h)} cy={y} r={6} strokeWidth={2} className="fill-white stroke-fd-foreground" />
			<text
				x={X(h) + (esquerda ? -12 : 12)}
				y={y + dy}
				textAnchor={esquerda ? "end" : "start"}
				fontSize={18}
				fontWeight={700}
				strokeWidth={5}
				paintOrder="stroke"
				className={`${classe} stroke-fd-card`}
			>
				{rotulo}
			</text>
		</g>
	)
}

/** A figura principal: eixos, pontos, reta e sigmoide (passos 0 a 11). */
function Grafico({ p }: { p: number }) {
	const continuo = p >= 1 && p <= 5
	const binario = p >= 6
	const escalaChance = p === 0 || p >= 7
	const pontos = p >= 2 && p <= 11
	const reta01Visivel = p === 0 || p === 8
	const sigmoideVisivel = p === 0 || p >= 9
	const h0 = -RETA01.a / RETA01.b
	const h1 = (1 - RETA01.a) / RETA01.b
	const rotuloY = p === 0 ? "" : continuo ? "consumo de filtros" : p === 6 ? "rompeu?" : "chance de romper"
	return (
		<g className={SUMIR} opacity={p <= 11 ? 1 : 0}>
			<line x1={60} y1={290} x2={500} y2={290} strokeWidth={1.5} className="stroke-fd-muted-foreground" />
			<line x1={60} y1={290} x2={60} y2={34} strokeWidth={1.5} className="stroke-fd-muted-foreground" />
			{[0, 100, 200, 300, 400, 500, 600].map((h) => (
				<Texto key={h} x={X(h)} y={306} visivel={p >= 2} tamanho={11}>
					{h}
				</Texto>
			))}
			<Texto x={280} y={330} visivel={p >= 2} tamanho={13}>
				horas de voo no mês
			</Texto>
			{[0, 40, 80, 120].map((c) => (
				<Texto key={c} x={52} y={YC(c) + 4} visivel={continuo} tamanho={11} ancora="end">
					{c}
				</Texto>
			))}
			<Texto x={64} y={26} visivel={rotuloY !== ""} classe={DESTAQUE} tamanho={14} ancora="start" peso={600}>
				{rotuloY}
			</Texto>
			<g className={SUMIR} opacity={escalaChance ? 1 : 0}>
				<line x1={60} y1={YP(1)} x2={500} y2={YP(1)} strokeDasharray="4 4" className="stroke-fd-muted-foreground/60" />
				<line x1={60} y1={YP(0)} x2={500} y2={YP(0)} strokeDasharray="4 4" className="stroke-fd-muted-foreground/60" />
				<text x={52} y={YP(1) + 4} textAnchor="end" fontSize={11} className="fill-fd-muted-foreground">
					100%
				</text>
				<text x={52} y={YP(0) + 4} textAnchor="end" fontSize={11} className="fill-fd-muted-foreground">
					0%
				</text>
			</g>
			<Texto x={66} y={YP(1) - 8} visivel={binario} tamanho={12} ancora="start">
				rompeu
			</Texto>
			<Texto x={494} y={YP(0) - 8} visivel={binario} tamanho={12} ancora="end">
				não rompeu
			</Texto>

			<g className={SUMIR} opacity={p === 4 ? 1 : 0}>
				{MESES.map((m) => (
					<line key={m.h} x1={X(m.h)} y1={YC(m.c)} x2={X(m.h)} y2={YC(consumo(m.h))} strokeWidth={1.2} className={LINEAR.traco} opacity={0.6} />
				))}
			</g>
			<line
				x1={X(0)}
				y1={YC(consumo(0))}
				x2={X(600)}
				y2={YC(consumo(600))}
				strokeWidth={3}
				className={`${LINEAR.traco} ${SUMIR}`}
				opacity={p === 4 || p === 5 ? 1 : 0}
			/>
			<Texto x={X(560)} y={YC(consumo(560)) - 14} visivel={p === 4 || p === 5} classe={LINEAR.texto} tamanho={15} peso={700}>
				regressão linear
			</Texto>

			<g className={SUMIR} opacity={reta01Visivel ? (p === 0 ? 0.55 : 1) : 0}>
				<line x1={X(h0)} y1={YP(0)} x2={X(h1)} y2={YP(1)} strokeWidth={3} className={LINEAR.traco} />
				<line x1={X(0)} y1={YP(reta01(0))} x2={X(h0)} y2={YP(0)} strokeWidth={3} className={ERRO.traco} />
				<line x1={X(h1)} y1={YP(1)} x2={X(H_FIM)} y2={YP(reta01(H_FIM))} strokeWidth={3} className={ERRO.traco} />
				<Texto x={X(0) - 6} y={YP(reta01(0)) + 5} visivel={p === 8} classe={ERRO.texto} tamanho={16} ancora="end" peso={700}>
					{pct(reta01(0))}?
				</Texto>
				<Texto x={X(H_FIM) - 8} y={YP(reta01(H_FIM)) + 4} visivel={p === 8} classe={ERRO.texto} tamanho={16} ancora="end" peso={700}>
					{pct(reta01(H_FIM))}?
				</Texto>
			</g>

			<path
				d={sigmoide}
				fill="none"
				strokeWidth={3}
				pathLength={1}
				strokeDasharray={1}
				strokeDashoffset={sigmoideVisivel ? 0 : 1}
				className={`${LOGISTICA.traco} transition-[stroke-dashoffset] duration-1000 motion-reduce:transition-none`}
			/>
			<Texto x={X(470)} y={YP(chance(470)) + 32} visivel={p === 9} classe={LOGISTICA.texto} tamanho={15} peso={700}>
				curva sigmoide
			</Texto>
			<Texto x={X(470)} y={YP(chance(470)) + 52} visivel={p === 9} classe={LOGISTICA.texto} tamanho={13}>
				p = 1 / (1 + e^−(a + b·x))
			</Texto>
			<Texto x={280} y={26} visivel={p >= 9 && p <= 11} classe={LOGISTICA.texto} tamanho={16} peso={700}>
				regressão logística
			</Texto>

			{MESES.map((m, i) => {
				const y = binario ? YP(m.r) : YC(m.c)
				const unico = p === 1 && i === 9
				return (
					<g
						key={m.h}
						className={MOVER}
						style={{ transform: `translate(${unico ? 60 : X(m.h)}px, ${unico ? YC(62) : y}px)` }}
						opacity={pontos || unico ? 1 : 0}
					>
						<circle r={5.5} className={PONTO} />
					</g>
				)
			})}
			<Texto x={78} y={YC(62) + 6} visivel={p === 1} classe={DESTAQUE} tamanho={22} ancora="start" peso={700}>
				62
			</Texto>
			<Leitura h={210} y={YC(47)} rotulo="47" visivel={p === 3} classe={DESTAQUE} />
			<Leitura h={340} y={YC(74)} rotulo="74" visivel={p === 3} classe={DESTAQUE} />
			<Leitura h={H_ALVO} y={YC(consumo(H_ALVO))} rotulo={`quanto? ${Math.round(consumo(H_ALVO))}`} lado="nw" visivel={p === 5} classe={LINEAR.texto} />
			<Leitura h={150} y={YP(chance(150))} rotulo={pct(chance(150))} lado="nw" visivel={p === 10} classe={LOGISTICA.texto} />
			<Leitura h={420} y={YP(chance(420))} rotulo={pct(chance(420))} lado="se" visivel={p === 10} classe={LOGISTICA.texto} />
			<Leitura h={H_ALVO} y={YP(chance(H_ALVO))} rotulo={`qual a chance? ${pct(chance(H_ALVO))}`} lado="se" visivel={p === 11} classe={LOGISTICA.texto} />
			<Texto x={280} y={180} visivel={p === 0} classe={DESTAQUE} tamanho={64} peso={700}>
				?
			</Texto>
		</g>
	)
}

/** Passo final: os dois desfechos lado a lado. */
function Resumo({ p }: { p: number }) {
	const mini = (dx: number) => (h: number) => dx + 20 + h * 0.3
	const xl = mini(20)
	const xs = mini(275)
	const yl = (c: number) => 190 - c * 1.3
	const ys = (q: number) => 180 - q * 120
	const curva = Array.from({ length: 61 }, (_, i) => i * 10)
		.map((h, i) => `${i ? "L" : "M"}${xs(h).toFixed(1)} ${ys(chance(h)).toFixed(1)}`)
		.join(" ")
	return (
		<g className={SUMIR} opacity={p === 12 ? 1 : 0}>
			<line x1={260} y1={20} x2={260} y2={330} strokeDasharray="4 4" className="stroke-fd-muted-foreground/50" />
			{MESES.map((m) => (
				<circle key={`l${m.h}`} cx={xl(m.h)} cy={yl(m.c)} r={3.5} className={PONTO} />
			))}
			<line x1={xl(0)} y1={yl(consumo(0))} x2={xl(600)} y2={yl(consumo(600))} strokeWidth={2.5} className={LINEAR.traco} />
			{MESES.map((m) => (
				<circle key={`s${m.h}`} cx={xs(m.h)} cy={ys(m.r)} r={3.5} className={PONTO} />
			))}
			<path d={curva} fill="none" strokeWidth={2.5} className={LOGISTICA.traco} />
			<text x={130} y={236} textAnchor="middle" fontSize={16} className={DESTAQUE}>
				número
			</text>
			<text x={130} y={272} textAnchor="middle" fontSize={24} fontWeight={700} className={LINEAR.texto}>
				linear
			</text>
			<text x={130} y={306} textAnchor="middle" fontSize={16} className="fill-fd-foreground">
				quanto?
			</text>
			<text x={390} y={236} textAnchor="middle" fontSize={16} className={DESTAQUE}>
				sim ou não
			</text>
			<text x={390} y={272} textAnchor="middle" fontSize={24} fontWeight={700} className={LOGISTICA.texto}>
				logística
			</text>
			<text x={390} y={306} textAnchor="middle" fontSize={16} className="fill-fd-foreground">
				qual a chance?
			</text>
		</g>
	)
}

/** Regressão linear contra regressão logística, contada em passos, com a mesma figura se transformando. */
export function ExplicacaoLogistica() {
	const [p, setP] = useState(0)
	const ultimo = PASSOS.length - 1
	const ir = (n: number) => setP(Math.max(0, Math.min(ultimo, n)))
	const teclas = (e: KeyboardEvent) => {
		if (e.key === "ArrowRight") ir(p + 1)
		else if (e.key === "ArrowLeft") ir(p - 1)
		else return
		e.preventDefault()
	}

	return (
		<section
			onKeyDown={teclas}
			className="not-prose my-6 rounded-xl border bg-fd-card p-4"
			aria-label="Explicação passo a passo: regressão linear ou regressão logística"
		>
			<h4 aria-live="polite" className="min-h-14 text-center font-serif text-xl italic">
				{PASSOS[p].titulo}
			</h4>
			<svg viewBox="0 0 520 345" className="mx-auto block w-full max-w-xl" aria-hidden>
				<Grafico p={p} />
				<Resumo p={p} />
			</svg>
			<p className="mx-auto mt-2 min-h-20 max-w-xl text-center text-sm text-fd-muted-foreground">{PASSOS[p].texto}</p>
			<div className="mt-3 flex items-center justify-between gap-2 text-sm">
				<button
					type="button"
					onClick={() => ir(p - 1)}
					disabled={p === 0}
					className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 hover:bg-fd-accent disabled:opacity-40"
				>
					<ChevronLeft className="size-4" aria-hidden />
					Anterior
				</button>
				<div className="flex flex-wrap justify-center gap-1">
					{PASSOS.map((passo, i) => (
						<button
							key={passo.titulo}
							type="button"
							onClick={() => ir(i)}
							aria-label={`Passo ${i + 1}: ${passo.titulo}`}
							aria-current={i === p ? "step" : undefined}
							className={`size-2 rounded-full ${i === p ? "bg-fd-primary" : "bg-fd-muted-foreground/30 hover:bg-fd-muted-foreground/60"}`}
						/>
					))}
				</div>
				{p < ultimo ? (
					<button
						type="button"
						onClick={() => ir(p + 1)}
						className="inline-flex items-center gap-1 rounded-lg border bg-fd-primary px-3 py-1.5 text-fd-primary-foreground hover:opacity-90"
					>
						Próximo
						<ChevronRight className="size-4" aria-hidden />
					</button>
				) : (
					<button type="button" onClick={() => ir(0)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 hover:bg-fd-accent">
						<RotateCcw className="size-4" aria-hidden />
						Recomeçar
					</button>
				)}
			</div>
		</section>
	)
}
