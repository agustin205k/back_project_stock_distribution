# Estructura del Backend

Guía de carpetas, nombres y reglas para ubicar archivos. La idea es que cualquier integrante sepa **dónde declarar cada cosa** y **qué puede importar**.

## Árbol

```
Backend/
├── docs/
│   └── estructura.md              # este documento
├── src/
│   ├── main.ts                    # entrada: monta routers, conecta DB, listen
│   ├── config/                    # conexión DB, variables de entorno, servicios externos
│   │   └── connectDb.config.ts
│   ├── middleware/                # middleware COMPARTIDO / global
│   │   ├── errorHandler.middleware.ts
│   │   ├── jwt.middleware.ts
│   │   └── validator.middleware.ts
│   ├── shared/                    # código reutilizable entre módulos (sin negocio)
│   │   ├── enums/
│   │   ├── errors/
│   │   ├── types/
│   │   └── utils/
│   ├── types/                     # SOLO declaraciones globales (*.d.ts)
│   │   └── express.types.d.ts
│   ├── scripts/                   # seeds, migraciones, tareas puntuales
│   │   └── seedUsers.script.ts
│   └── modules/
│       └── <modulo>/
│           ├── routes/<modulo>.router.ts
│           ├── controllers/<modulo>.controller.ts
│           ├── useCases/<modulo>.useCases.ts
│           ├── services/<modulo>.service.ts
│           ├── models/<modulo>.model.ts
│           ├── middleware/<modulo>.middleware.ts   # solo si es específico del módulo
│           └── helpers/<modulo>.helpers.ts         # solo si aplica
└── tests/                         # (o *.test.ts colocalizado; elegir una sola convención)
    └── modules/<modulo>/
```

## Convención de nombres

- Archivos: `<modulo>.<capa>.ts` → `product.controller.ts`, `sale.useCases.ts`.
- Carpetas de módulos en **singular** y minúscula: `product`, `client`, `sale`.
- Carpetas de capas internas: `routes`, `controllers`, `useCases`, `services`, `models`, `middleware`, `helpers`.
- Middleware global también en singular: `src/middleware/`.
- Enums/constantes: `nombre.enum.ts`; errores: `nombre.error.ts`; utilidades: `nombre.util.ts`.

## Dónde va cada cosa

| Necesidad | Ubicación |
|---|---|
| Entrada del server / montaje de routers | `src/main.ts` |
| Conexión DB, env, servicios externos | `src/config/` |
| Middleware usado por varios módulos o global | `src/middleware/` |
| Middleware propio de un módulo | `src/modules/<mod>/middleware/` |
| Enum/constante/error compartido | `src/shared/` |
| Tipo global de Express (`req.user`) | `src/types/*.d.ts` |
| Seeding / migraciones / tareas | `src/scripts/` |
| Reglas de negocio del dominio | `src/modules/<mod>/useCases/` |
| Acceso a Mongo | `src/modules/<mod>/services/` |
| Schemas / Models | `src/modules/<mod>/models/` |
| Endpoints | `src/modules/<mod>/routes/` |
| Tests | `tests/` o colocalizados (`*.test.ts`) |

## `shared/`

Es una carpeta de primer nivel dentro de `src/`, al mismo nivel que `modules/`. Se usa para código **compartido por 2 o más módulos**:

```
src/shared/
├── enums/     # USER_ROLE, PAYMENT_METHOD, DELIVERY_DAY
├── errors/    # AppError, NotFoundError, ValidationError, ConflictError
├── types/     # DTOs/interfaces compartidas (PaginatedResult, filtros)
└── utils/     # funciones puras reusables (dinero en centavos, fechas, paginación)
```

Reglas:
- `shared/` **no importa nada de `modules/`**.
- Solo va lo que realmente usan varios módulos. Si lo usa uno solo, dejalo en ese módulo.
- No es un cajón de sastre: si es lógica de negocio, va en el módulo.
- No confundir con `src/types/`, que es solo para declaraciones globales (`*.d.ts`).

## Reglas de dependencia

- Un módulo puede importar de `shared/` y de sí mismo.
- Entre módulos, solo a través de `services/` o `useCases/`, **nunca** importando `models/` ajenos.
- `shared/` no importa de `modules/`.
- `src/middleware/` global no importa de `modules/`.
- `main.ts` importa routers, config y middleware global; no contiene lógica de negocio.

## Tests

Elegir **una** convención y respetarla:
- Carpeta `tests/` espejando `src/`, o
- Archivos colocalizados `*.test.ts` junto al archivo que prueban.
Si se usa `tests/`, mantener un `tsconfig` separado o excluir tests del `build`.

## Carpetas vacías

Git no versiona carpetas vacías. Para conservar la plantilla se usa un `.gitkeep` (o un `.ts` stub). Si un módulo no necesita una capa (por ejemplo `models/` en `auth`), es válido no crearla.

## Módulos actuales

`auth`, `user`, `product`, `client`, `inventory`, `delivery`, `sale`, `settlement`, `report`.

Rutas montadas en `main.ts`: `/auth`, `/users`, `/products`, `/clients`, `/inventory`, `/deliveries`, `/sales`, `/settlements`, `/reports`.
