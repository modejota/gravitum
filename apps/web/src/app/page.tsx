import { Badge } from '@gravitum/ui/components/badge'
import { Button, buttonVariants } from '@gravitum/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@gravitum/ui/components/card'
import { Progress, ProgressLabel, ProgressValue } from '@gravitum/ui/components/progress'
import { Separator } from '@gravitum/ui/components/separator'
import { Slider } from '@gravitum/ui/components/slider'
import { Switch } from '@gravitum/ui/components/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@gravitum/ui/components/tabs'
import { ToggleGroup, ToggleGroupItem } from '@gravitum/ui/components/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@gravitum/ui/components/tooltip'

const INITIAL_MASS = [40]

const INITIAL_SPEED = ['real']

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-3">
        <Badge variant="secondary" className="w-fit">
          @gravitum/ui
        </Badge>
        <h1 className="font-heading text-4xl font-semibold tracking-tight">Componentes de Gravitum</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          shadcn sobre Base UI, con las primitivas animadas de Animate UI donde existen.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Botones</CardTitle>
            <CardDescription>Variantes y un tooltip animado.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button>Lanzar</Button>
            <Button variant="secondary">Repetir</Button>
            <Button variant="outline">Reiniciar</Button>
            <Button variant="ghost">Saltar</Button>
            <Tooltip>
              <TooltipTrigger className={buttonVariants({ variant: 'link' })}>¿Qué es G?</TooltipTrigger>
              <TooltipContent>Constante de gravitación universal</TooltipContent>
            </Tooltip>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pestañas</CardTitle>
            <CardDescription>El panel entra con un fundido.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="masa">
              <TabsList>
                <TabsTrigger value="masa">Masa</TabsTrigger>
                <TabsTrigger value="distancia">Distancia</TabsTrigger>
                <TabsTrigger value="orbita">Órbita</TabsTrigger>
              </TabsList>
              <TabsContent value="masa" className="pt-3 text-muted-foreground">
                Duplicar una masa duplica la fuerza.
              </TabsContent>
              <TabsContent value="distancia" className="pt-3 text-muted-foreground">
                Duplicar la distancia divide la fuerza entre cuatro.
              </TabsContent>
              <TabsContent value="orbita" className="pt-3 text-muted-foreground">
                Una órbita es caer sin llegar nunca al suelo.
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Controles</CardTitle>
            <CardDescription>Deslizador, interruptor y grupo de opciones.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span id="mass-label" className="text-sm font-medium">
                Masa del planeta
              </span>
              <Slider aria-labelledby="mass-label" defaultValue={INITIAL_MASS} max={100} />
            </div>
            <div className="flex items-center gap-3">
              <Switch id="show-forces" defaultChecked />
              <label htmlFor="show-forces" className="text-sm font-medium">
                Mostrar vectores de fuerza
              </label>
            </div>
            <ToggleGroup defaultValue={INITIAL_SPEED} aria-label="Velocidad de la simulación">
              <ToggleGroupItem value="lenta">×0,5</ToggleGroupItem>
              <ToggleGroupItem value="real">×1</ToggleGroupItem>
              <ToggleGroupItem value="rapida">×2</ToggleGroupItem>
            </ToggleGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progreso</CardTitle>
            <CardDescription>Insignias, separador y barra de progreso.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <Badge>Concepto 3 de 4</Badge>
              <Badge variant="secondary">Inverso del cuadrado</Badge>
              <Badge variant="outline">Sin pistas</Badge>
            </div>
            <Separator />
            <Progress value={62}>
              <ProgressLabel>Recorrido</ProgressLabel>
              <ProgressValue />
            </Progress>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
