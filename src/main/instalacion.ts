// Datos que trae el instalador: servidor del taller y administrador inicial.
// Origen: build/instalacion.json (NO se sube a git; ver build/instalacion.example.json).
// Empaquetado: electron-builder lo copia a resources/instalacion.json.
import { app } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ConfigExterno, InfoInstalacion } from '@shared/dominio'
import { raizApp } from './rutas'

export interface Instalacion {
  servidor: (ConfigExterno & { nombre?: string }) | null
  admin: { usuario: string; nombre: string; password: string }
}

const ADMIN_POR_DEFECTO = { usuario: 'admin', nombre: 'Administrador', password: 'admin123' }

let cache: Instalacion | null = null

export function leerInstalacion(): Instalacion {
  if (cache) return cache
  const ruta = app.isPackaged && !process.env.TALLER_RAIZ ? join(process.resourcesPath, 'instalacion.json') : join(raizApp(), 'build', 'instalacion.json')
  let a: Partial<Instalacion> = {}
  if (existsSync(ruta)) {
    try {
      a = JSON.parse(readFileSync(ruta, 'utf8'))
    } catch (e) {
      console.error('[instalacion] archivo inválido', e)
    }
  }
  const s = a.servidor
  cache = {
    servidor:
      s?.host && s.usuario && s.password
        ? { nombre: s.nombre ?? 'Servidor del taller', host: s.host, puerto: Number(s.puerto) || 5432, baseDatos: s.baseDatos || 'postgres', usuario: s.usuario, password: s.password, ssl: !!s.ssl }
        : null,
    admin: { ...ADMIN_POR_DEFECTO, ...a.admin, usuario: (a.admin?.usuario ?? ADMIN_POR_DEFECTO.usuario).toLowerCase() }
  }
  return cache
}

/** Lo que puede ver el renderer (sin contraseñas). */
export function infoInstalacion(): InfoInstalacion {
  const s = leerInstalacion().servidor
  return { servidor: s ? { nombre: s.nombre ?? 'Servidor del taller', host: s.host, puerto: s.puerto } : null }
}
