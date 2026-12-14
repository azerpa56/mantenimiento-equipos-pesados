// Pantallas previas a la app: bienvenida (primera ejecución) e inicio de sesión.
import { useState, type ReactNode } from 'react'
import { Cloud, Database, Loader2, LogIn, ServerCrash, Wrench } from 'lucide-react'
import type { EstadoSistema, ModoBaseDatos, Sesion } from '@shared/dominio'
import { loginSchema } from '@shared/esquemas'
import { api } from '../lib/api'
import { useCarga, useFormulario } from '../lib/hooks'
import { Aviso, Boton, Campo, Entrada, cx } from '../components/ui'

function Marco({ children, ancho = 'max-w-md' }: { children: ReactNode; ancho?: string }) {
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-slate-900 p-6">
      <div className={cx('w-full', ancho)}>
        <div className="mb-6 flex items-center justify-center gap-3 text-white">
          <span className="rounded-xl bg-amber-500 p-2.5 text-slate-950">
            <Wrench className="size-6" />
          </span>
          <div className="leading-tight">
            <div className="text-lg font-semibold">Taller</div>
            <div className="text-sm text-slate-400">Equipos pesados</div>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">{children}</div>
      </div>
    </div>
  )
}

/** Primera ejecución: elegir base de datos local o el servidor que trae el instalador. */
export function Bienvenida({ onListo }: { onListo: (s: EstadoSistema) => void }) {
  const { data: info } = useCarga(() => api.sistema.instalacion(), [])
  const [eligiendo, setEligiendo] = useState<ModoBaseDatos | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function elegir(modo: ModoBaseDatos) {
    setEligiendo(modo)
    setError(null)
    try {
      const s = await api.sistema.configurarInicial({ modo })
      if (s.listo) onListo(s)
      else setError(s.error ?? 'No se pudo conectar')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setEligiendo(null)
    }
  }

  const opciones: { modo: ModoBaseDatos; icono: typeof Cloud; titulo: string; texto: ReactNode; deshabilitado?: boolean }[] = [
    {
      modo: 'externo',
      icono: Cloud,
      titulo: info?.servidor?.nombre ?? 'Servidor del taller',
      texto: info?.servidor
        ? 'Todas las PCs del taller comparten los mismos datos. Requiere internet.'
        : 'Este instalador no trae un servidor configurado. Puede configurarlo luego en Ajustes.',
      deshabilitado: !info?.servidor
    },
    { modo: 'embebido', icono: Database, titulo: 'Base de datos local', texto: 'Los datos quedan solo en esta PC. Funciona sin internet.' }
  ]

  return (
    <Marco ancho="max-w-2xl">
      <h1 className="text-xl font-semibold text-slate-900">Bienvenido</h1>
      <p className="mt-1 text-sm text-slate-600">¿Dónde se guardarán los datos? Podrá cambiarlo después en Ajustes (solo administradores).</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {opciones.map(({ modo, icono: Icono, titulo, texto, deshabilitado }) => (
          <button
            key={modo}
            disabled={deshabilitado || !!eligiendo}
            onClick={() => elegir(modo)}
            className="flex flex-col items-start gap-2 rounded-xl border-2 border-slate-200 p-4 text-left transition hover:border-amber-400 hover:bg-amber-50/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-slate-200 disabled:hover:bg-transparent"
          >
            {eligiendo === modo ? <Loader2 className="size-6 animate-spin text-amber-600" /> : <Icono className="size-6 text-amber-600" />}
            <span className="font-semibold text-slate-900">{titulo}</span>
            <span className="text-sm text-slate-600">{texto}</span>
          </button>
        ))}
      </div>
      {eligiendo && (
        <p className="mt-4 text-sm text-slate-500">{eligiendo === 'externo' ? 'Conectando con el servidor…' : 'Preparando la base de datos local (la primera vez tarda unos segundos)…'}</p>
      )}
      {error && (
        <div className="mt-4">
          <Aviso tono="rojo" icono={ServerCrash}>
            {error}
          </Aviso>
        </div>
      )}
    </Marco>
  )
}

export function Login({ sistema, onIniciar }: { sistema: EstadoSistema; onIniciar: (s: Sesion) => void }) {
  const f = useFormulario({ usuario: '', password: '' })
  const iniciar = () =>
    f.enviar(loginSchema, async (v) => {
      onIniciar(await api.auth.iniciar(v))
    })

  return (
    <Marco>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          iniciar()
        }}
        className="space-y-4"
      >
        <h1 className="text-xl font-semibold text-slate-900">Iniciar sesión</h1>
        <Campo etiqueta="Usuario" error={f.errores.usuario}>
          <Entrada {...f.campo('usuario')} autoFocus autoComplete="username" />
        </Campo>
        <Campo etiqueta="Contraseña" error={f.errores.password}>
          <Entrada type="password" {...f.campo('password')} autoComplete="current-password" />
        </Campo>
        <Boton type="submit" variante="primario" icono={LogIn} cargando={f.enviando} className="h-10 w-full">
          Entrar
        </Boton>
        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          {sistema.modo === 'externo' ? <Cloud className="size-3.5" /> : <Database className="size-3.5" />}
          {sistema.modo === 'externo' ? `Servidor ${sistema.detalle}` : 'Base de datos local'}
        </p>
      </form>
    </Marco>
  )
}
