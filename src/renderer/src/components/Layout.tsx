import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { BookOpen, ClipboardList, Cloud, Database, Gauge, KeyRound, LayoutDashboard, LogOut, Settings, Truck, UserRound, Users, Wrench } from 'lucide-react'
import { ETIQUETA_ROL, type EstadoSistema, type Sesion } from '@shared/dominio'
import { CambiarPasswordModal } from '../pages/Usuarios'
import { cx } from './ui'

const NAV = [
  { to: '/', etiqueta: 'Panel', icono: LayoutDashboard, fin: true },
  { to: '/ordenes', etiqueta: 'Órdenes de trabajo', icono: ClipboardList },
  { to: '/equipos', etiqueta: 'Equipos', icono: Truck },
  { to: '/horometros', etiqueta: 'Horómetros', icono: Gauge },
  { to: '/catalogos', etiqueta: 'Catálogos', icono: BookOpen },
  { to: '/usuarios', etiqueta: 'Usuarios', icono: Users, admin: true },
  { to: '/ajustes', etiqueta: 'Ajustes', icono: Settings, admin: true }
]

export function Layout({ sistema, sesion, onCerrarSesion }: { sistema: EstadoSistema; sesion: Sesion; onCerrarSesion: () => void }) {
  const [cambiandoClave, setCambiandoClave] = useState(false)
  return (
    <div className="flex h-full">
      <aside className="flex w-60 shrink-0 flex-col bg-slate-900 text-slate-300">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <span className="rounded-lg bg-amber-500 p-1.5 text-slate-950">
            <Wrench className="size-5" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">Taller</div>
            <div className="text-xs text-slate-400">Equipos pesados</div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.filter((n) => !n.admin || sesion.rol === 'admin').map(({ to, etiqueta, icono: Icono, fin }) => (
            <NavLink
              key={to}
              to={to}
              end={fin}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/60 hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icono className={cx('size-4', isActive && 'text-amber-400')} />
                  {etiqueta}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="m-3 space-y-2">
          <div className="rounded-lg bg-slate-800/60 px-3 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <UserRound className="size-3.5 shrink-0 text-amber-400" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-slate-200">{sesion.nombre}</div>
                <div className="text-slate-500">{ETIQUETA_ROL[sesion.rol]}</div>
              </div>
            </div>
            <div className="mt-2 flex gap-1">
              <button onClick={() => setCambiandoClave(true)} className="flex flex-1 items-center justify-center gap-1 rounded px-2 py-1 hover:bg-slate-700 hover:text-white" title="Cambiar mi contraseña">
                <KeyRound className="size-3.5" /> Clave
              </button>
              <button onClick={onCerrarSesion} className="flex flex-1 items-center justify-center gap-1 rounded px-2 py-1 hover:bg-slate-700 hover:text-white">
                <LogOut className="size-3.5" /> Salir
              </button>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-slate-800/60 px-3 py-2.5 text-xs">
            {sistema.modo === 'embebido' ? <Database className="mt-0.5 size-3.5 shrink-0 text-emerald-400" /> : <Cloud className="mt-0.5 size-3.5 shrink-0 text-sky-400" />}
            <div className="min-w-0">
              <div className="font-medium text-slate-200">{sistema.modo === 'embebido' ? 'Base de datos local' : 'Servidor del taller'}</div>
              <div className="truncate text-slate-500" title={sistema.detalle}>
                {sistema.detalle}
              </div>
            </div>
          </div>
        </div>
      </aside>
      {cambiandoClave && <CambiarPasswordModal onCerrar={() => setCambiandoClave(false)} />}
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1400px] px-8 py-7">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
