import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react"
import { type KeyboardEvent, type ReactNode, useState } from "react"

/** Oito OMs com os dois resultados conhecidos; o método reduz 2 rupturas em todas. */
const OMS = [
	{ id: "A", experiente: true, sem: 4, com: 2 },
	{ id: "B", experiente: true, sem: 5, com: 3 },
	{ id: "C", experiente: true, sem: 3, com: 1 },
	{ id: "D", experiente: true, sem: 6, com: 4 },
	{ id: "E", experiente: false, sem: 8, com: 6 },
	{ id: "F", experiente: false, sem: 9, com: 7 },
	{ id: "G", experiente: false, sem: 7, com: 5 },
	{ id: "H", experiente: false, sem: 10, com: 8 },
]
type Id = (typeof OMS)[number]["id"]

const LINHAS: Id[] = ["A", "E", "B", "F", "C", "G", "D", "H"]
/** Quando a OM escolhe, adotam as equipes experientes */
const ESCOLHA = { adotou: ["A", "B", "C", "D"] as Id[], naoAdotou: ["E", "F", "G", "H"] as Id[] }
/** Um sorteio: duas equipes experientes de cada lado */
const SORTEIO = { adotou: ["A", "C", "F", "H"] as Id[], naoAdotou: ["B", "D", "E", "G"] as Id[] }

const PASSOS: { titulo: string; texto: string }[] = [
	{
		titulo: "O método ajudou?",
		texto:
			"A OM A adotou a planilha de previsão e teve 2 rupturas no semestre. Para saber se o método ajudou, seria preciso ver outra coisa: as rupturas da mesma OM, no mesmo semestre, sem o método.",
	},
	{
		titulo: "Dois mundos",
		texto: "Aqui o caminho se divide. Num ramo a OM adotou o método; no outro, não. Os dois mundos começam iguais e só se separam nessa decisão.",
	},
	{ titulo: "Contrafactual", texto: "O mundo em que a OM não adotou o método tem nome: contrafactual, aquilo que teria acontecido se a escolha fosse outra." },
	{ titulo: "efeito = 2 − ?", texto: "O efeito do método é a distância entre o que aconteceu e o contrafactual." },
	{
		titulo: "Problema fundamental da inferência causal",
		texto:
			"Só que os dois mundos nunca são vistos juntos: ao adotar o método, o outro ramo some. A ideia vem de Jerzy Neyman (1923), foi ampliada por Donald Rubin (1974), e Paul Holland (1986) deu nome ao problema.",
	},
	{ titulo: "Dois resultados possíveis", texto: "Cada OM carrega dois resultados: as rupturas com o método e sem ele. Só um deles é observado." },
	{
		titulo: "Uma caixinha sempre escura",
		texto: "Em todas as OMs, uma das caixinhas fica escura. Se não dá para ver o contrafactual de uma OM, como estimar o efeito?",
	},
	{ titulo: "Outras OMs como espelho", texto: "A saída é comparar quem adotou com quem não adotou. A diferença entre as médias dá −6 rupturas." },
	{
		titulo: "Não são espelhos",
		texto: "Mas quem adotou foram as OMs de equipe experiente, que já rompem menos. A diferença mistura o efeito do método com o efeito da equipe.",
	},
	{
		titulo: "Ao acaso",
		texto: "Quando quem adota é decidido por sorteio, as equipes experientes e todo o resto se espalham de forma parecida nos dois grupos.",
	},
	{ titulo: "Um bom contrafactual", texto: "Cada grupo fica com 2 equipes experientes em 4. Um grupo passa a ser um bom contrafactual do outro." },
	{
		titulo: "Efeito médio",
		texto:
			"Agora a diferença entre as médias, −2, mede o efeito médio do método. Com poucas OMs, um sorteio pode errar para mais ou para menos: o simulador abaixo repete o sorteio 200 vezes.",
	},
	{
		titulo: "O mundo que não aconteceu, reconstruído com cuidado",
		texto: "Não dá para visitar o mundo sem o método, mas dá para reconstruí-lo com OMs parecidas. É isso que separa uma correlação de uma resposta causal.",
	},
]

const MOVER = "transition-[transform,opacity] duration-700 ease-in-out motion-reduce:transition-none"
const SUMIR = "transition-opacity duration-500 motion-reduce:transition-none"
const COM = { traco: "stroke-amber-600 dark:stroke-amber-400", texto: "fill-amber-700 dark:fill-amber-300", fundo: "fill-amber-500/15" }
const SEM = { traco: "stroke-sky-600 dark:stroke-sky-400", texto: "fill-sky-700 dark:fill-sky-300", fundo: "fill-sky-500/15" }

const media = (ids: Id[], lado: "com" | "sem") => ids.reduce((s, id) => s + (OMS.find((o) => o.id === id)?.[lado] ?? 0), 0) / ids.length
const num = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }).replace("-", "−")

