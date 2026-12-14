// Configuración local de la app (userData/config.json). La contraseña del
// servidor externo se guarda cifrada con safeStorage (DPAPI en Windows).
import { app, safeStorage } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import type { ConfigExterno, ModoBaseDatos } from '@shared/dominio'

export interface Config {
  modo: ModoBaseDatos
  embebido: { puerto: number; password: string }
  externo: ConfigExterno | null
  /** false solo en la primera ejecución, hasta elegir base local o servidor. */
  configurado: boolean
}

interface ConfigArchivo extends Omit<Config, 'externo' | 'configurado'> {
  configurado?: boolean
  externo: (Omit<ConfigExterno, 'password'> & { password?: string; passwordCifrado?: string }) | null
}

const ruta = () => join(app.getPath('userData'), 'config.json')

function porDefecto(): Config {
  return {
    modo: 'embebido',
    embebido: { puerto: 54329, password: randomBytes(18).toString('base64url') },
    externo: null,
    configurado: false
  }
}

let pendiente: Config | null = null

export function leerConfig(): Config {
  // Primera ejecución: no se escribe nada hasta que el usuario elige (pantalla de bienvenida).
  if (!existsSync(ruta())) return (pendiente ??= porDefecto())
  const a = JSON.parse(readFileSync(ruta(), 'utf8')) as ConfigArchivo
  let externo: ConfigExterno | null = null
  if (a.externo) {
    const { passwordCifrado, password, ...resto } = a.externo
    externo = {
      ...resto,
      password: passwordCifrado
        ? safeStorage.decryptString(Buffer.from(passwordCifrado, 'base64'))
        : (password ?? '')
    }
  }
  // Configs anteriores a la pantalla de bienvenida no tienen el campo: ya estaban configuradas.
  return { modo: a.modo, embebido: a.embebido, externo, configurado: a.configurado ?? true }
}

export function guardarConfig(c: Config): void {
  let externo: ConfigArchivo['externo'] = null
  if (c.externo) {
    const { password, ...resto } = c.externo
    externo = safeStorage.isEncryptionAvailable()
      ? { ...resto, passwordCifrado: safeStorage.encryptString(password).toString('base64') }
      : { ...resto, password }
  }
  const a: ConfigArchivo = { modo: c.modo, embebido: c.embebido, externo, configurado: c.configurado }
  writeFileSync(ruta(), JSON.stringify(a, null, 2), 'utf8')
}

export const carpetaDatosEmbebidos = () => join(app.getPath('userData'), 'pgdata')
