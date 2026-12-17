# Cuidacola

Dueños de mascotas y cuidadores, con reservas pagadas de forma segura y valoraciones verificadas.
Web, iOS y Android desde un solo código.

- Principios: [constitución](.specify/memory/constitution.md)
- [Arquitectura](docs/arquitectura.md) · [Diseño](docs/diseno.md) · [Roadmap](docs/roadmap.md)
- [Competencia](docs/competencia.md) · [Medidas](docs/medidas.md)
- [Instalación](docs/instalacion.md) · [Flujo de git](docs/git.md)

## Estructura

```
apps/api               NestJS (hexagonal donde hay reglas)
apps/app               Expo: web, iOS, Android
packages/design-tokens colores, radios y tipografías
specs/                 una carpeta por spec (Spec Kit)
```

## Trabajar con specs

En Claude Code, desde esta carpeta:
`/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`

Postal code coordinates: [GeoNames](https://www.geonames.org), CC BY 4.0.