function Rotulo({
	x,
	y,
	visivel,
	children,
	classe = "fill-fd-muted-foreground",
	tamanho = 13,
}: {
	x: number
	y: number
	visivel: boolean
	children: ReactNode
	classe?: string
	tamanho?: number
}) {
	return (
		<text x={x} y={y} textAnchor="middle" fontSize={tamanho} className={`${classe} ${SUMIR}`} opacity={visivel ? 1 : 0}>
			{children}
		</text>
	)
}

/** Cena 1: o caminho que se divide em dois mundos (passos 0 a 4 e 12). */
function Mundos({ p }: { p: number }) {
	const final = p === 12
	const semVisivel = p >= 1
	const semApagado = p === 4
	return (
		<g className={SUMIR} opacity={p <= 4 || final ? 1 : 0}>
			<line x1={40} y1={180} x2={210} y2={180} strokeWidth={2} className="stroke-fd-muted-foreground" />
			<Rotulo x={70} y={204} visivel tamanho={12}>
				início do semestre
			</Rotulo>
			<path d="M210 180 C 270 180, 270 100, 340 100 H 380" fill="none" strokeWidth={3} className={COM.traco} />
			<path
				d="M210 180 C 270 180, 270 260, 340 260 H 380"
				fill="none"
				strokeWidth={3}
				pathLength={1}
				strokeDasharray={1}
				strokeDashoffset={semVisivel ? 0 : 1}
				opacity={semApagado ? 0.15 : 1}
				className={`${SEM.traco} transition-[stroke-dashoffset,opacity] duration-1000 motion-reduce:transition-none`}
			/>
			<circle cx={210} cy={180} r={7} className="fill-fd-foreground" />
			<Rotulo x={290} y={84} visivel={p >= 1} classe={COM.texto}>
				{final ? "grupo sorteado com o método" : "com o método"}
			</Rotulo>
			<Rotulo x={290} y={290} visivel={semVisivel && !semApagado} classe={SEM.texto}>
				{final ? "grupo sorteado sem o método" : "sem o método"}
			</Rotulo>
			<text x={420} y={114} textAnchor="middle" fontSize={36} fontWeight={600} className={COM.texto}>
				{final ? "4,5" : "2"}
			</text>
			<g className={SUMIR} opacity={semVisivel ? (semApagado ? 0.15 : 1) : 0}>
				<circle
					cx={420}
					cy={260}
					r={26}
					strokeWidth={2}
					strokeDasharray={final ? undefined : "5 5"}
					className={`${SEM.traco} ${final ? SEM.fundo : "fill-transparent"}`}
				/>
				<text x={420} y={final ? 267 : 270} textAnchor="middle" fontSize={final ? 20 : 26} fontWeight={600} className={SEM.texto}>
					{final ? "6,5" : "?"}
				</text>
			</g>
			<Rotulo x={420} y={312} visivel={p === 2} classe={SEM.texto} tamanho={15}>
				contrafactual
			</Rotulo>
			<Rotulo x={420} y={330} visivel={p === 2} tamanho={12}>
				o que teria acontecido
			</Rotulo>
			<g className={SUMIR} opacity={p === 3 || final ? 1 : 0}>
				<line x1={420} y1={128} x2={420} y2={226} strokeWidth={2} className="stroke-emerald-600 dark:stroke-emerald-400" />
				<path d="M420 124 l-6 10 h12z M420 230 l-6 -10 h12z" className="fill-emerald-600 dark:fill-emerald-400" />
				<text x={432} y={184} fontSize={14} fontWeight={600} className="fill-emerald-700 dark:fill-emerald-300">
					{final ? "−2 em média" : "efeito"}
				</text>
			</g>
			<Rotulo x={260} y={330} visivel={p === 4} tamanho={13}>
				Neyman (1923) · Rubin (1974) · Holland (1986)
			</Rotulo>
		</g>
	)
}

interface Lugar {
	x: number
	y: number
	/** "par": com e sem lado a lado; "um": só o observado; "ponto": sem caixinhas */
	forma: "par" | "um" | "ponto" | "oculto"
	adotou: boolean
}

function lugar(id: Id, p: number): Lugar {
	if (p === 5) return id === "A" ? { x: 170, y: 175, forma: "par", adotou: true } : { x: 170, y: 175, forma: "oculto", adotou: true }
	if (p === 6) return { x: 170, y: 54 + LINHAS.indexOf(id) * 36, forma: "par", adotou: ESCOLHA.adotou.includes(id) }
	const colunas = (g: { adotou: Id[]; naoAdotou: Id[] }): Lugar => {
		const lado = g.adotou.includes(id)
		const i = (lado ? g.adotou : g.naoAdotou).indexOf(id)
		return { x: lado ? 80 : 300, y: 84 + i * 40, forma: "um", adotou: lado }
	}
	if (p === 7 || p === 8) return colunas(ESCOLHA)
	if (p === 9) {
		const ang = (OMS.findIndex((o) => o.id === id) * 3 * Math.PI) / 8
		return { x: 260 + 110 * Math.cos(ang), y: 175 + 110 * Math.sin(ang), forma: "ponto", adotou: false }
	}
	return colunas(SORTEIO)
}

