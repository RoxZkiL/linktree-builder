# Linktree Builder — Backend

API backend para un constructor de páginas públicas tipo Linktree, donde cada usuario puede crear y publicar su propia página con bloques dinámicos (links, imágenes, texto, video, etc.).

Desarrollado con Node.js, Express y MySQL, siguiendo una arquitectura modular escalable con autenticación JWT y almacenamiento de contenido en JSON.

---

## Características

- Registro e inicio de sesión con JWT
- Página pública única por usuario (`/p/:slug`)
- Sistema draft / published
- Edición de bloques en formato JSON
- Publicación de cambios
- Subida de avatar
- Validación de datos
- Arquitectura modular
- API lista para frontend Angular/React

---

## Tecnologías

- Node.js
- Express
- MySQL
- JWT
- bcrypt
- Zod
- Multer
- UUID

---

## Endpoints

### Auth

POST `/auth/register`  
POST `/auth/login`

---

### Editor (requiere JWT)

GET `/me/page`  
PUT `/me/page/draft`  
POST `/me/page/publish`  
POST `/me/avatar`

---

### Pública

GET `/p/:slug`

---

## Modelo de datos

- User → 1 Page  
- Page → N PageVersions  
- PageVersion → JSON bloques  

Draft: editable  
Published: visible público.
