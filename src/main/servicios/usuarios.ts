// Usuarios de la app e inicio de sesión. La sesión vive en el proceso principal:
// el renderer nunca maneja contraseñas guardadas ni tokens.
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type pg from 'pg'
import type { Sesion, Usuario } from '@shared/dominio'
import { cambiarPasswordSchema, loginSchema, usuarioSchema } from '@shared/esquemas'
import { consulta, transaccion } from '../db/conexion'
import { NoEncontrado, ReglaNegocio } from '../errores'
import { leerInstalacion } from '../instalacion'
import type { Datos } from './catalogos'

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, n: number) => Promise<Buffer>

export async function hashear(password: string): Promise<string> {
  const sal = randomBytes(16)
  const h = await scrypt(password, sal, 64)
  return `scrypt$${sal.toString('base64')}$${h.toString('base64')}`
}

async function verificar(password: string, guardado: string): Promise<boolean> {
  const [alg, sal, h] = guardado.split('$')
  if (alg !== 'scrypt' || !sal || !h) return false
  const esperado = Buffer.from(h, 'base64')
  const real = await scrypt(password, Buffer.from(sal, 'base64'), esperado.length)
  return timingSafeEqual(real, esperado)
}

/** Si la base no tiene usuarios (instalación nueva), crea el administrador del instalador. */
export async function asegurarAdmin(pool: pg.Pool): Promise<void> {
  const { rows } = await pool.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM usuarios')
  if (rows[0].n > 0) return
  const a = leerInstalacion().admin
  // ON CONFLICT: dos PCs arrancando a la vez contra el mismo servidor.
  await pool.query(
    `INSERT INTO usuarios (usuario, nombre, hash, rol) VALUES ($1, $2, $3, 'admin') ON CONFLICT (usuario) DO NOTHING`,
    [a.usuario, a.nombre, await hashear(a.password)]
  )
}

// ---------- Sesión ----------

let sesion: Sesion | null = null

export const sesionActual = () => sesion

export async function iniciar(datos: Datos): Promise<Sesion> {
  const d = loginSchema.parse(datos)
  const [u] = await consulta<Usuario & { hash: string }>('SELECT * FROM usuarios WHERE usuario = $1', [d.usuario])
  const valido = u && u.activo && (await verificar(d.password, u.hash))
  if (!valido) {
    await new Promise((r) => setTimeout(r, 600)) // frena los intentos a ciegas
    throw new ReglaNegocio(u && !u.activo ? 'El usuario está desactivado.' : 'Usuario o contraseña incorrectos.', 'password')
  }
  await consulta('UPDATE usuarios SET ultimo_acceso = now() WHERE id = $1', [u.id])
  sesion = { id: u.id, usuario: u.usuario, nombre: u.nombre, rol: u.rol }
  return sesion
}

export function cerrar(): true {
  sesion = null
  return true
}

export async function cambiarMiPassword(datos: Datos): Promise<true> {
  if (!sesion) throw new ReglaNegocio('Inicie sesión.')
  const d = cambiarPasswordSchema.parse(datos)
  const [u] = await consulta<{ hash: string }>('SELECT hash FROM usuarios WHERE id = $1', [sesion.id])
  if (!u || !(await verificar(d.actual, u.hash))) throw new ReglaNegocio('La contraseña actual no es correcta.', 'actual')
  await consulta('UPDATE usuarios SET hash = $2 WHERE id = $1', [sesion.id, await hashear(d.nueva)])
  return true
}

// ---------- Administración (solo admin) ----------

export const listar = () =>
  consulta<Usuario>('SELECT id, usuario, nombre, rol, activo, ultimo_acceso, creado_en FROM usuarios ORDER BY activo DESC, nombre')

export async function guardar({ id, datos }: { id?: number | null; datos: Datos }): Promise<Usuario> {
  const d = usuarioSchema.parse(datos)
  if (!id && !d.password) throw new ReglaNegocio('Indique la contraseña inicial.', 'password')
  return transaccion(async (c) => {
    if (id) {
      const { rows } = await c.query<Usuario>('SELECT * FROM usuarios WHERE id = $1 FOR UPDATE', [id])
      if (!rows[0]) throw new NoEncontrado('El usuario')
      // Siempre debe quedar al menos un administrador activo.
      const dejaDeSerAdmin = rows[0].rol === 'admin' && rows[0].activo && (d.rol !== 'admin' || !d.activo)
      if (dejaDeSerAdmin) {
        const { rows: n } = await c.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM usuarios WHERE rol = 'admin' AND activo AND id <> $1", [id])
        if (n[0].n === 0) throw new ReglaNegocio('Debe quedar al menos un administrador activo.', 'rol')
      }
      const hash = d.password ? await hashear(d.password) : null
      const { rows: r } = await c.query<Usuario>(
        `UPDATE usuarios SET usuario = $2, nombre = $3, rol = $4, activo = $5, hash = COALESCE($6, hash) WHERE id = $1
         RETURNING id, usuario, nombre, rol, activo, ultimo_acceso, creado_en`,
        [id, d.usuario, d.nombre, d.rol, d.activo, hash]
      )
      if (sesion?.id === id) sesion = d.activo ? { id, usuario: d.usuario, nombre: d.nombre, rol: d.rol } : null
      return r[0]
    }
    const { rows: r } = await c.query<Usuario>(
      `INSERT INTO usuarios (usuario, nombre, rol, activo, hash) VALUES ($1, $2, $3, $4, $5)
       RETURNING id, usuario, nombre, rol, activo, ultimo_acceso, creado_en`,
      [d.usuario, d.nombre, d.rol, d.activo, await hashear(d.password!)]
    )
    return r[0]
  })
}
