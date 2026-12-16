import type Anthropic from '@anthropic-ai/sdk'
import { CLIENT_TOOL_INPUTS, ClassificationSchema, type ClientToolName } from '@gravitum/contracts/tutor'
import { gravitationalForce } from '@gravitum/physics/gravitation'
import { z } from 'zod'

const CLIENT_TOOL_DESCRIPTIONS = {
  go_to_chapter: 'Desplaza la página hasta un capítulo y lo resalta.',
  set_lab:
    'Cambia los parámetros de un laboratorio interactivo. Indica el laboratorio y solo los parámetros que cambian.',
  run_experiment:
    'Ejecuta un laboratorio (en weight-elsewhere, deja caer el objeto) y devuelve los valores medidos con el motor de física.',
  highlight: 'Resalta un capítulo (chapter:<id>) o un laboratorio (lab:<id>) de la página.',
  open_orbit: 'Abre una órbita de la galería de tres cuerpos.',
  present_quiz:
    'Muestra al alumno una tarjeta de cuestionario con uno a cinco ítems. En predict solo das el enunciado y el laboratorio con sus parámetros; la pregunta, las opciones y la corrección las calcula la aplicación.',
} as const satisfies Record<ClientToolName, string>

const ComputeForceInputSchema = z.object({
  firstMass: z.number().positive().describe('Masa del primer cuerpo en kilogramos'),
  secondMass: z.number().positive().describe('Masa del segundo cuerpo en kilogramos'),
  distance: z.number().positive().describe('Distancia entre sus centros en metros'),
})

const SERVER_TOOLS = {
  compute_force: {
    description: 'Calcula la fuerza de atracción gravitatoria entre dos cuerpos con la ley de Newton, en newtons.',
    input: ComputeForceInputSchema,
    run: (input: z.infer<typeof ComputeForceInputSchema>) => ({
      forceNewtons: gravitationalForce(input.firstMass, input.secondMass, input.distance),
    }),
  },
} as const

type ServerToolName = keyof typeof SERVER_TOOLS

const WRAPPED_INPUT_KEY = 'input'

const wrappedTools = new Set<string>()

function isTopLevelUnion(schema: Record<string, unknown>) {
  return 'anyOf' in schema || 'oneOf' in schema || 'allOf' in schema
}

export function toolDefinition(name: string, description: string, input: z.ZodType): Anthropic.Tool {
  const { $schema: _schema, $defs, ...schema } = z.toJSONSchema(input, { io: 'input' })
  const definitions = $defs === undefined ? {} : { $defs }

  if (!isTopLevelUnion(schema))
    return { name, description, input_schema: { ...schema, ...definitions, type: 'object' } }

  wrappedTools.add(name)

  return {
    name,
    description,
    input_schema: {
      type: 'object',
      properties: { [WRAPPED_INPUT_KEY]: schema },
      required: [WRAPPED_INPUT_KEY],
      additionalProperties: false,
      ...definitions,
    },
  }
}

function isWrappedInput(input: unknown): input is { readonly [WRAPPED_INPUT_KEY]: unknown } {
  return typeof input === 'object' && input !== null && WRAPPED_INPUT_KEY in input
}

export function fromModelInput(name: string, input: unknown) {
  if (!wrappedTools.has(name)) return input

  return isWrappedInput(input) ? input[WRAPPED_INPUT_KEY] : undefined
}

export function toModelInput(name: string, input: unknown) {
  return wrappedTools.has(name) ? { [WRAPPED_INPUT_KEY]: input } : input
}

export function isClientTool(name: string): name is ClientToolName {
  return name in CLIENT_TOOL_INPUTS
}

export function isServerTool(name: string): name is ServerToolName {
  return name in SERVER_TOOLS
}

export const CLIENT_TOOL_DEFINITIONS = Object.keys(CLIENT_TOOL_INPUTS)
  .filter(isClientTool)
  .map(name => toolDefinition(name, CLIENT_TOOL_DESCRIPTIONS[name], CLIENT_TOOL_INPUTS[name]))

export const SERVER_TOOL_DEFINITIONS = Object.keys(SERVER_TOOLS)
  .filter(isServerTool)
  .map(name => toolDefinition(name, SERVER_TOOLS[name].description, SERVER_TOOLS[name].input))

export const TUTOR_TOOLS = [...CLIENT_TOOL_DEFINITIONS, ...SERVER_TOOL_DEFINITIONS]

export const CLASSIFICATION_TOOL_NAME = 'classify_explanation'

export const SCOPE_TOOL_NAME = 'record_scope'

export const CLASSIFICATION_TOOL = toolDefinition(
  CLASSIFICATION_TOOL_NAME,
  'Registra la etiqueta de la explicación del alumno y un comentario breve para él.',
  ClassificationSchema,
)

export function runServerTool(name: ServerToolName, input: unknown) {
  const parsed = SERVER_TOOLS[name].input.safeParse(input)

  if (!parsed.success) return { content: z.prettifyError(parsed.error), isError: true }

  return { content: JSON.stringify(SERVER_TOOLS[name].run(parsed.data)), isError: false }
}
