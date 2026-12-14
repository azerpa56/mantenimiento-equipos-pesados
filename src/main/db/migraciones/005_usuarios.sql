-- =====================================================================
-- 005 - Usuarios de la aplicación (inicio de sesión).
-- Viven en la base de datos (local o servidor), así que todas las PCs
-- conectadas al mismo servidor comparten los mismos usuarios.
-- El administrador inicial lo crea la app al arrancar si la tabla está
-- vacía, con los datos de instalacion.json (la contraseña no va en SQL).
-- =====================================================================

CREATE TABLE usuarios (
    id             SERIAL PRIMARY KEY,
    usuario        VARCHAR(40) NOT NULL UNIQUE,     -- en minúsculas
    nombre         VARCHAR(100) NOT NULL,
    hash           TEXT NOT NULL,                   -- scrypt$<salt>$<hash>
    rol            VARCHAR(10) NOT NULL DEFAULT 'usuario' CHECK (rol IN ('admin','usuario')),
    activo         BOOLEAN NOT NULL DEFAULT TRUE,
    ultimo_acceso  TIMESTAMPTZ,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now()
);