function Caixa({ x, valor, visto, visivel, cor }: { x: number; valor: number; visto: boolean; visivel: boolean; cor: typeof COM }) {
	return (
		<g className={MOVER} style={{ transform: `translate(${x}px, 0px)` }} opacity={visivel ? 1 : 0}>
			<rect
				x={0}
				y={-14}
				width={52}
				height={28}
				rx={6}
				strokeWidth={1.5}
				className={visto ? `${cor.traco} ${cor.fundo}` : "fill-neutral-800 stroke-transparent dark:fill-neutral-950 dark:stroke-neutral-700"}
			/>
			<text x={26} y={6} textAnchor="middle" fontSize={16} fontWeight={600} className={visto ? cor.texto : "fill-white dark:fill-neutral-400"}>
				{visto ? valor : "?"}
			</text>
		</g>
	)
}

/** Cena 2: as caixinhas de cada OM, os grupos e o sorteio (passos 5 a 11). */
function Caixinhas({ p }: { p: number }) {
	const cena = p >= 5 && p <= 11
	const aneis = p >= 8
	const grupos = p === 7 || p === 8 ? ESCOLHA : p >= 10 ? SORTEIO : null
	const experientes = (ids: Id[]) => ids.filter((id) => OMS.find((o) => o.id === id)?.experiente).length
	return (
		<g className={SUMIR} opacity={cena ? 1 : 0}>
			<Rotulo x={221} y={p === 5 ? 146 : 26} visivel={p === 5 || p === 6} classe={COM.texto}>
				com
			</Rotulo>
			<Rotulo x={285} y={p === 5 ? 146 : 26} visivel={p === 5 || p === 6} classe={SEM.texto}>
				sem
			</Rotulo>
			<Rotulo x={260} y={222} visivel={p === 5} tamanho={13}>
				só um deles é visto
			</Rotulo>
			{grupos && (
				<>
					<Rotulo x={130} y={52} visivel classe={COM.texto}>
						{p >= 10 ? "sorteadas para adotar" : "adotaram"}
					</Rotulo>
					<Rotulo x={350} y={52} visivel classe={SEM.texto}>
						{p >= 10 ? "sorteadas para não adotar" : "não adotaram"}
					</Rotulo>
					<Rotulo x={130} y={256} visivel={aneis} tamanho={12}>
						{experientes(grupos.adotou)} de 4 experientes
					</Rotulo>
					<Rotulo x={350} y={256} visivel={aneis} tamanho={12}>
						{experientes(grupos.naoAdotou)} de 4 experientes
					</Rotulo>
					<Rotulo x={130} y={286} visivel classe={COM.texto} tamanho={16}>
						média {num(media(grupos.adotou, "com"))}
					</Rotulo>
					<Rotulo x={350} y={286} visivel classe={SEM.texto} tamanho={16}>
						média {num(media(grupos.naoAdotou, "sem"))}
					</Rotulo>
					<Rotulo x={240} y={326} visivel classe="fill-fd-foreground" tamanho={17}>
						{p === 11 ? "efeito médio: " : "diferença: "}
						{num(media(grupos.adotou, "com") - media(grupos.naoAdotou, "sem"))}
					</Rotulo>
				</>
			)}
			{OMS.map((om) => {
				const l = lugar(om.id, p)
				return (
					<g key={om.id} className={MOVER} style={{ transform: `translate(${l.x}px, ${l.y}px)` }} opacity={l.forma === "oculto" ? 0 : 1}>
						<circle r={12} strokeWidth={2} className={`stroke-fd-foreground fill-transparent ${SUMIR}`} opacity={aneis && om.experiente ? 1 : 0} />
						<circle r={6} className="fill-fd-muted-foreground" />
						<text x={-22} y={5} textAnchor="middle" fontSize={12} className="fill-fd-muted-foreground">
							{om.id}
						</text>
						<Caixa x={24} valor={om.com} visto={l.adotou} visivel={l.forma === "par" || (l.forma === "um" && l.adotou)} cor={COM} />
						<Caixa x={l.forma === "par" ? 88 : 24} valor={om.sem} visto={!l.adotou} visivel={l.forma === "par" || (l.forma === "um" && !l.adotou)} cor={SEM} />
					</g>
				)
			})}
			<Rotulo x={260} y={330} visivel={p === 9} tamanho={12}>
				○ equipe experiente
			</Rotulo>
		</g>
	)
}

/** O problema fundamental da inferência causal contado em passos, com a mesma figura se transformando. */
export function ExplicacaoCausal() {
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
			aria-label="Explicação passo a passo do problema fundamental da inferência causal"
		>
			<h4 aria-live="polite" className="min-h-14 text-center font-serif text-xl italic">
				{PASSOS[p].titulo}
			</h4>
			<svg viewBox="0 0 520 345" className="mx-auto block w-full max-w-xl" aria-hidden>
				<Mundos p={p} />
				<Caixinhas p={p} />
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
