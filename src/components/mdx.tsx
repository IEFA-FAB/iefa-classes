import { Step, Steps } from "fumadocs-ui/components/steps"
import defaultMdxComponents from "fumadocs-ui/mdx"
import type { MDXComponents } from "mdx/types"
import { Badge } from "@/components/badge"
import { ComparadorMetodos } from "@/components/comparador-metodos"
import { FigmaDeck, YouTube } from "@/components/embed"
import { ExplicacaoCausal } from "@/components/explicacao-causal"
import { ExplicacaoLogistica } from "@/components/explicacao-logistica"
import { Mermaid } from "@/components/mermaid"
import { SimuladorCausal } from "@/components/simulador-causal"

export function getMDXComponents(components?: MDXComponents): MDXComponents {
	return {
		...defaultMdxComponents,
		// Componentes customizados disponíveis em todos os MDX sem import explícito
		Badge,
		ComparadorMetodos,
		ExplicacaoCausal,
		ExplicacaoLogistica,
		SimuladorCausal,
		FigmaDeck,
		YouTube,
		Mermaid,
		Steps,
		Step,
		...components,
	} satisfies MDXComponents
}

declare global {
	type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
