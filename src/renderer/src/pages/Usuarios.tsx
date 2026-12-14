import { useState } from 'react'
import { KeyRound, Plus, Users } from 'lucide-react'
import { ETIQUETA_ROL, ROLES, type Sesion, type Usuario } from '@shared/dominio'
import { cambiarPasswordSchema, usuarioSchema } from '@shared/esquemas'
import { api } from '../lib/api'
import { fechaHora } from '../lib/formato'
import { useCarga, useFormulario } from '../lib/hooks'
import { toast } from '../components/Toasts'
import { Boton, Campo, Cargando, Encabezado, Entrada, Insignia, Interruptor, Modal, Selector, Tabla, Tarjeta, Vacio, td, th } from '../components/ui'

export function Usuarios({ sesion }: { sesion: Sesion }) {
  const { data, cargando, recargar } = useCarga(() => api.usuarios.listar(), [])
  const [editando, setEditando] = useState<Usuario | 'nuevo' | null>(null)

  return (
    <>
      <Encabezado
        titulo="Usuarios"
        subtitulo="Quién puede entrar a la app. Los usuarios se guardan en la base de datos: valen en todas las PCs conectadas al mismo servidor."
        acciones={
          <Boton variante="primario" icono={Plus} onClick={() => setEditando('nuevo')}>
            Nuevo usuario
          </Boton>
        }
      />
      <Tarjeta sinPadding>
        {cargando && !data ? (
          <Cargando />
        ) : !data?.length ? (
          <Vacio icono={Users} titulo="Sin usuarios" />
        ) : (
          <Tabla>
            <thead>
              <tr>
                <th className={th}>Nombre</th>
                <th className={th}>Usuario</th>
                <th className={th}>Rol</th>
                <th className={th}>Último acceso</th>
                <th className={th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setEditando(u)}>
                  <td className={`${td} font-medium`}>
                    {u.nombre}
                    {u.id === sesion.id && <span className="ml-2 text-xs text-slate-400">(usted)</span>}
                  </td>
                  <td className={`${td} font-mono text-xs`}>{u.usuario}</td>
                  <td className={td}>
                    <Insignia tono={u.rol === 'admin' ? 'ambar' : 'gris'}>{ETIQUETA_ROL[u.rol]}</Insignia>
                  </td>
                  <td className={`${td} text-slate-600`}>{u.ultimo_acceso ? fechaHora(u.ultimo_acceso) : '—'}</td>
                  <td className={td}>{u.activo ? <Insignia tono="verde">Activo</Insignia> : <Insignia tono="gris">Inactivo</Insignia>}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        )}
      </Tarjeta>
      {editando && (
        <UsuarioModal
          usuario={editando === 'nuevo' ? null : editando}
          onCerrar={() => setEditando(null)}
          onHecho={() => {
            setEditando(null)
            recargar()
          }}
        />
      )}
    </>
  )
}

function UsuarioModal({ usuario, onCerrar, onHecho }: { usuario: Usuario | null; onCerrar: () => void; onHecho: () => void }) {
  const f = useFormulario({
    usuario: usuario?.usuario ?? '',
    nombre: usuario?.nombre ?? '',
    rol: usuario?.rol ?? 'usuario',
    activo: usuario?.activo ?? true,
    password: ''
  })
  const guardar = () =>
    f.enviar(usuarioSchema, async (v) => {
      await api.usuarios.guardar({ id: usuario?.id ?? null, datos: v })
      toast.ok(usuario ? 'Usuario actualizado' : 'Usuario creado')
      onHecho()
    })
  return (
    <Modal
      abierto
      titulo={usuario ? `Editar ${usuario.nombre}` : 'Nuevo usuario'}
      onCerrar={onCerrar}
      ancho="max-w-lg"
      pie={
        <>
          <Boton onClick={onCerrar}>Cancelar</Boton>
          <Boton variante="primario" cargando={f.enviando} onClick={guardar}>
            Guardar
          </Boton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        <Campo etiqueta="Nombre completo" requerido error={f.errores.nombre} className="col-span-2">
          <Entrada {...f.campo('nombre')} autoFocus />
        </Campo>
        <Campo etiqueta="Usuario (para entrar)" requerido error={f.errores.usuario}>
          <Entrada {...f.campo('usuario')} placeholder="ej.: lperez" />
        </Campo>
        <Campo etiqueta="Rol" requerido error={f.errores.rol} ayuda="El administrador gestiona usuarios y la conexión.">
          <Selector {...f.campo('rol')}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ETIQUETA_ROL[r]}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta={usuario ? 'Nueva contraseña' : 'Contraseña'} requerido={!usuario} error={f.errores.password} ayuda={usuario ? 'Déjela vacía para no cambiarla.' : 'Mínimo 6 caracteres.'} className="col-span-2">
          <Entrada type="password" autoComplete="new-password" {...f.campo('password')} />
        </Campo>
        <div className="col-span-2">
          <Interruptor activo={!!f.valores.activo} onChange={(x) => f.set('activo', x)} etiqueta="Activo" ayuda="Un usuario inactivo no puede entrar." />
        </div>
      </div>
    </Modal>
  )
}

export function CambiarPasswordModal({ onCerrar }: { onCerrar: () => void }) {
  const f = useFormulario({ actual: '', nueva: '', repetir: '' })
  const guardar = () =>
    f.enviar(cambiarPasswordSchema, async (v) => {
      await api.auth.cambiarPassword(v)
      toast.ok('Contraseña cambiada')
      onCerrar()
    })
  return (
    <Modal
      abierto
      titulo="Cambiar mi contraseña"
      onCerrar={onCerrar}
      ancho="max-w-md"
      pie={
        <>
          <Boton onClick={onCerrar}>Cancelar</Boton>
          <Boton variante="primario" icono={KeyRound} cargando={f.enviando} onClick={guardar}>
            Cambiar
          </Boton>
        </>
      }
    >
      <div className="space-y-4">
        <Campo etiqueta="Contraseña actual" requerido error={f.errores.actual}>
          <Entrada type="password" autoComplete="current-password" autoFocus {...f.campo('actual')} />
        </Campo>
        <Campo etiqueta="Nueva contraseña" requerido error={f.errores.nueva} ayuda="Mínimo 6 caracteres.">
          <Entrada type="password" autoComplete="new-password" {...f.campo('nueva')} />
        </Campo>
        <Campo etiqueta="Repetir nueva contraseña" requerido error={f.errores.repetir}>
          <Entrada type="password" autoComplete="new-password" {...f.campo('repetir')} />
        </Campo>
      </div>
    </Modal>
  )
}
